-- Vx3 Consórcios: Funis de Vendas (Kanban), Etapas configuráveis, Gestão de Leads e Histórico de Atividades

-- 1. Tabela de Funis de Vendas
create table if not exists public.funis (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text default '',
  padrao boolean not null default false,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Tabela de Etapas (Colunas do Kanban) por Funil
create table if not exists public.funil_etapas (
  id uuid primary key default gen_random_uuid(),
  funil_id uuid not null references public.funis(id) on delete cascade,
  nome text not null,
  cor text not null default '#0B1F3A',
  ordem int not null default 0,
  tipo text not null default 'ativo' check (tipo in ('ativo', 'ganho', 'perdido')),
  mostrar_contagem boolean not null default true,
  mostrar_total_valor boolean not null default true,
  mostrar_total_parcelas boolean not null default false,
  limite_wip int,
  created_at timestamptz not null default now()
);

create index if not exists idx_funil_etapas_funil_ordem on public.funil_etapas (funil_id, ordem);

-- 3. Evolução da tabela de Leads para suporte ao CRM / Kanban
alter table public.leads
  add column if not exists funil_id uuid references public.funis(id) on delete set null,
  add column if not exists etapa_id uuid references public.funil_etapas(id) on delete set null,
  add column if not exists posicao int not null default 0,
  add column if not exists prioridade text not null default 'media' check (prioridade in ('baixa', 'media', 'alta', 'urgente')),
  add column if not exists responsavel text,
  add column if not exists origem text not null default 'Simulador',
  add column if not exists observacoes text,
  add column if not exists proximo_contato timestamptz,
  add column if not exists valor_negocio numeric(14,2),
  add column if not exists motivo_perda text,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_leads_funil_etapa on public.leads (funil_id, etapa_id, posicao);

-- 4. Histórico de atividades e interações do Lead
create table if not exists public.lead_atividades (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  tipo text not null default 'nota' check (tipo in ('nota', 'ligacao', 'whatsapp', 'proposta', 'movimentacao')),
  descricao text not null,
  autor text,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_atividades_lead_data on public.lead_atividades (lead_id, created_at desc);

-- 5. RLS e GRANTs obrigatórios (Data API Supabase)
alter table public.funis enable row level security;
grant select on public.funis to anon;
grant select, insert, update, delete on public.funis to authenticated;
grant all on public.funis to service_role;

drop policy if exists "admin manage funis" on public.funis;
create policy "admin manage funis" on public.funis
  for all to authenticated using (true) with check (true);

alter table public.funil_etapas enable row level security;
grant select on public.funil_etapas to anon;
grant select, insert, update, delete on public.funil_etapas to authenticated;
grant all on public.funil_etapas to service_role;

drop policy if exists "admin manage funil_etapas" on public.funil_etapas;
create policy "admin manage funil_etapas" on public.funil_etapas
  for all to authenticated using (true) with check (true);

alter table public.lead_atividades enable row level security;
grant select on public.lead_atividades to anon;
grant select, insert, update, delete on public.lead_atividades to authenticated;
grant all on public.lead_atividades to service_role;

drop policy if exists "admin manage lead_atividades" on public.lead_atividades;
create policy "admin manage lead_atividades" on public.lead_atividades
  for all to authenticated using (true) with check (true);

-- Policies de UPDATE para leads e simulacoes (Admin autenticado)
drop policy if exists "admin update leads" on public.leads;
create policy "admin update leads" on public.leads
  for update to authenticated using (true) with check (true);

drop policy if exists "admin update simulacoes" on public.simulacoes;
create policy "admin update simulacoes" on public.simulacoes
  for update to authenticated using (true) with check (true);

-- 6. Seed do Funil Padrão (somente se não houver nenhum funil cadastrado)
do $$
declare
  v_funil_id uuid;
  v_primeira_etapa_id uuid;
begin
  select id into v_funil_id from public.funis order by padrao desc, ordem asc limit 1;

  if v_funil_id is null then
    insert into public.funis (nome, descricao, padrao, ordem)
    values ('Funil Principal de Vendas', 'Fluxo padrão de atendimento dos leads vindos do simulador.', true, 0)
    returning id into v_funil_id;

    insert into public.funil_etapas (funil_id, nome, cor, ordem, tipo, mostrar_contagem, mostrar_total_valor, mostrar_total_parcelas)
    values
      (v_funil_id, 'Novo Lead', '#0B1F3A', 0, 'ativo', true, true, false),
      (v_funil_id, 'Contato Realizado', '#2563EB', 1, 'ativo', true, true, false),
      (v_funil_id, 'Proposta Enviada', '#C9A24B', 2, 'ativo', true, true, true),
      (v_funil_id, 'Em Negociação', '#D97706', 3, 'ativo', true, true, true),
      (v_funil_id, 'Venda Fechada', '#16A34A', 4, 'ganho', true, true, true),
      (v_funil_id, 'Perdido', '#DC2626', 5, 'perdido', true, true, false);
  end if;

  select id into v_primeira_etapa_id
  from public.funil_etapas
  where funil_id = v_funil_id
  order by ordem asc
  limit 1;

  -- Aloca leads antigos sem funil/etapa na primeira coluna do funil padrão
  if v_primeira_etapa_id is not null then
    update public.leads
    set funil_id = v_funil_id,
        etapa_id = v_primeira_etapa_id
    where funil_id is null or etapa_id is null;
  end if;
end $$;

-- 7. Trigger para atribuir automaticamente novos leads do site ao Funil Padrão (primeira etapa)
create or replace function public.atribuir_funil_padrao_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_funil_id uuid;
  v_etapa_id uuid;
begin
  if new.funil_id is null then
    select id into v_funil_id
    from public.funis
    order by padrao desc, ordem asc, created_at asc
    limit 1;
    new.funil_id := v_funil_id;
  end if;

  if new.funil_id is not null and new.etapa_id is null then
    select id into v_etapa_id
    from public.funil_etapas
    where funil_id = new.funil_id
    order by ordem asc, created_at asc
    limit 1;
    new.etapa_id := v_etapa_id;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_atribuir_funil_padrao_lead on public.leads;
create trigger trg_atribuir_funil_padrao_lead
  before insert on public.leads
  for each row
  execute function public.atribuir_funil_padrao_lead();

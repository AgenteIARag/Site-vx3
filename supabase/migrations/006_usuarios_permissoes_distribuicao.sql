-- ============================================================================
-- Vx3 Consórcios:
-- 006 - Sistema de Usuários, Permissões Granulares, Equipes e Distribuição
--       Automática de Leads (Round-Robin, Peso/Cota, Segmento, Menor Carga,
--       Escala de Plantão, Pausa na Fila, SLA e Log de Auditoria)
-- ============================================================================

-- 1. Perfis de Usuários e Permissões Granulares
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  nome text not null,
  cargo text default '',
  whatsapp text default '',
  role text not null default 'consultor' check (role in ('admin', 'gerente', 'consultor')),
  ativo boolean not null default true,
  permissoes jsonb not null default '{}'::jsonb,
  disponivel_fila boolean not null default true,
  horario_inicio time not null default '08:00',
  horario_fim time not null default '19:00',
  dias_semana int[] not null default '{1,2,3,4,5}',
  ignorar_horario boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_profiles_role_ativo on public.user_profiles (role, ativo);

-- 2. Equipes Comerciais (cada equipe escolhe sua estratégia de distribuição)
create table if not exists public.equipes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text default '',
  ativa boolean not null default true,
  padrao boolean not null default false,
  estrategia text not null default 'round_robin'
    check (estrategia in ('round_robin', 'peso_cota', 'segmento', 'menor_carga')),
  sla_ativo boolean not null default false,
  sla_minutos int default 30 check (sla_minutos is null or sla_minutos >= 1),
  sla_max_redistribuicoes int not null default 3 check (sla_max_redistribuicoes >= 1),
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Membros por Equipe (peso, cota diária, pausa por equipe, segmentos atendidos)
create table if not exists public.equipe_membros (
  id uuid primary key default gen_random_uuid(),
  equipe_id uuid not null references public.equipes(id) on delete cascade,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  ativo_fila boolean not null default true,
  peso int not null default 1 check (peso >= 1 and peso <= 10),
  cota_diaria int check (cota_diaria is null or cota_diaria >= 1),
  segmentos text[] not null default '{}',
  origens text[] not null default '{}',
  valor_min numeric(14,2),
  valor_max numeric(14,2),
  ordem int not null default 0,
  leads_recebidos_ciclo int not null default 0,
  ultimo_lead_em timestamptz,
  created_at timestamptz not null default now(),
  unique (equipe_id, user_id)
);

create index if not exists idx_equipe_membros_equipe on public.equipe_membros (equipe_id, ativo_fila, ordem);
create index if not exists idx_equipe_membros_user on public.equipe_membros (user_id);

-- 4. Regras de Roteamento de Entrada (define qual Equipe recebe o lead)
create table if not exists public.distribuicao_regras (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  ativa boolean not null default true,
  prioridade int not null default 0,
  equipe_id uuid not null references public.equipes(id) on delete cascade,
  origem text,
  segmento text,
  valor_min numeric(14,2),
  valor_max numeric(14,2),
  created_at timestamptz not null default now()
);

create index if not exists idx_distribuicao_regras_prioridade on public.distribuicao_regras (ativa, prioridade);

-- 5. Log de Auditoria de Distribuição e Reatribuição
create table if not exists public.lead_distribuicao_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  equipe_id uuid references public.equipes(id) on delete set null,
  de_user_id uuid references public.user_profiles(id) on delete set null,
  para_user_id uuid references public.user_profiles(id) on delete set null,
  tipo text not null check (tipo in ('automatica', 'manual', 'sla_redistribuicao')),
  estrategia text,
  motivo text not null,
  autor_id uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_distribuicao_logs_lead on public.lead_distribuicao_logs (lead_id, created_at desc);
create index if not exists idx_lead_distribuicao_logs_data on public.lead_distribuicao_logs (created_at desc);

-- 6. Evolução da tabela public.leads para vínculo de responsável, equipe e SLA
alter table public.leads
  add column if not exists responsavel_id uuid references public.user_profiles(id) on delete set null,
  add column if not exists equipe_id uuid references public.equipes(id) on delete set null,
  add column if not exists distribuido_em timestamptz,
  add column if not exists primeiro_contato_em timestamptz,
  add column if not exists sla_expira_em timestamptz,
  add column if not exists sla_redistribuicoes int not null default 0;

create index if not exists idx_leads_responsavel_id on public.leads (responsavel_id);
create index if not exists idx_leads_equipe_id on public.leads (equipe_id);
create index if not exists idx_leads_sla_pendente on public.leads (sla_expira_em)
  where primeiro_contato_em is null and sla_expira_em is not null;

-- ============================================================================
-- 7. Permissões padrão por Perfil e Funções Auxiliares de Segurança (RLS)
-- ============================================================================
create or replace function public.permissoes_padrao_role(p_role text)
returns jsonb
language sql
immutable
as $$
  select case p_role
    when 'admin' then jsonb_build_object(
      'funil_ver', true,
      'funil_editar', true,
      'leads_ver_todos', true,
      'leads_reatribuir', true,
      'leads_excluir', true,
      'leads_exportar', true,
      'candidatos_ver', true,
      'funil_config', true,
      'site_config', true,
      'usuarios_gerenciar', true,
      'distribuicao_gerenciar', true
    )
    when 'gerente' then jsonb_build_object(
      'funil_ver', true,
      'funil_editar', true,
      'leads_ver_todos', true,
      'leads_reatribuir', true,
      'leads_excluir', false,
      'leads_exportar', true,
      'candidatos_ver', true,
      'funil_config', true,
      'site_config', false,
      'usuarios_gerenciar', false,
      'distribuicao_gerenciar', true
    )
    else jsonb_build_object(
      'funil_ver', true,
      'funil_editar', true,
      'leads_ver_todos', false,
      'leads_reatribuir', false,
      'leads_excluir', false,
      'leads_exportar', false,
      'candidatos_ver', false,
      'funil_config', false,
      'site_config', false,
      'usuarios_gerenciar', false,
      'distribuicao_gerenciar', false
    )
  end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid() and ativo = true and role = 'admin'
  );
$$;

create or replace function public.is_gerente_ou_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid() and ativo = true and role in ('admin', 'gerente')
  );
$$;

create or replace function public.has_permission(p_perm text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid()
      and ativo = true
      and (
        role = 'admin'
        or coalesce((permissoes ->> p_perm)::boolean, false) = true
      )
  );
$$;

-- ============================================================================
-- 8. RLS e GRANTs obrigatórios (Data API Supabase)
-- ============================================================================

-- user_profiles
alter table public.user_profiles enable row level security;
grant select on public.user_profiles to anon;
grant select, insert, update, delete on public.user_profiles to authenticated;
grant all on public.user_profiles to service_role;

drop policy if exists "authenticated read user_profiles" on public.user_profiles;
create policy "authenticated read user_profiles" on public.user_profiles
  for select to authenticated using (true);

drop policy if exists "admin manage user_profiles" on public.user_profiles;
create policy "admin manage user_profiles" on public.user_profiles
  for all to authenticated
  using (public.is_admin() or public.has_permission('usuarios_gerenciar'))
  with check (public.is_admin() or public.has_permission('usuarios_gerenciar'));

drop policy if exists "user update own disponibilidade" on public.user_profiles;
create policy "user update own disponibilidade" on public.user_profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- equipes
alter table public.equipes enable row level security;
grant select on public.equipes to anon;
grant select, insert, update, delete on public.equipes to authenticated;
grant all on public.equipes to service_role;

drop policy if exists "authenticated read equipes" on public.equipes;
create policy "authenticated read equipes" on public.equipes
  for select to authenticated using (true);

drop policy if exists "manage equipes" on public.equipes;
create policy "manage equipes" on public.equipes
  for all to authenticated
  using (public.is_admin() or public.has_permission('distribuicao_gerenciar'))
  with check (public.is_admin() or public.has_permission('distribuicao_gerenciar'));

-- equipe_membros
alter table public.equipe_membros enable row level security;
grant select on public.equipe_membros to anon;
grant select, insert, update, delete on public.equipe_membros to authenticated;
grant all on public.equipe_membros to service_role;

drop policy if exists "authenticated read equipe_membros" on public.equipe_membros;
create policy "authenticated read equipe_membros" on public.equipe_membros
  for select to authenticated using (true);

drop policy if exists "manage equipe_membros" on public.equipe_membros;
create policy "manage equipe_membros" on public.equipe_membros
  for all to authenticated
  using (public.is_admin() or public.has_permission('distribuicao_gerenciar'))
  with check (public.is_admin() or public.has_permission('distribuicao_gerenciar'));

-- distribuicao_regras
alter table public.distribuicao_regras enable row level security;
grant select on public.distribuicao_regras to anon;
grant select, insert, update, delete on public.distribuicao_regras to authenticated;
grant all on public.distribuicao_regras to service_role;

drop policy if exists "authenticated read distribuicao_regras" on public.distribuicao_regras;
create policy "authenticated read distribuicao_regras" on public.distribuicao_regras
  for select to authenticated using (true);

drop policy if exists "manage distribuicao_regras" on public.distribuicao_regras;
create policy "manage distribuicao_regras" on public.distribuicao_regras
  for all to authenticated
  using (public.is_admin() or public.has_permission('distribuicao_gerenciar'))
  with check (public.is_admin() or public.has_permission('distribuicao_gerenciar'));

-- lead_distribuicao_logs
alter table public.lead_distribuicao_logs enable row level security;
grant select on public.lead_distribuicao_logs to anon;
grant select, insert, update, delete on public.lead_distribuicao_logs to authenticated;
grant all on public.lead_distribuicao_logs to service_role;

drop policy if exists "authenticated read distribuicao_logs" on public.lead_distribuicao_logs;
create policy "authenticated read distribuicao_logs" on public.lead_distribuicao_logs
  for select to authenticated
  using (
    public.is_admin()
    or public.has_permission('distribuicao_gerenciar')
    or public.has_permission('leads_ver_todos')
    or para_user_id = auth.uid()
    or de_user_id = auth.uid()
  );

drop policy if exists "manage distribuicao_logs" on public.lead_distribuicao_logs;
create policy "manage distribuicao_logs" on public.lead_distribuicao_logs
  for insert to authenticated
  with check (public.is_admin() or public.has_permission('leads_reatribuir') or public.has_permission('distribuicao_gerenciar'));

-- Atualiza RLS de public.leads para isolar leads por consultor
drop policy if exists "admin read leads" on public.leads;
drop policy if exists "authenticated read leads" on public.leads;
drop policy if exists "leads_select_policy" on public.leads;
create policy "leads_select_policy" on public.leads
  for select to authenticated
  using (
    public.is_admin()
    or public.is_gerente_ou_admin()
    or public.has_permission('leads_ver_todos')
    or responsavel_id = auth.uid()
  );

drop policy if exists "admin update leads" on public.leads;
drop policy if exists "leads_update_policy" on public.leads;
create policy "leads_update_policy" on public.leads
  for update to authenticated
  using (
    public.is_admin()
    or public.is_gerente_ou_admin()
    or public.has_permission('leads_ver_todos')
    or responsavel_id = auth.uid()
  )
  with check (
    public.is_admin()
    or public.is_gerente_ou_admin()
    or public.has_permission('leads_ver_todos')
    or responsavel_id = auth.uid()
  );

drop policy if exists "admin delete leads" on public.leads;
drop policy if exists "leads_delete_policy" on public.leads;
create policy "leads_delete_policy" on public.leads
  for delete to authenticated
  using (public.is_admin() or public.has_permission('leads_excluir'));

-- ============================================================================
-- 9. Seed automático: garante que usuários já cadastrados no Auth virem Admin
--    e cria uma Equipe Comercial Padrão caso não exista nenhuma
-- ============================================================================
insert into public.user_profiles (id, email, nome, cargo, role, ativo, permissoes)
select
  u.id,
  u.email,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'nome'), ''), split_part(u.email, '@', 1)),
  'Administrador',
  'admin',
  true,
  public.permissoes_padrao_role('admin')
from auth.users u
where u.email is not null
on conflict (id) do nothing;

do $$
declare
  v_equipe_id uuid;
begin
  select id into v_equipe_id from public.equipes order by padrao desc, ordem asc limit 1;
  if v_equipe_id is null then
    insert into public.equipes (nome, descricao, ativa, padrao, estrategia, sla_ativo, sla_minutos, sla_max_redistribuicoes, ordem)
    values (
      'Equipe Comercial Principal',
      'Equipe padrão para atendimento dos leads recebidos pelo site.',
      true,
      true,
      'round_robin',
      false,
      30,
      3,
      0
    );
  end if;
end $$;

-- ============================================================================
-- 10. Motor de Distribuição Automática de Leads (4 Estratégias + Plantão + SLA)
-- ============================================================================

-- Verifica se o consultor está em horário de atendimento (fuso America/Sao_Paulo)
create or replace function public.usuario_em_horario_atendimento(
  p_user_id uuid,
  p_ref timestamptz default now()
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_u public.user_profiles%rowtype;
  v_local timestamp;
  v_dow int;
  v_hora time;
begin
  select * into v_u from public.user_profiles where id = p_user_id;
  if not found or not v_u.ativo or not v_u.disponivel_fila then
    return false;
  end if;

  if v_u.ignorar_horario then
    return true;
  end if;

  v_local := p_ref at time zone 'America/Sao_Paulo';
  v_dow := extract(dow from v_local)::int;
  v_hora := v_local::time;

  if not (v_dow = any(v_u.dias_semana)) then
    return false;
  end if;

  if v_u.horario_inicio <= v_u.horario_fim then
    return v_hora >= v_u.horario_inicio and v_hora <= v_u.horario_fim;
  else
    -- Turno noturno cruzando meia-noite (ex: 22:00 às 06:00)
    return v_hora >= v_u.horario_inicio or v_hora <= v_u.horario_fim;
  end if;
end;
$$;

-- Conta quantos leads o consultor recebeu hoje (America/Sao_Paulo)
create or replace function public.leads_recebidos_hoje(p_user_id uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.lead_distribuicao_logs
  where para_user_id = p_user_id
    and (created_at at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Escolhe o próximo membro elegível dentro de uma equipe conforme a estratégia dela
create or replace function public.escolher_proximo_membro_equipe(
  p_equipe_id uuid,
  p_origem text default null,
  p_segmento text default null,
  p_valor numeric default null,
  p_excluir_user_id uuid default null
)
returns table (
  membro_id uuid,
  user_id uuid,
  user_nome text,
  estrategia_usada text,
  detalhe_motivo text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_equipe public.equipes%rowtype;
  v_rec record;
begin
  select * into v_equipe from public.equipes where id = p_equipe_id and ativa = true;
  if not found then
    return;
  end if;

  -- ESTRATÉGIA 1: RODÍZIO IGUALITÁRIO (ROUND-ROBIN)
  if v_equipe.estrategia = 'round_robin' then
    select em.id as membro_id, up.id as user_id, up.nome as user_nome
    into v_rec
    from public.equipe_membros em
    join public.user_profiles up on up.id = em.user_id
    where em.equipe_id = p_equipe_id
      and em.ativo_fila = true
      and (p_excluir_user_id is null or up.id <> p_excluir_user_id)
      and public.usuario_em_horario_atendimento(up.id, now())
      and (em.cota_diaria is null or public.leads_recebidos_hoje(up.id) < em.cota_diaria)
    order by em.ultimo_lead_em asc nulls first, em.ordem asc, em.created_at asc
    limit 1;

    if found then
      return query select v_rec.membro_id, v_rec.user_id, v_rec.user_nome, 'round_robin'::text,
        format('Rodízio igualitário na equipe "%s"', v_equipe.nome);
      return;
    end if;

  -- ESTRATÉGIA 2: RODÍZIO COM PESO / COTA
  elsif v_equipe.estrategia = 'peso_cota' then
    select em.id as membro_id, up.id as user_id, up.nome as user_nome, em.peso, em.leads_recebidos_ciclo
    into v_rec
    from public.equipe_membros em
    join public.user_profiles up on up.id = em.user_id
    where em.equipe_id = p_equipe_id
      and em.ativo_fila = true
      and (p_excluir_user_id is null or up.id <> p_excluir_user_id)
      and public.usuario_em_horario_atendimento(up.id, now())
      and (em.cota_diaria is null or public.leads_recebidos_hoje(up.id) < em.cota_diaria)
    order by (em.leads_recebidos_ciclo::numeric / greatest(em.peso, 1)) asc,
             em.ultimo_lead_em asc nulls first,
             em.ordem asc
    limit 1;

    if found then
      return query select v_rec.membro_id, v_rec.user_id, v_rec.user_nome, 'peso_cota'::text,
        format('Rodízio por peso/cota (peso %s) na equipe "%s"', v_rec.peso, v_equipe.nome);
      return;
    end if;

  -- ESTRATÉGIA 3: POR SEGMENTO / ORIGEM / FAIXA DE VALOR
  elsif v_equipe.estrategia = 'segmento' then
    -- Tenta primeiro membros com especialidade compatível
    select em.id as membro_id, up.id as user_id, up.nome as user_nome
    into v_rec
    from public.equipe_membros em
    join public.user_profiles up on up.id = em.user_id
    where em.equipe_id = p_equipe_id
      and em.ativo_fila = true
      and (p_excluir_user_id is null or up.id <> p_excluir_user_id)
      and public.usuario_em_horario_atendimento(up.id, now())
      and (em.cota_diaria is null or public.leads_recebidos_hoje(up.id) < em.cota_diaria)
      and (
        cardinality(em.segmentos) = 0
        or (p_segmento is not null and exists (
          select 1 from unnest(em.segmentos) s
          where lower(trim(s)) = lower(trim(p_segmento))
             or lower(p_segmento) like '%' || lower(trim(s)) || '%'
        ))
      )
      and (
        cardinality(em.origens) = 0
        or (p_origem is not null and exists (
          select 1 from unnest(em.origens) o
          where lower(trim(o)) = lower(trim(p_origem))
        ))
      )
      and (em.valor_min is null or coalesce(p_valor, 0) >= em.valor_min)
      and (em.valor_max is null or coalesce(p_valor, 0) <= em.valor_max)
    order by
      -- Prioriza quem tem filtro específico configurado vs coringa
      ((case when cardinality(em.segmentos) > 0 then 1 else 0 end) +
       (case when cardinality(em.origens) > 0 then 1 else 0 end) +
       (case when em.valor_min is not null or em.valor_max is not null then 1 else 0 end)) desc,
      em.ultimo_lead_em asc nulls first,
      em.ordem asc
    limit 1;

    if found then
      return query select v_rec.membro_id, v_rec.user_id, v_rec.user_nome, 'segmento'::text,
        format('Regra de segmento/valor na equipe "%s"', v_equipe.nome);
      return;
    end if;

    -- Fallback: qualquer membro disponível da equipe
    select em.id as membro_id, up.id as user_id, up.nome as user_nome
    into v_rec
    from public.equipe_membros em
    join public.user_profiles up on up.id = em.user_id
    where em.equipe_id = p_equipe_id
      and em.ativo_fila = true
      and (p_excluir_user_id is null or up.id <> p_excluir_user_id)
      and public.usuario_em_horario_atendimento(up.id, now())
      and (em.cota_diaria is null or public.leads_recebidos_hoje(up.id) < em.cota_diaria)
    order by em.ultimo_lead_em asc nulls first, em.ordem asc
    limit 1;

    if found then
      return query select v_rec.membro_id, v_rec.user_id, v_rec.user_nome, 'segmento'::text,
        format('Fallback da equipe "%s" (sem especialista compatível disponível)', v_equipe.nome);
      return;
    end if;

  -- ESTRATÉGIA 4: BALANCEAMENTO POR MENOR CARGA ATIVA
  elsif v_equipe.estrategia = 'menor_carga' then
    select em.id as membro_id, up.id as user_id, up.nome as user_nome,
           count(l.id)::int as carga_ativa
    into v_rec
    from public.equipe_membros em
    join public.user_profiles up on up.id = em.user_id
    left join public.leads l on l.responsavel_id = up.id
      and exists (
        select 1 from public.funil_etapas fe
        where fe.id = l.etapa_id and fe.tipo = 'ativo'
      )
    where em.equipe_id = p_equipe_id
      and em.ativo_fila = true
      and (p_excluir_user_id is null or up.id <> p_excluir_user_id)
      and public.usuario_em_horario_atendimento(up.id, now())
      and (em.cota_diaria is null or public.leads_recebidos_hoje(up.id) < em.cota_diaria)
    group by em.id, up.id, up.nome, em.ultimo_lead_em, em.ordem
    order by count(l.id) asc, em.ultimo_lead_em asc nulls first, em.ordem asc
    limit 1;

    if found then
      return query select v_rec.membro_id, v_rec.user_id, v_rec.user_nome, 'menor_carga'::text,
        format('Menor carga ativa (%s leads abertos) na equipe "%s"', v_rec.carga_ativa, v_equipe.nome);
      return;
    end if;
  end if;
end;
$$;

-- Distribui um lead automaticamente avaliando regras -> equipe -> estratégia da equipe
create or replace function public.distribuir_lead_automaticamente(
  p_lead_id uuid,
  p_tipo text default 'automatica',
  p_excluir_user_id uuid default null,
  p_motivo_extra text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead public.leads%rowtype;
  v_valor numeric;
  v_equipe_id uuid;
  v_equipe public.equipes%rowtype;
  v_regra_nome text;
  v_escolhido record;
  v_sla_expira timestamptz;
  v_motivo text;
begin
  select * into v_lead from public.leads where id = p_lead_id;
  if not found then
    return jsonb_build_object('ok', false, 'erro', 'Lead não encontrado');
  end if;

  -- Obtém valor do negócio ou da primeira simulação associada
  v_valor := v_lead.valor_negocio;
  if v_valor is null then
    select s.valor_carta into v_valor
    from public.simulacoes s
    where s.lead_id = v_lead.id
    order by s.created_at desc
    limit 1;
  end if;

  -- Se já for redistribuição por SLA, mantém a mesma equipe se possível
  if p_tipo = 'sla_redistribuicao' and v_lead.equipe_id is not null then
    v_equipe_id := v_lead.equipe_id;
  else
    -- Avalia regras de roteamento por prioridade
    select r.equipe_id, r.nome
    into v_equipe_id, v_regra_nome
    from public.distribuicao_regras r
    join public.equipes e on e.id = r.equipe_id and e.ativa = true
    where r.ativa = true
      and (r.origem is null or r.origem = '' or lower(trim(r.origem)) = lower(trim(coalesce(v_lead.origem, ''))))
      and (r.segmento is null or r.segmento = '' or lower(coalesce(v_lead.segmento_interesse, '')) like '%' || lower(trim(r.segmento)) || '%')
      and (r.valor_min is null or coalesce(v_valor, 0) >= r.valor_min)
      and (r.valor_max is null or coalesce(v_valor, 0) <= r.valor_max)
    order by r.prioridade asc, r.created_at asc
    limit 1;

    -- Fallback: equipe padrão ativa
    if v_equipe_id is null then
      select id into v_equipe_id
      from public.equipes
      where ativa = true
      order by padrao desc, ordem asc, created_at asc
      limit 1;
    end if;
  end if;

  if v_equipe_id is null then
    return jsonb_build_object('ok', false, 'erro', 'Nenhuma equipe ativa configurada');
  end if;

  select * into v_equipe from public.equipes where id = v_equipe_id;

  select * into v_escolhido
  from public.escolher_proximo_membro_equipe(
    v_equipe_id,
    v_lead.origem,
    v_lead.segmento_interesse,
    v_valor,
    p_excluir_user_id
  );

  if v_escolhido.user_id is null then
    return jsonb_build_object('ok', false, 'erro', 'Nenhum consultor disponível na fila/horário');
  end if;

  if v_equipe.sla_ativo and v_equipe.sla_minutos is not null then
    v_sla_expira := now() + make_interval(mins => v_equipe.sla_minutos);
  else
    v_sla_expira := null;
  end if;

  v_motivo := v_escolhido.detalhe_motivo;
  if v_regra_nome is not null then
    v_motivo := format('Regra "%s" → %s', v_regra_nome, v_motivo);
  end if;
  if p_motivo_extra is not null and p_motivo_extra <> '' then
    v_motivo := format('%s (%s)', p_motivo_extra, v_motivo);
  end if;

  -- Atualiza lead
  update public.leads
  set
    responsavel_id = v_escolhido.user_id,
    responsavel = v_escolhido.user_nome,
    equipe_id = v_equipe_id,
    distribuido_em = now(),
    sla_expira_em = v_sla_expira,
    sla_redistribuicoes = case
      when p_tipo = 'sla_redistribuicao' then coalesce(sla_redistribuicoes, 0) + 1
      else coalesce(sla_redistribuicoes, 0)
    end,
    updated_at = now()
  where id = p_lead_id;

  -- Atualiza contadores do membro
  update public.equipe_membros
  set
    ultimo_lead_em = now(),
    leads_recebidos_ciclo = leads_recebidos_ciclo + 1
  where id = v_escolhido.membro_id;

  -- Log de auditoria
  insert into public.lead_distribuicao_logs (
    lead_id, equipe_id, de_user_id, para_user_id, tipo, estrategia, motivo, autor_id
  ) values (
    p_lead_id, v_equipe_id, v_lead.responsavel_id, v_escolhido.user_id,
    p_tipo, v_escolhido.estrategia_usada, v_motivo, auth.uid()
  );

  -- Registra no histórico do lead
  insert into public.lead_atividades (lead_id, tipo, descricao, autor)
  values (
    p_lead_id,
    'movimentacao',
    format('Lead atribuído para %s — %s', v_escolhido.user_nome, v_motivo),
    'Sistema de Distribuição'
  );

  return jsonb_build_object(
    'ok', true,
    'equipe_id', v_equipe_id,
    'user_id', v_escolhido.user_id,
    'user_nome', v_escolhido.user_nome,
    'motivo', v_motivo
  );
end;
$$;

-- Trigger automático na entrada de novos leads
create or replace function public.trg_fn_distribuir_novo_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.responsavel_id is null then
    perform public.distribuir_lead_automaticamente(new.id, 'automatica', null, null);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_distribuir_novo_lead on public.leads;
create trigger trg_distribuir_novo_lead
  after insert on public.leads
  for each row
  execute function public.trg_fn_distribuir_novo_lead();

-- Reatribuição manual com log e auditoria (RPC)
create or replace function public.reatribuir_lead_manual(
  p_lead_id uuid,
  p_novo_user_id uuid,
  p_equipe_id uuid default null,
  p_motivo text default 'Reatribuição manual'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead public.leads%rowtype;
  v_novo public.user_profiles%rowtype;
  v_autor_nome text;
  v_equipe public.equipes%rowtype;
  v_sla_expira timestamptz := null;
begin
  if not (public.is_admin() or public.has_permission('leads_reatribuir') or public.has_permission('distribuicao_gerenciar')) then
    raise exception 'Sem permissão para reatribuir leads';
  end if;

  select * into v_lead from public.leads where id = p_lead_id;
  if not found then
    raise exception 'Lead não encontrado';
  end if;

  select * into v_novo from public.user_profiles where id = p_novo_user_id;
  if not found then
    raise exception 'Consultor de destino não encontrado';
  end if;

  select nome into v_autor_nome from public.user_profiles where id = auth.uid();

  if coalesce(p_equipe_id, v_lead.equipe_id) is not null then
    select * into v_equipe from public.equipes where id = coalesce(p_equipe_id, v_lead.equipe_id);
    if found and v_equipe.sla_ativo and v_equipe.sla_minutos is not null and v_lead.primeiro_contato_em is null then
      v_sla_expira := now() + make_interval(mins => v_equipe.sla_minutos);
    end if;
  end if;

  update public.leads
  set
    responsavel_id = v_novo.id,
    responsavel = v_novo.nome,
    equipe_id = coalesce(p_equipe_id, v_lead.equipe_id),
    distribuido_em = now(),
    sla_expira_em = coalesce(v_sla_expira, sla_expira_em),
    updated_at = now()
  where id = p_lead_id;

  insert into public.lead_distribuicao_logs (
    lead_id, equipe_id, de_user_id, para_user_id, tipo, estrategia, motivo, autor_id
  ) values (
    p_lead_id, coalesce(p_equipe_id, v_lead.equipe_id), v_lead.responsavel_id, v_novo.id,
    'manual', null, coalesce(nullif(trim(p_motivo), ''), 'Reatribuição manual'), auth.uid()
  );

  insert into public.lead_atividades (lead_id, tipo, descricao, autor)
  values (
    p_lead_id,
    'movimentacao',
    format('Lead reatribuído para %s (%s)', v_novo.nome, coalesce(nullif(trim(p_motivo), ''), 'Reatribuição manual')),
    coalesce(v_autor_nome, 'Gestor')
  );

  return jsonb_build_object('ok', true, 'user_id', v_novo.id, 'user_nome', v_novo.nome);
end;
$$;

-- Redistribuição automática por SLA vencido (pode ser chamada manualmente ou via pg_cron)
create or replace function public.redistribuir_leads_sla()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rec record;
  v_res jsonb;
  v_total int := 0;
begin
  for v_rec in
    select l.id, l.responsavel_id, l.equipe_id, e.sla_minutos
    from public.leads l
    join public.equipes e on e.id = l.equipe_id and e.ativa = true and e.sla_ativo = true
    left join public.funil_etapas fe on fe.id = l.etapa_id
    where l.primeiro_contato_em is null
      and l.sla_expira_em is not null
      and l.sla_expira_em < now()
      and coalesce(fe.tipo, 'ativo') = 'ativo'
      and coalesce(l.sla_redistribuicoes, 0) < e.sla_max_redistribuicoes
    order by l.sla_expira_em asc
    limit 50
  loop
    v_res := public.distribuir_lead_automaticamente(
      v_rec.id,
      'sla_redistribuicao',
      v_rec.responsavel_id,
      format('SLA de %s min expirado sem primeiro contato', v_rec.sla_minutos)
    );
    if coalesce((v_res ->> 'ok')::boolean, false) then
      v_total := v_total + 1;
    end if;
  end loop;

  return jsonb_build_object('ok', true, 'redistribuidos', v_total);
end;
$$;

-- Marca primeiro_contato_em automaticamente ao registrar contato (ligação, whatsapp, proposta, nota)
create or replace function public.trg_fn_marcar_primeiro_contato_ativ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.tipo in ('ligacao', 'whatsapp', 'proposta', 'nota') then
    update public.leads
    set primeiro_contato_em = coalesce(primeiro_contato_em, now()),
        sla_expira_em = null
    where id = new.lead_id
      and primeiro_contato_em is null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_marcar_primeiro_contato_ativ on public.lead_atividades;
create trigger trg_marcar_primeiro_contato_ativ
  after insert on public.lead_atividades
  for each row
  execute function public.trg_fn_marcar_primeiro_contato_ativ();

-- Marca primeiro_contato_em automaticamente ao avançar de etapa no Kanban
create or replace function public.trg_fn_marcar_primeiro_contato_etapa()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.etapa_id is distinct from new.etapa_id and new.primeiro_contato_em is null then
    new.primeiro_contato_em := now();
    new.sla_expira_em := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_marcar_primeiro_contato_etapa on public.leads;
create trigger trg_marcar_primeiro_contato_etapa
  before update on public.leads
  for each row
  execute function public.trg_fn_marcar_primeiro_contato_etapa();

-- Permissões de execução das RPCs para usuários autenticados
grant execute on function public.distribuir_lead_automaticamente(uuid, text, uuid, text) to authenticated, service_role;
grant execute on function public.reatribuir_lead_manual(uuid, uuid, uuid, text) to authenticated, service_role;
grant execute on function public.redistribuir_leads_sla() to authenticated, service_role;

-- ============================================================================
-- OPCIONAL: Agendamento automático de SLA a cada 5 minutos (pg_cron)
-- Caso a extensão pg_cron esteja habilitada no Supabase (Database > Extensions),
-- execute o comando abaixo no SQL Editor:
--
-- select cron.schedule(
--   'vx3-redistribuir-leads-sla',
--   '*/5 * * * *',
--   $$select public.redistribuir_leads_sla();$$
-- );
-- ============================================================================

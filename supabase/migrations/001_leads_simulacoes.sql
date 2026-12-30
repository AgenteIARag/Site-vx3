-- Vertex Consórcios: leads e simulações
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  whatsapp text not null,
  email text,
  cidade text,
  created_at timestamptz not null default now()
);

create table if not exists public.simulacoes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  categoria text not null,
  valor_carta numeric(14,2) not null,
  prazo_meses int not null,
  parcela_estimada numeric(14,2) not null,
  created_at timestamptz not null default now()
);

alter table public.leads enable row level security;
alter table public.simulacoes enable row level security;

-- Visitantes anônimos só podem INSERIR (nunca ler) leads/simulações
create policy "anon insert leads" on public.leads
  for insert to anon, authenticated with check (true);
create policy "anon insert simulacoes" on public.simulacoes
  for insert to anon, authenticated with check (true);

grant insert on public.leads to anon;
grant insert on public.simulacoes to anon;
grant select, insert, update, delete on public.leads to authenticated;
grant select, insert, update, delete on public.simulacoes to authenticated;
grant all on public.leads to service_role;
grant all on public.simulacoes to service_role;

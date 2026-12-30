-- Vx3 Consórcios: configurações editáveis pelo painel Admin + permissões de leitura para equipe autenticada

create table if not exists public.site_config (
  id int primary key default 1 check (id = 1),
  nome_marca text not null default 'Vx3 Consórcios',
  whatsapp text not null default '557587099988',
  whatsapp_exibicao text not null default '(75) 8709-9988',
  email text not null default '',
  instagram text not null default '',
  cnpj text not null default '00.000.000/0001-00',
  endereco text not null default 'Endereço da empresa — Cidade/UF',
  horario text not null default 'Segunda a sexta-feira, das 08h às 18h.',
  percentual_contempladas numeric(6,2) not null default 5.00,
  hero_titulo text not null default 'Conquiste seus objetivos com o',
  hero_destaque text not null default 'consórcio certo.',
  hero_subtitulo text not null default 'Imóveis, veículos e serviços com planejamento para cada etapa da sua vida.',
  quem_somos_texto text not null default 'Somos uma empresa dedicada a apresentar soluções de consórcio com atendimento próximo, linguagem clara e foco no planejamento financeiro de cada cliente.',
  imagens jsonb not null default '{
    "logo": "",
    "trabalhe_capa": "/img/trabalhe-capa.jpg",
    "imovel": "/img/imovel.jpg",
    "veiculo": "/img/veiculo.jpg",
    "servicos": "/img/servicos.jpg"
  }'::jsonb,
  cards_produtos jsonb not null default '[
    {"titulo": "Imóveis", "descricao": "Casa, apartamento, terreno, imóvel comercial e construção.", "rota": "/imoveis", "imagem": "/img/imovel.jpg"},
    {"titulo": "Veículos", "descricao": "Carro, moto, utilitário e veículos de trabalho.", "rota": "/veiculos", "imagem": "/img/veiculo.jpg"},
    {"titulo": "Serviços", "descricao": "Saúde, estética, bem-estar e viagens.", "rota": "/servicos", "imagem": "/img/servicos.jpg"}
  ]'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.site_config (id) values (1) on conflict (id) do nothing;

-- RLS e GRANTs obrigatórios (Data API Supabase)
alter table public.site_config enable row level security;

grant select on public.site_config to anon;
grant select, insert, update, delete on public.site_config to authenticated;
grant all on public.site_config to service_role;

drop policy if exists "public read site_config" on public.site_config;
create policy "public read site_config" on public.site_config
  for select to anon, authenticated using (true);

drop policy if exists "admin manage site_config" on public.site_config;
create policy "admin manage site_config" on public.site_config
  for all to authenticated using (true) with check (true);

-- Policies de leitura e gerenciamento para o Admin autenticado nas tabelas existentes
drop policy if exists "admin read leads" on public.leads;
create policy "admin read leads" on public.leads
  for select to authenticated using (true);

drop policy if exists "admin delete leads" on public.leads;
create policy "admin delete leads" on public.leads
  for delete to authenticated using (true);

drop policy if exists "admin read simulacoes" on public.simulacoes;
create policy "admin read simulacoes" on public.simulacoes
  for select to authenticated using (true);

drop policy if exists "admin delete simulacoes" on public.simulacoes;
create policy "admin delete simulacoes" on public.simulacoes
  for delete to authenticated using (true);

drop policy if exists "admin read candidatos" on public.candidatos;
create policy "admin read candidatos" on public.candidatos
  for select to authenticated using (true);

drop policy if exists "admin delete candidatos" on public.candidatos;
create policy "admin delete candidatos" on public.candidatos
  for delete to authenticated using (true);

-- Bucket PÚBLICO para imagens do site enviadas pelo painel Admin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets', 'site-assets', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
on conflict (id) do nothing;

drop policy if exists "public read site-assets" on storage.objects;
create policy "public read site-assets" on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-assets');

drop policy if exists "admin write site-assets" on storage.objects;
create policy "admin write site-assets" on storage.objects
  for insert to authenticated with check (bucket_id = 'site-assets');

drop policy if exists "admin update site-assets" on storage.objects;
create policy "admin update site-assets" on storage.objects
  for update to authenticated using (bucket_id = 'site-assets');

drop policy if exists "admin delete site-assets" on storage.objects;
create policy "admin delete site-assets" on storage.objects
  for delete to authenticated using (bucket_id = 'site-assets');

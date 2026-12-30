-- Vertex Consórcios: banco de talentos (Trabalhe conosco)
create table if not exists public.candidatos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  telefone text not null,
  email text not null,
  cidade text,
  area_interesse text,
  experiencia text,
  curriculo_path text,
  created_at timestamptz not null default now()
);

alter table public.candidatos enable row level security;

create policy "anon insert candidatos" on public.candidatos
  for insert to anon, authenticated with check (true);

grant select on public.candidatos to anon;
grant insert on public.candidatos to anon;
grant select, insert, update, delete on public.candidatos to authenticated;
grant all on public.candidatos to service_role;

-- Bucket PRIVADO para currículos (5 MB, PDF/DOC/DOCX)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'curriculos', 'curriculos', false, 5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

-- Visitantes só podem ENVIAR arquivos; leitura apenas por usuários autenticados (equipe)
create policy "anon upload curriculos" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'curriculos');

create policy "equipe le curriculos" on storage.objects
  for select to authenticated using (bucket_id = 'curriculos');

-- Vx3 Consórcios: Banner rotativo da Home, cabeçalhos das seções, dropdown Segmentos, Micro Form do WhatsApp e TAG de origem nos leads

-- 1. Evolução da tabela de leads: segmento de interesse + garantia da coluna origem
alter table public.leads
  add column if not exists origem text not null default 'Simulador',
  add column if not exists segmento_interesse text;

create index if not exists idx_leads_origem on public.leads (origem);

-- 2. Evolução da tabela site_config para edição completa pelo Admin
alter table public.site_config
  add column if not exists banners_home jsonb not null default '[
    {
      "id": "slide-1",
      "kicker": "CONSÓRCIO DE IMÓVEIS",
      "titulo": "Conquiste o imóvel dos seus planos com o",
      "destaque": "consórcio certo.",
      "subtitulo": "Compre, construa ou invista sem juros de financiamento e com parcelas planejadas para o seu momento.",
      "botao_texto": "Simular consórcio de imóvel",
      "botao_link": "/simulacao?i=imovel",
      "imagem": "/img/banner-home-1.jpg",
      "ativo": true
    },
    {
      "id": "slide-2",
      "kicker": "CONSÓRCIO DE VEÍCULOS",
      "titulo": "Seu próximo carro ou frota com",
      "destaque": "planejamento inteligente.",
      "subtitulo": "Carros, motos, utilitários e pesados com poder de compra à vista e condições transparentes.",
      "botao_texto": "Simular consórcio de veículo",
      "botao_link": "/simulacao?i=veiculo",
      "imagem": "/img/banner-home-2.jpg",
      "ativo": true
    },
    {
      "id": "slide-3",
      "kicker": "CARTAS CONTEMPLADAS",
      "titulo": "Crédito já contemplado pronto para",
      "destaque": "realizar agora.",
      "subtitulo": "Consulte nosso painel atualizado em tempo real com centenas de cartas disponíveis para transferência.",
      "botao_texto": "Ver cartas contempladas",
      "botao_link": "/contempladas",
      "imagem": "/img/banner-home-3.svg",
      "ativo": true
    }
  ]'::jsonb,
  add column if not exists banner_intervalo_seg int not null default 6,
  add column if not exists menu_segmentos jsonb not null default '[
    {"label": "Imóveis", "rota": "/imoveis", "descricao": "Casa, apartamento, terreno, comercial e construção"},
    {"label": "Veículos", "rota": "/veiculos", "descricao": "Carro, moto, utilitário e veículos pesados"},
    {"label": "Serviços", "rota": "/servicos", "descricao": "Saúde, estética, bem-estar e viagens"}
  ]'::jsonb,
  add column if not exists micro_whats jsonb not null default '{
    "titulo": "Fale com um especialista",
    "subtitulo": "Preencha rapidamente seus dados para iniciar o atendimento pelo WhatsApp.",
    "botao_texto": "Iniciar conversa no WhatsApp",
    "segmentos": ["Imóveis", "Veículos", "Serviços", "Cartas Contempladas", "Outro"],
    "mensagem_padrao": "Olá! Sou {nome}, tenho interesse em {segmento} e gostaria de falar com um especialista da {marca}."
  }'::jsonb;

-- Garante que as chaves de cabeçalhos existam no JSON imagens do registro padrão (sem sobrescrever customizações)
update public.site_config
set imagens = jsonb_build_object(
  'logo', coalesce(imagens->>'logo', ''),
  'trabalhe_capa', coalesce(nullif(imagens->>'trabalhe_capa', ''), '/img/trabalhe-capa.jpg'),
  'imovel', coalesce(nullif(imagens->>'imovel', ''), '/img/imovel.jpg'),
  'veiculo', coalesce(nullif(imagens->>'veiculo', ''), '/img/veiculo.jpg'),
  'servicos', coalesce(nullif(imagens->>'servicos', ''), '/img/servicos.jpg'),
  'header_quem_somos', coalesce(nullif(imagens->>'header_quem_somos', ''), '/img/header-quem-somos.svg'),
  'header_imoveis', coalesce(nullif(imagens->>'header_imoveis', ''), '/img/header-imoveis.jpg'),
  'header_veiculos', coalesce(nullif(imagens->>'header_veiculos', ''), '/img/header-veiculos.jpg'),
  'header_servicos', coalesce(nullif(imagens->>'header_servicos', ''), '/img/header-servicos.jpg'),
  'header_contempladas', coalesce(nullif(imagens->>'header_contempladas', ''), '/img/header-contempladas.svg'),
  'header_como_funciona', coalesce(nullif(imagens->>'header_como_funciona', ''), '/img/header-como-funciona.svg'),
  'header_simulacao', coalesce(nullif(imagens->>'header_simulacao', ''), '/img/header-simulacao.svg'),
  'header_contato', coalesce(nullif(imagens->>'header_contato', ''), '/img/header-contato.svg')
)
where id = 1;

-- 3. RLS e GRANTs explícitos (Data API Supabase)
alter table public.leads enable row level security;
grant insert on public.leads to anon;
grant select, insert, update, delete on public.leads to authenticated;
grant all on public.leads to service_role;

alter table public.site_config enable row level security;
grant select on public.site_config to anon;
grant select, insert, update, delete on public.site_config to authenticated;
grant all on public.site_config to service_role;

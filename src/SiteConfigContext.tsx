import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from './supabase';
import { WHATSAPP } from './simulador';

export interface CardProdutoConfig {
  titulo: string;
  descricao: string;
  rota: string;
  imagem: string;
}

export interface BannerHomeSlide {
  id: string;
  kicker: string;
  titulo: string;
  destaque: string;
  subtitulo: string;
  botao_texto: string;
  botao_link: string;
  imagem: string;
  ativo: boolean;
}

export interface MenuSegmentoItem {
  label: string;
  rota: string;
  descricao: string;
}

export interface MicroWhatsConfig {
  titulo: string;
  subtitulo: string;
  botao_texto: string;
  segmentos: string[];
  mensagem_padrao: string;
}

export interface SiteImagensConfig {
  logo: string;
  trabalhe_capa: string;
  imovel: string;
  veiculo: string;
  servicos: string;
  header_quem_somos: string;
  header_imoveis: string;
  header_veiculos: string;
  header_servicos: string;
  header_contempladas: string;
  header_como_funciona: string;
  header_simulacao: string;
  header_contato: string;
}

export interface SiteConfig {
  nome_marca: string;
  whatsapp: string;
  whatsapp_exibicao: string;
  email: string;
  instagram: string;
  cnpj: string;
  endereco: string;
  horario: string;
  percentual_contempladas: number;
  hero_titulo: string;
  hero_destaque: string;
  hero_subtitulo: string;
  quem_somos_texto: string;
  imagens: SiteImagensConfig;
  cards_produtos: CardProdutoConfig[];
  banners_home: BannerHomeSlide[];
  banner_intervalo_seg: number;
  menu_segmentos: MenuSegmentoItem[];
  micro_whats: MicroWhatsConfig;
}

export const DEFAULT_BANNERS_HOME: BannerHomeSlide[] = [
  {
    id: 'slide-1',
    kicker: 'CONSÓRCIO DE IMÓVEIS',
    titulo: 'Conquiste o imóvel dos seus planos com o',
    destaque: 'consórcio certo.',
    subtitulo: 'Compre, construa ou invista sem juros de financiamento e com parcelas planejadas para o seu momento.',
    botao_texto: 'Simular consórcio de imóvel',
    botao_link: '/simulacao?i=imovel',
    imagem: '/img/banner-home-1.jpg',
    ativo: true,
  },
  {
    id: 'slide-2',
    kicker: 'CONSÓRCIO DE VEÍCULOS',
    titulo: 'Seu próximo carro ou frota com',
    destaque: 'planejamento inteligente.',
    subtitulo: 'Carros, motos, utilitários e pesados com poder de compra à vista e condições transparentes.',
    botao_texto: 'Simular consórcio de veículo',
    botao_link: '/simulacao?i=veiculo',
    imagem: '/img/banner-home-2.jpg',
    ativo: true,
  },
  {
    id: 'slide-3',
    kicker: 'CARTAS CONTEMPLADAS',
    titulo: 'Crédito já contemplado pronto para',
    destaque: 'realizar agora.',
    subtitulo: 'Consulte nosso painel atualizado em tempo real com centenas de cartas disponíveis para transferência.',
    botao_texto: 'Ver cartas contempladas',
    botao_link: '/contempladas',
    imagem: '/img/banner-home-3.svg',
    ativo: true,
  },
];

export const DEFAULT_MENU_SEGMENTOS: MenuSegmentoItem[] = [
  { label: 'Imóveis', rota: '/imoveis', descricao: 'Casa, apartamento, terreno, comercial e construção' },
  { label: 'Veículos', rota: '/veiculos', descricao: 'Carro, moto, utilitário e veículos pesados' },
  { label: 'Serviços', rota: '/servicos', descricao: 'Saúde, estética, bem-estar e viagens' },
];

export const DEFAULT_MICRO_WHATS: MicroWhatsConfig = {
  titulo: 'Fale com um especialista',
  subtitulo: 'Preencha rapidamente seus dados para iniciar o atendimento pelo WhatsApp.',
  botao_texto: 'Iniciar conversa no WhatsApp',
  segmentos: ['Imóveis', 'Veículos', 'Serviços', 'Cartas Contempladas', 'Outro'],
  mensagem_padrao: 'Olá! Sou {nome}, tenho interesse em {segmento} e gostaria de falar com um especialista da {marca}.',
};

export const DEFAULT_CONFIG: SiteConfig = {
  nome_marca: 'Vx3 Consórcios',
  whatsapp: WHATSAPP,
  whatsapp_exibicao: '(75) 8709-9988',
  email: '',
  instagram: '',
  cnpj: '00.000.000/0001-00',
  endereco: 'Endereço da empresa — Cidade/UF',
  horario: 'Segunda a sexta-feira, das 08h às 18h.',
  percentual_contempladas: 5,
  hero_titulo: 'Conquiste seus objetivos com o',
  hero_destaque: 'consórcio certo.',
  hero_subtitulo: 'Imóveis, veículos e serviços com planejamento para cada etapa da sua vida.',
  quem_somos_texto:
    'Somos uma empresa dedicada a apresentar soluções de consórcio com atendimento próximo, linguagem clara e foco no planejamento financeiro de cada cliente.',
  imagens: {
    logo: '',
    trabalhe_capa: '/img/trabalhe-capa.jpg',
    imovel: '/img/imovel.jpg',
    veiculo: '/img/veiculo.jpg',
    servicos: '/img/servicos.jpg',
    header_quem_somos: '/img/header-quem-somos.svg',
    header_imoveis: '/img/header-imoveis.jpg',
    header_veiculos: '/img/header-veiculos.jpg',
    header_servicos: '/img/header-servicos.jpg',
    header_contempladas: '/img/header-contempladas.svg',
    header_como_funciona: '/img/header-como-funciona.svg',
    header_simulacao: '/img/header-simulacao.svg',
    header_contato: '/img/header-contato.svg',
  },
  cards_produtos: [
    { titulo: 'Imóveis', descricao: 'Casa, apartamento, terreno, imóvel comercial e construção.', rota: '/imoveis', imagem: '/img/imovel.jpg' },
    { titulo: 'Veículos', descricao: 'Carro, moto, utilitário e veículos de trabalho.', rota: '/veiculos', imagem: '/img/veiculo.jpg' },
    { titulo: 'Serviços', descricao: 'Saúde, estética, bem-estar e viagens.', rota: '/servicos', imagem: '/img/servicos.jpg' },
  ],
  banners_home: DEFAULT_BANNERS_HOME,
  banner_intervalo_seg: 6,
  menu_segmentos: DEFAULT_MENU_SEGMENTOS,
  micro_whats: DEFAULT_MICRO_WHATS,
};

interface CtxType {
  config: SiteConfig;
  recarregarConfig: () => Promise<void>;
  setConfigLocal: (c: SiteConfig) => void;
  zapLinkCfg: (msg: string) => string;
  microWhatsOpen: boolean;
  microWhatsSegmentoInicial: string;
  abrirMicroWhats: (segmentoInicial?: string) => void;
  fecharMicroWhats: () => void;
}

const SiteConfigContext = createContext<CtxType>({
  config: DEFAULT_CONFIG,
  recarregarConfig: async () => {},
  setConfigLocal: () => {},
  zapLinkCfg: (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`,
  microWhatsOpen: false,
  microWhatsSegmentoInicial: '',
  abrirMicroWhats: () => {},
  fecharMicroWhats: () => {},
});

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_CONFIG);
  const [microWhatsOpen, setMicroWhatsOpen] = useState(false);
  const [microWhatsSegmentoInicial, setMicroWhatsSegmentoInicial] = useState('');

  const recarregarConfig = async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from('site_config').select('*').eq('id', 1).maybeSingle();
      if (error || !data) return;
      const mergedImages = { ...DEFAULT_CONFIG.imagens };
      if (data.imagens && typeof data.imagens === 'object') {
        for (const [k, v] of Object.entries(data.imagens as Record<string, unknown>)) {
          if (typeof v === 'string' && (k === 'logo' || v.trim() !== '')) {
            (mergedImages as Record<string, string>)[k] = v;
          }
        }
      }
      setConfig({
        ...DEFAULT_CONFIG,
        ...data,
        percentual_contempladas: Number(data.percentual_contempladas ?? 5),
        banner_intervalo_seg: Number(data.banner_intervalo_seg ?? 6),
        imagens: mergedImages,
        cards_produtos: Array.isArray(data.cards_produtos) && data.cards_produtos.length ? data.cards_produtos : DEFAULT_CONFIG.cards_produtos,
        banners_home: Array.isArray(data.banners_home) && data.banners_home.length ? data.banners_home : DEFAULT_CONFIG.banners_home,
        menu_segmentos: Array.isArray(data.menu_segmentos) && data.menu_segmentos.length ? data.menu_segmentos : DEFAULT_CONFIG.menu_segmentos,
        micro_whats: data.micro_whats && typeof data.micro_whats === 'object'
          ? {
              ...DEFAULT_MICRO_WHATS,
              ...data.micro_whats,
              segmentos: Array.isArray(data.micro_whats.segmentos) && data.micro_whats.segmentos.length
                ? data.micro_whats.segmentos
                : DEFAULT_MICRO_WHATS.segmentos,
            }
          : DEFAULT_MICRO_WHATS,
      });
    } catch (e) {
      console.warn('Usando configuração padrão do site:', e);
    }
  };

  useEffect(() => {
    recarregarConfig();
  }, []);

  const zapLinkCfg = (msg: string) => {
    const num = (config.whatsapp || WHATSAPP).replace(/\D/g, '');
    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  };

  const abrirMicroWhats = (segmentoInicial = '') => {
    setMicroWhatsSegmentoInicial(segmentoInicial);
    setMicroWhatsOpen(true);
  };

  const fecharMicroWhats = () => setMicroWhatsOpen(false);

  return (
    <SiteConfigContext.Provider
      value={{
        config,
        recarregarConfig,
        setConfigLocal: setConfig,
        zapLinkCfg,
        microWhatsOpen,
        microWhatsSegmentoInicial,
        abrirMicroWhats,
        fecharMicroWhats,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
}

export const useSiteConfig = () => useContext(SiteConfigContext);

export type UserRole = 'admin' | 'gerente' | 'consultor';

export type PermissaoKey =
  | 'funil_ver'
  | 'funil_editar'
  | 'leads_ver_todos'
  | 'leads_reatribuir'
  | 'leads_excluir'
  | 'leads_exportar'
  | 'candidatos_ver'
  | 'funil_config'
  | 'site_config'
  | 'usuarios_gerenciar'
  | 'distribuicao_gerenciar';

export type PermissoesMap = Record<PermissaoKey, boolean>;

export interface UserProfile {
  id: string;
  email: string;
  nome: string;
  cargo?: string | null;
  whatsapp?: string | null;
  role: UserRole;
  ativo: boolean;
  permissoes: Partial<PermissoesMap>;
  disponivel_fila: boolean;
  horario_inicio: string; // 'HH:MM' ou 'HH:MM:SS'
  horario_fim: string;
  dias_semana: number[]; // 0=Dom .. 6=Sab
  ignorar_horario: boolean;
  created_at?: string;
  updated_at?: string;
}

export type EstrategiaDistribuicao = 'round_robin' | 'peso_cota' | 'segmento' | 'menor_carga';

export interface Equipe {
  id: string;
  nome: string;
  descricao?: string | null;
  ativa: boolean;
  padrao: boolean;
  estrategia: EstrategiaDistribuicao;
  sla_ativo: boolean;
  sla_minutos?: number | null;
  sla_max_redistribuicoes: number;
  ordem: number;
  created_at?: string;
  updated_at?: string;
}

export interface EquipeMembro {
  id: string;
  equipe_id: string;
  user_id: string;
  ativo_fila: boolean;
  peso: number;
  cota_diaria?: number | null;
  segmentos: string[];
  origens: string[];
  valor_min?: number | null;
  valor_max?: number | null;
  ordem: number;
  leads_recebidos_ciclo: number;
  ultimo_lead_em?: string | null;
  created_at?: string;
}

export interface DistribuicaoRegra {
  id: string;
  nome: string;
  ativa: boolean;
  prioridade: number;
  equipe_id: string;
  origem?: string | null;
  segmento?: string | null;
  valor_min?: number | null;
  valor_max?: number | null;
  created_at?: string;
}

export interface LeadDistribuicaoLog {
  id: string;
  lead_id: string;
  equipe_id?: string | null;
  de_user_id?: string | null;
  para_user_id?: string | null;
  tipo: 'automatica' | 'manual' | 'sla_redistribuicao';
  estrategia?: string | null;
  motivo: string;
  autor_id?: string | null;
  created_at: string;
}

export const ROLE_META: Record<UserRole, { label: string; desc: string; color: string; bg: string }> = {
  admin: {
    label: 'Administrador',
    desc: 'Acesso total ao CRM, equipe, distribuição e configurações do site.',
    color: '#0B1F3A',
    bg: '#E8EEF7',
  },
  gerente: {
    label: 'Gerente Comercial',
    desc: 'Visualiza todos os leads, reatribui, gerencia funis e distribuição.',
    color: '#1D4ED8',
    bg: '#EFF6FF',
  },
  consultor: {
    label: 'Consultor / Vendedor',
    desc: 'Atende exclusivamente os leads atribuídos a ele no funil e lista.',
    color: '#15803D',
    bg: '#DCFCE7',
  },
};

export const ESTRATEGIA_META: Record<
  EstrategiaDistribuicao,
  { label: string; resumo: string; color: string; bg: string }
> = {
  round_robin: {
    label: 'Rodízio igualitário (Round-Robin)',
    resumo: 'Distribui em fila 1 a 1 entre os consultores disponíveis na equipe.',
    color: '#1D4ED8',
    bg: '#EFF6FF',
  },
  peso_cota: {
    label: 'Rodízio com peso e cota',
    resumo: 'Respeita o peso (1 a 10) e limite diário de leads de cada consultor.',
    color: '#7C3AED',
    bg: '#F5F3FF',
  },
  segmento: {
    label: 'Por segmento, origem ou valor',
    resumo: 'Direciona para o consultor especialista no produto/origem/faixa de carta.',
    color: '#B45309',
    bg: '#FEF3C7',
  },
  menor_carga: {
    label: 'Balanceamento por menor carga',
    resumo: 'Entrega para quem possui menos leads ativos em aberto no momento.',
    color: '#0F766E',
    bg: '#F0FDFA',
  },
};

export const PERMISSOES_DEFINICAO: {
  key: PermissaoKey;
  label: string;
  grupo: 'CRM & Leads' | 'Gestão & Equipe' | 'Site Institucional';
  desc: string;
}[] = [
  { key: 'funil_ver', label: 'Ver Funil e Leads', grupo: 'CRM & Leads', desc: 'Acessar o Kanban e a lista de leads.' },
  { key: 'funil_editar', label: 'Movimentar e editar leads', grupo: 'CRM & Leads', desc: 'Mudar etapas, registrar notas e follow-ups.' },
  { key: 'leads_ver_todos', label: 'Ver leads de toda a equipe', grupo: 'CRM & Leads', desc: 'Sem isso, vê apenas os próprios leads.' },
  { key: 'leads_reatribuir', label: 'Reatribuir leads', grupo: 'CRM & Leads', desc: 'Transferir leads entre consultores manualmente.' },
  { key: 'leads_exportar', label: 'Exportar leads (CSV)', grupo: 'CRM & Leads', desc: 'Baixar planilha CSV dos leads visíveis.' },
  { key: 'leads_excluir', label: 'Excluir leads', grupo: 'CRM & Leads', desc: 'Remover leads permanentemente do banco.' },
  { key: 'funil_config', label: 'Configurar Funis e Etapas', grupo: 'Gestão & Equipe', desc: 'Criar/editar funis e colunas do Kanban.' },
  { key: 'distribuicao_gerenciar', label: 'Gerenciar Distribuição e Equipes', grupo: 'Gestão & Equipe', desc: 'Configurar equipes, regras, filas e SLA.' },
  { key: 'usuarios_gerenciar', label: 'Gerenciar Usuários e Permissões', grupo: 'Gestão & Equipe', desc: 'Criar usuários, senhas e ajustar acessos.' },
  { key: 'candidatos_ver', label: 'Ver Candidatos (RH)', grupo: 'Gestão & Equipe', desc: 'Visualizar e baixar currículos enviados.' },
  { key: 'site_config', label: 'Editar Site Institucional', grupo: 'Site Institucional', desc: 'Alterar dados da empresa, taxas, banners e imagens.' },
];

export const PERMISSOES_PADRAO: Record<UserRole, PermissoesMap> = {
  admin: {
    funil_ver: true,
    funil_editar: true,
    leads_ver_todos: true,
    leads_reatribuir: true,
    leads_excluir: true,
    leads_exportar: true,
    candidatos_ver: true,
    funil_config: true,
    site_config: true,
    usuarios_gerenciar: true,
    distribuicao_gerenciar: true,
  },
  gerente: {
    funil_ver: true,
    funil_editar: true,
    leads_ver_todos: true,
    leads_reatribuir: true,
    leads_excluir: false,
    leads_exportar: true,
    candidatos_ver: true,
    funil_config: true,
    site_config: false,
    usuarios_gerenciar: false,
    distribuicao_gerenciar: true,
  },
  consultor: {
    funil_ver: true,
    funil_editar: true,
    leads_ver_todos: false,
    leads_reatribuir: false,
    leads_excluir: false,
    leads_exportar: false,
    candidatos_ver: false,
    funil_config: false,
    site_config: false,
    usuarios_gerenciar: false,
    distribuicao_gerenciar: false,
  },
};

export const DIAS_SEMANA_LABELS = [
  { idx: 0, curto: 'Dom', nome: 'Domingo' },
  { idx: 1, curto: 'Seg', nome: 'Segunda' },
  { idx: 2, curto: 'Ter', nome: 'Terça' },
  { idx: 3, curto: 'Qua', nome: 'Quarta' },
  { idx: 4, curto: 'Qui', nome: 'Quinta' },
  { idx: 5, curto: 'Sex', nome: 'Sexta' },
  { idx: 6, curto: 'Sáb', nome: 'Sábado' },
];

export const SEGMENTOS_PADRAO = [
  'Imóvel',
  'Automóvel',
  'Motocicleta',
  'Pesados',
  'Serviços',
  'Agro / Máquinas',
  'Contemplada',
];

export function temPermissao(profile: UserProfile | null, key: PermissaoKey): boolean {
  if (!profile || !profile.ativo) return false;
  if (profile.role === 'admin') return true;
  if (profile.permissoes && typeof profile.permissoes[key] === 'boolean') {
    return Boolean(profile.permissoes[key]);
  }
  return PERMISSOES_PADRAO[profile.role][key];
}

export function perfilEmHorarioAgora(profile: UserProfile): boolean {
  if (!profile.ativo || !profile.disponivel_fila) return false;
  if (profile.ignorar_horario) return true;
  const agora = new Date();
  const dow = agora.getDay();
  if (!profile.dias_semana?.includes(dow)) return false;
  const hh = String(agora.getHours()).padStart(2, '0');
  const mm = String(agora.getMinutes()).padStart(2, '0');
  const atual = `${hh}:${mm}`;
  const ini = (profile.horario_inicio || '08:00').slice(0, 5);
  const fim = (profile.horario_fim || '19:00').slice(0, 5);
  if (ini <= fim) return atual >= ini && atual <= fim;
  return atual >= ini || atual <= fim;
}

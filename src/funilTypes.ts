import { brl } from './simulador';

export type TipoEtapa = 'ativo' | 'ganho' | 'perdido';
export type PrioridadeLead = 'baixa' | 'media' | 'alta' | 'urgente';
export type TipoAtividade = 'nota' | 'ligacao' | 'whatsapp' | 'proposta' | 'movimentacao';

export interface Funil {
  id: string;
  nome: string;
  descricao?: string | null;
  padrao: boolean;
  ordem: number;
  created_at: string;
}

export interface FunilEtapa {
  id: string;
  funil_id: string;
  nome: string;
  cor: string;
  ordem: number;
  tipo: TipoEtapa;
  mostrar_contagem: boolean;
  mostrar_total_valor: boolean;
  mostrar_total_parcelas: boolean;
  limite_wip?: number | null;
  created_at?: string;
}

export interface SimulacaoRow {
  id: string;
  lead_id?: string | null;
  categoria: string;
  valor_carta: number;
  prazo_meses: number;
  parcela_estimada: number;
  created_at?: string;
}

export interface LeadRow {
  id: string;
  nome: string;
  whatsapp: string;
  email?: string | null;
  cidade?: string | null;
  created_at: string;
  funil_id?: string | null;
  etapa_id?: string | null;
  posicao?: number;
  prioridade?: PrioridadeLead;
  responsavel?: string | null;
  responsavel_id?: string | null;
  equipe_id?: string | null;
  distribuido_em?: string | null;
  primeiro_contato_em?: string | null;
  sla_expira_em?: string | null;
  sla_redistribuicoes?: number;
  origem?: string | null;
  segmento_interesse?: string | null;
  observacoes?: string | null;
  proximo_contato?: string | null;
  valor_negocio?: number | null;
  motivo_perda?: string | null;
  updated_at?: string | null;
  simulacoes?: SimulacaoRow[];
}

export interface LeadAtividade {
  id: string;
  lead_id: string;
  tipo: TipoAtividade;
  descricao: string;
  autor?: string | null;
  created_at: string;
}

export const CORES_ETAPAS = [
  '#0B1F3A', // Navy Vertex
  '#2563EB', // Azul
  '#0891B2', // Ciano
  '#7C3AED', // Roxo
  '#C9A24B', // Dourado Vertex
  '#D97706', // Âmbar
  '#16A34A', // Verde Ganho
  '#DC2626', // Vermelho Perdido
  '#475569', // Slate
];

export const PRIORIDADE_META: Record<PrioridadeLead, { label: string; color: string; bg: string }> = {
  baixa: { label: 'Baixa', color: '#475569', bg: '#F1F5F9' },
  media: { label: 'Média', color: '#1D4ED8', bg: '#EFF6FF' },
  alta: { label: 'Alta', color: '#B45309', bg: '#FEF3C7' },
  urgente: { label: 'Urgente', color: '#B91C1C', bg: '#FEE2E2' },
};

export const TIPO_ETAPA_META: Record<TipoEtapa, { label: string; color: string; bg: string }> = {
  ativo: { label: 'Em andamento', color: '#1E3A66', bg: '#EFF6FF' },
  ganho: { label: 'Ganho (Venda)', color: '#15803D', bg: '#DCFCE7' },
  perdido: { label: 'Perdido', color: '#B91C1C', bg: '#FEE2E2' },
};

export const ORIGENS_LEAD = ['Simulador', 'Formulário', 'MicroWhats', 'WhatsApp', 'Indicação', 'Instagram', 'Tráfego Pago', 'Manual'];

export const ORIGEM_META: Record<string, { label: string; color: string; bg: string; border: string }> = {
  Simulador: { label: 'Simulador', color: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE' },
  Formulário: { label: 'Formulário', color: '#B45309', bg: '#FEF3C7', border: '#FDE68A' },
  MicroWhats: { label: 'MicroWhats', color: '#15803D', bg: '#DCFCE7', border: '#BBF7D0' },
  WhatsApp: { label: 'WhatsApp', color: '#15803D', bg: '#ECFDF5', border: '#A7F3D0' },
  Indicação: { label: 'Indicação', color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE' },
  Instagram: { label: 'Instagram', color: '#BE185D', bg: '#FDF2F8', border: '#FBCFE8' },
  'Tráfego Pago': { label: 'Tráfego Pago', color: '#0F766E', bg: '#F0FDFA', border: '#99F6E4' },
  Manual: { label: 'Manual', color: '#475569', bg: '#F1F5F9', border: '#CBD5E1' },
};

export function metaOrigem(origem?: string | null) {
  const key = (origem || 'Simulador').trim();
  return ORIGEM_META[key] || { label: key, color: '#334155', bg: '#F1F5F9', border: '#CBD5E1' };
}

export const ETAPAS_PADRAO_TEMPLATE: Omit<FunilEtapa, 'id' | 'funil_id'>[] = [
  { nome: 'Novo Lead', cor: '#0B1F3A', ordem: 0, tipo: 'ativo', mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: false, limite_wip: null },
  { nome: 'Contato Realizado', cor: '#2563EB', ordem: 1, tipo: 'ativo', mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: false, limite_wip: null },
  { nome: 'Proposta Enviada', cor: '#C9A24B', ordem: 2, tipo: 'ativo', mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: true, limite_wip: null },
  { nome: 'Em Negociação', cor: '#D97706', ordem: 3, tipo: 'ativo', mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: true, limite_wip: null },
  { nome: 'Venda Fechada', cor: '#16A34A', ordem: 4, tipo: 'ganho', mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: true, limite_wip: null },
  { nome: 'Perdido', cor: '#DC2626', ordem: 5, tipo: 'perdido', mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: false, limite_wip: null },
];

export function valorCartaLead(lead: LeadRow): number {
  if (lead.valor_negocio !== null && lead.valor_negocio !== undefined && Number(lead.valor_negocio) > 0) {
    return Number(lead.valor_negocio);
  }
  const sim = lead.simulacoes?.[0];
  return sim ? Number(sim.valor_carta) || 0 : 0;
}

export function parcelaLead(lead: LeadRow): number {
  const sim = lead.simulacoes?.[0];
  return sim ? Number(sim.parcela_estimada) || 0 : 0;
}

export function brlCompacto(v: number): string {
  if (v >= 1_000_000) {
    return `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}M`;
  }
  if (v >= 1_000) {
    return `R$ ${(v / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`;
  }
  return brl(v);
}

export function tempoRelativo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `há ${d}d`;
  const m = Math.floor(d / 30);
  return `há ${m}m`;
}

export function statusFollowUp(iso?: string | null): { status: 'atrasado' | 'hoje' | 'futuro' | null; label: string } {
  if (!iso) return { status: null, label: '' };
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return { status: null, label: '' };
  const agora = new Date();
  const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const fimHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 23, 59, 59, 999);
  const horaFmt = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const diaFmt = dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

  if (dt < agora) {
    return { status: 'atrasado', label: `Atrasado · ${diaFmt} ${horaFmt}` };
  }
  if (dt >= inicioHoje && dt <= fimHoje) {
    return { status: 'hoje', label: `Hoje · ${horaFmt}` };
  }
  return { status: 'futuro', label: `${diaFmt} · ${horaFmt}` };
}

export function linkWhatsAppLead(lead: LeadRow, nomeMarca: string): string {
  const num = lead.whatsapp.replace(/\D/g, '');
  const tel = num.startsWith('55') ? num : `55${num}`;
  const sim = lead.simulacoes?.[0];
  const msg = sim
    ? `Olá ${lead.nome}, tudo bem? Aqui é da ${nomeMarca}! Vi sua simulação de consórcio de ${sim.categoria} no valor de ${brl(Number(sim.valor_carta))} em ${sim.prazo_meses}x. Posso te apresentar as melhores condições?`
    : `Olá ${lead.nome}, tudo bem? Aqui é da ${nomeMarca}!`;
  return `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;
}

export function iniciais(texto?: string | null): string {
  if (!texto) return '?';
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

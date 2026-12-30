import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;

export type OrigemLeadTag = 'Simulador' | 'Formulário' | 'MicroWhats' | string;

export interface LeadInput {
  nome: string;
  whatsapp: string;
  email?: string;
  cidade?: string;
  origem?: OrigemLeadTag;
  segmento_interesse?: string;
}

export interface SimInput {
  categoria: string;
  valor_carta: number;
  prazo_meses: number;
  parcela_estimada: number;
}

export interface CandidatoInput {
  nome: string;
  telefone: string;
  email: string;
  cidade?: string;
  area_interesse?: string;
  experiencia?: string;
}

export const CURRICULO_MAX = 5 * 1024 * 1024;
export const CURRICULO_TIPOS = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export async function salvarCandidato(c: CandidatoInput, arquivo: File | null) {
  if (!supabase) throw new Error('Supabase não configurado');
  const id = crypto.randomUUID();
  let curriculo_path: string | undefined;
  if (arquivo) {
    const nomeSeguro = arquivo.name.normalize('NFD').replace(/[^\w.-]+/g, '_').slice(-80);
    curriculo_path = `${id}/${nomeSeguro}`;
    const { error: eUp } = await supabase.storage.from('curriculos').upload(curriculo_path, arquivo, {
      contentType: arquivo.type,
      upsert: false,
    });
    if (eUp) throw eUp;
  }
  const { error } = await supabase.from('candidatos').insert({ id, ...c, curriculo_path });
  if (error) throw error;
}

export async function salvarLeadSimples(lead: LeadInput) {
  if (!supabase) {
    console.warn('Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY');
    return;
  }
  const leadId = crypto.randomUUID();
  const payload = {
    id: leadId,
    nome: lead.nome.trim(),
    whatsapp: lead.whatsapp.replace(/\D/g, ''),
    email: lead.email?.trim() || undefined,
    cidade: lead.cidade?.trim() || undefined,
    origem: lead.origem || 'Formulário',
    segmento_interesse: lead.segmento_interesse?.trim() || undefined,
  };
  const { error } = await supabase.from('leads').insert(payload);
  if (error) {
    // Fallback caso a migration 005 ainda não tenha criado a coluna segmento_interesse
    if (error.message?.includes('segmento_interesse')) {
      const { segmento_interesse: _ignored, ...semSeg } = payload;
      const { error: e2 } = await supabase.from('leads').insert({
        ...semSeg,
        observacoes: lead.segmento_interesse ? `Segmento de interesse: ${lead.segmento_interesse}` : undefined,
      });
      if (e2) throw e2;
      return;
    }
    throw error;
  }
}

export async function salvarLeadESimulacao(lead: LeadInput, sim: SimInput) {
  if (!supabase) {
    console.warn('Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY');
    return;
  }
  // UUID gerado no cliente: anon não tem SELECT, então não dá para ler o id de volta.
  const leadId = crypto.randomUUID();
  const payload = {
    id: leadId,
    ...lead,
    origem: lead.origem || 'Simulador',
    segmento_interesse: lead.segmento_interesse || sim.categoria,
    valor_negocio: sim.valor_carta,
  };
  const { error: e1 } = await supabase.from('leads').insert(payload);
  if (e1) {
    if (e1.message?.includes('segmento_interesse')) {
      const { segmento_interesse: _ignored, ...semSeg } = payload;
      const { error: eFallback } = await supabase.from('leads').insert(semSeg);
      if (eFallback) throw eFallback;
    } else {
      throw e1;
    }
  }
  const { error: e2 } = await supabase.from('simulacoes').insert({ lead_id: leadId, ...sim });
  if (e2) throw e2;
}

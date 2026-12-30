export type Categoria = 'imovel' | 'veiculo' | 'pesados' | 'servicos';

export interface Regra {
  label: string;
  min: number;
  max: number;
  step: number;
  prazoMin: number;
  prazoMax: number;
  prazoStep: number;
  taxaAdm: number; // taxa de administração total (%)
  fundoReserva: number; // %
}

export const REGRAS: Record<Categoria, Regra> = {
  imovel: { label: 'Imóveis', min: 100000, max: 1500000, step: 10000, prazoMin: 60, prazoMax: 240, prazoStep: 12, taxaAdm: 20, fundoReserva: 2 },
  veiculo: { label: 'Veículos', min: 35000, max: 250000, step: 5000, prazoMin: 36, prazoMax: 100, prazoStep: 4, taxaAdm: 16, fundoReserva: 2 },
  pesados: { label: 'Pesados', min: 150000, max: 600000, step: 10000, prazoMin: 48, prazoMax: 120, prazoStep: 6, taxaAdm: 14, fundoReserva: 2 },
  servicos: { label: 'Serviços', min: 15000, max: 60000, step: 1000, prazoMin: 12, prazoMax: 48, prazoStep: 6, taxaAdm: 18, fundoReserva: 2 },
};

export function calcularParcela(valor: number, prazo: number, r: Regra): number {
  const total = valor * (1 + (r.taxaAdm + r.fundoReserva) / 100);
  return total / prazo;
}

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 });

export const WHATSAPP = import.meta.env.VITE_WHATSAPP_NUMBER || '557587099988';

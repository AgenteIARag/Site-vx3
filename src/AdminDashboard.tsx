import { useMemo, useState } from 'react';
import {
  Avatar, Box, Button, Chip, Divider, LinearProgress, MenuItem, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField,
  ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import RemoveIcon from '@mui/icons-material/Remove';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import PercentIcon from '@mui/icons-material/Percent';
import SpeedIcon from '@mui/icons-material/Speed';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import TodayIcon from '@mui/icons-material/Today';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import PhoneMissedIcon from '@mui/icons-material/PhoneMissed';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import ViewKanbanIcon from '@mui/icons-material/ViewKanban';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import FilterListIcon from '@mui/icons-material/FilterList';
import { brl } from './simulador';
import { CRM_DISPLAY_FONT, M3 } from './theme';
import {
  Funil, FunilEtapa, LeadRow, brlCompacto, iniciais, metaOrigem, parcelaLead,
  statusFollowUp, valorCartaLead,
} from './funilTypes';
import { LeadDistribuicaoLog, UserProfile } from './authTypes';

type PeriodoKey = 'hoje' | '7d' | '30d' | '90d' | 'mes' | 'tudo';
type MetricaGrafico = 'volume' | 'quantidade';

interface Props {
  leads: LeadRow[];
  funis: Funil[];
  etapas: FunilEtapa[];
  usuarios: UserProfile[];
  logsDistribuicao: LeadDistribuicaoLog[];
  loading: boolean;
  podeVerTodos: boolean;
  onRecarregar: () => Promise<void>;
  onIrParaFunil: () => void;
  onAbrirLead: (lead: LeadRow) => void;
}

const CORES_SEGMENTOS = [
  '#0B57D0',
  '#146C2E',
  '#C9A24B',
  '#7C3AED',
  '#0891B2',
  '#D97706',
  '#BE185D',
  '#475569',
];

const TABULAR_SX = { fontVariantNumeric: 'tabular-nums' };

function intervaloPeriodo(periodo: PeriodoKey): { inicio: Date | null; fim: Date; prevInicio: Date | null; prevFim: Date | null; label: string } {
  const agora = new Date();
  const fim = agora;

  if (periodo === 'tudo') {
    return { inicio: null, fim, prevInicio: null, prevFim: null, label: 'Todo o período' };
  }
  if (periodo === 'hoje') {
    const inicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 0, 0, 0, 0);
    const prevInicio = new Date(inicio.getTime() - 24 * 60 * 60 * 1000);
    const prevFim = new Date(inicio.getTime() - 1);
    return { inicio, fim, prevInicio, prevFim, label: 'Hoje' };
  }
  if (periodo === 'mes') {
    const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1, 0, 0, 0, 0);
    const prevInicio = new Date(agora.getFullYear(), agora.getMonth() - 1, 1, 0, 0, 0, 0);
    const prevFim = new Date(inicio.getTime() - 1);
    return { inicio, fim, prevInicio, prevFim, label: 'Este mês' };
  }
  const dias = periodo === '7d' ? 7 : periodo === '30d' ? 30 : 90;
  const ms = dias * 24 * 60 * 60 * 1000;
  const inicio = new Date(agora.getTime() - ms);
  const prevInicio = new Date(inicio.getTime() - ms);
  const prevFim = new Date(inicio.getTime() - 1);
  return { inicio, fim, prevInicio, prevFim, label: `Últimos ${dias} dias` };
}

function calcDelta(atual: number, anterior: number): number | null {
  if (anterior === 0) return atual > 0 ? 100 : null;
  return ((atual - anterior) / anterior) * 100;
}

function formatarDuracaoMin(minutos: number | null): string {
  if (minutos === null || Number.isNaN(minutos)) return '—';
  if (minutos < 1) return '< 1 min';
  if (minutos < 60) return `${Math.round(minutos)} min`;
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  if (h < 24) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  const hr = h % 24;
  return hr > 0 ? `${d}d ${hr}h` : `${d}d`;
}

function normalizarSegmento(lead: LeadRow): string {
  const bruto = (lead.simulacoes?.[0]?.categoria || lead.segmento_interesse || '').trim();
  if (!bruto) return 'Não informado';
  const low = bruto.toLowerCase();
  if (low.includes('imóv') || low.includes('imov')) return 'Imóvel';
  if (low.includes('auto') || low.includes('veíc') || low.includes('veic') || low.includes('carro')) return 'Automóvel';
  if (low.includes('moto')) return 'Motocicleta';
  if (low.includes('pesad') || low.includes('caminh')) return 'Pesados';
  if (low.includes('agro') || low.includes('máq') || low.includes('maq')) return 'Agro / Máquinas';
  if (low.includes('serv')) return 'Serviços';
  if (low.includes('contemp')) return 'Contemplada';
  return bruto.charAt(0).toUpperCase() + bruto.slice(1);
}

function DeltaBadge({ delta, sufixo = 'vs anterior', inverter = false }: { delta: number | null; sufixo?: string; inverter?: boolean }) {
  if (delta === null) {
    return (
      <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'text.secondary' }}>
        <RemoveIcon sx={{ fontSize: 13 }} />
        <Typography variant="caption" sx={{ fontWeight: 500, color: 'text.secondary' }}>Sem base anterior</Typography>
      </Stack>
    );
  }
  const positivo = inverter ? delta <= 0 : delta >= 0;
  const neutro = Math.abs(delta) < 0.1;
  const cor = neutro ? '#444746' : positivo ? '#146C2E' : '#B3261E';
  const bg = neutro ? M3.surfaceContainerHigh : positivo ? '#E6F4EA' : '#FCE8E6';

  return (
    <Stack direction="row" spacing={0.75} alignItems="center">
      <Chip
        size="small"
        icon={
          neutro ? <RemoveIcon sx={{ fontSize: 13, color: `${cor} !important` }} />
            : delta > 0 ? <TrendingUpIcon sx={{ fontSize: 13, color: `${cor} !important` }} />
              : <TrendingDownIcon sx={{ fontSize: 13, color: `${cor} !important` }} />
        }
        label={`${delta > 0 ? '+' : ''}${delta.toFixed(1).replace('.', ',')}%`}
        sx={{
          height: 20,
          fontSize: 11,
          fontWeight: 700,
          bgcolor: bg,
          color: cor,
          borderRadius: 1,
          '& .MuiChip-label': { px: 0.75 },
          ...TABULAR_SX,
        }}
      />
      <Typography variant="caption" color="text.secondary" noWrap>{sufixo}</Typography>
    </Stack>
  );
}

export default function AdminDashboard({
  leads, funis, etapas, usuarios, logsDistribuicao, loading, podeVerTodos,
  onRecarregar, onIrParaFunil, onAbrirLead,
}: Props) {
  const [periodo, setPeriodo] = useState<PeriodoKey>('30d');
  const [funilFiltro, setFunilFiltro] = useState<string>('todos');
  const [respFiltro, setRespFiltro] = useState<string>('todos');
  const [metricaGrafico, setMetricaGrafico] = useState<MetricaGrafico>('volume');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverEtapaId, setHoverEtapaId] = useState<string | null>(null);

  const mapaEtapa = useMemo(() => {
    const m = new Map<string, FunilEtapa>();
    etapas.forEach((e) => m.set(e.id, e));
    return m;
  }, [etapas]);

  const tipoLead = (l: LeadRow): 'ativo' | 'ganho' | 'perdido' => {
    if (!l.etapa_id) return 'ativo';
    return mapaEtapa.get(l.etapa_id)?.tipo ?? 'ativo';
  };

  const responsaveisDisponiveis = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => { if (l.responsavel?.trim()) set.add(l.responsavel.trim()); });
    usuarios.forEach((u) => { if (u.nome?.trim()) set.add(u.nome.trim()); });
    return Array.from(set).sort();
  }, [leads, usuarios]);

  // Filtra por funil e responsável (antes do recorte temporal)
  const leadsEscopo = useMemo(() => {
    const funilPadrao = funis.find((f) => f.padrao) || funis[0];
    return leads.filter((l) => {
      if (funilFiltro !== 'todos') {
        const ehPadrao = funilPadrao?.id === funilFiltro;
        const pertence = l.funil_id === funilFiltro || (ehPadrao && !l.funil_id);
        if (!pertence) return false;
      }
      if (respFiltro !== 'todos') {
        if ((l.responsavel || '').trim() !== respFiltro) return false;
      }
      return true;
    });
  }, [leads, funis, funilFiltro, respFiltro]);

  const { inicio, fim, prevInicio, prevFim } = useMemo(() => intervaloPeriodo(periodo), [periodo]);

  const { leadsPeriodo, leadsAnterior } = useMemo(() => {
    if (!inicio) {
      return { leadsPeriodo: leadsEscopo, leadsAnterior: [] as LeadRow[] };
    }
    const iniMs = inicio.getTime();
    const fimMs = fim.getTime();
    const prevIniMs = prevInicio?.getTime() ?? 0;
    const prevFimMs = prevFim?.getTime() ?? 0;

    const atual: LeadRow[] = [];
    const anterior: LeadRow[] = [];
    for (const l of leadsEscopo) {
      const t = new Date(l.created_at).getTime();
      if (t >= iniMs && t <= fimMs) atual.push(l);
      else if (prevInicio && prevFim && t >= prevIniMs && t <= prevFimMs) anterior.push(l);
    }
    return { leadsPeriodo: atual, leadsAnterior: anterior };
  }, [leadsEscopo, inicio, fim, prevInicio, prevFim]);

  // Cálculo de KPIs principais
  const kpis = useMemo(() => {
    const sumarizar = (lista: LeadRow[]) => {
      let volGanho = 0;
      let qtdGanho = 0;
      let volAtivo = 0;
      let qtdAtivo = 0;
      let parcelasAtivas = 0;
      let volPerdido = 0;
      let qtdPerdido = 0;
      let somaMinContato = 0;
      let qtdComContato = 0;

      for (const l of lista) {
        const v = valorCartaLead(l);
        const tipo = tipoLead(l);
        if (tipo === 'ganho') {
          volGanho += v;
          qtdGanho += 1;
        } else if (tipo === 'perdido') {
          volPerdido += v;
          qtdPerdido += 1;
        } else {
          volAtivo += v;
          qtdAtivo += 1;
          parcelasAtivas += parcelaLead(l);
        }
        if (l.primeiro_contato_em) {
          const diff = (new Date(l.primeiro_contato_em).getTime() - new Date(l.created_at).getTime()) / 60000;
          if (diff >= 0 && diff < 60 * 24 * 30) {
            somaMinContato += diff;
            qtdComContato += 1;
          }
        }
      }

      const total = lista.length;
      const taxaConvTotal = total > 0 ? (qtdGanho / total) * 100 : 0;
      const encerrados = qtdGanho + qtdPerdido;
      const taxaWinRate = encerrados > 0 ? (qtdGanho / encerrados) * 100 : 0;
      const ticketMedioGanho = qtdGanho > 0 ? volGanho / qtdGanho : 0;
      const tempoMedioContato = qtdComContato > 0 ? somaMinContato / qtdComContato : null;

      return {
        total,
        volGanho,
        qtdGanho,
        volAtivo,
        qtdAtivo,
        parcelasAtivas,
        volPerdido,
        qtdPerdido,
        taxaConvTotal,
        taxaWinRate,
        ticketMedioGanho,
        tempoMedioContato,
      };
    };

    const atual = sumarizar(leadsPeriodo);
    const ant = inicio ? sumarizar(leadsAnterior) : null;

    return {
      ...atual,
      deltaVolGanho: ant ? calcDelta(atual.volGanho, ant.volGanho) : null,
      deltaVolAtivo: ant ? calcDelta(atual.volAtivo, ant.volAtivo) : null,
      deltaTaxaConv: ant ? calcDelta(atual.taxaConvTotal, ant.taxaConvTotal) : null,
      deltaTotalLeads: ant ? calcDelta(atual.total, ant.total) : null,
    };
  }, [leadsPeriodo, leadsAnterior, inicio, mapaEtapa]);

  // Série temporal para o gráfico
  const serieTemporal = useMemo(() => {
    type Bucket = { key: string; label: string; leads: number; ganhos: number; volTotal: number; volGanho: number };
    const buckets: Bucket[] = [];
    const map = new Map<string, Bucket>();

    const agora = new Date();
    const modoDia = periodo === '7d' || periodo === '30d' || periodo === 'mes' || periodo === 'hoje';
    const modoSemana = periodo === '90d';

    if (modoDia) {
      const qtdDias = periodo === 'hoje' ? 1 : periodo === '7d' ? 7 : periodo === '30d' ? 30 : agora.getDate();
      for (let i = qtdDias - 1; i >= 0; i--) {
        const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        const b: Bucket = { key, label, leads: 0, ganhos: 0, volTotal: 0, volGanho: 0 };
        buckets.push(b);
        map.set(key, b);
      }
      for (const l of leadsPeriodo) {
        const d = new Date(l.created_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const b = map.get(key);
        if (!b) continue;
        const v = valorCartaLead(l);
        b.leads += 1;
        b.volTotal += v;
        if (tipoLead(l) === 'ganho') {
          b.ganhos += 1;
          b.volGanho += v;
        }
      }
    } else if (modoSemana) {
      // 13 semanas
      const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
      for (let w = 12; w >= 0; w--) {
        const d = new Date(hoje.getTime() - w * 7 * 24 * 60 * 60 * 1000);
        const key = `w${w}`;
        const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        buckets.push({ key, label, leads: 0, ganhos: 0, volTotal: 0, volGanho: 0 });
      }
      for (const l of leadsPeriodo) {
        const diffDias = Math.floor((hoje.getTime() - new Date(l.created_at).getTime()) / (24 * 60 * 60 * 1000));
        const wIdx = Math.min(12, Math.max(0, Math.floor(diffDias / 7)));
        const b = buckets[12 - wIdx];
        if (!b) continue;
        const v = valorCartaLead(l);
        b.leads += 1;
        b.volTotal += v;
        if (tipoLead(l) === 'ganho') {
          b.ganhos += 1;
          b.volGanho += v;
        }
      }
    } else {
      // Todo o período -> agrupa por mês (últimos 12 meses ou meses presentes)
      const mesesMap = new Map<string, Bucket>();
      for (const l of leadsPeriodo) {
        const d = new Date(l.created_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        let b = mesesMap.get(key);
        if (!b) {
          const label = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '');
          b = { key, label, leads: 0, ganhos: 0, volTotal: 0, volGanho: 0 };
          mesesMap.set(key, b);
        }
        const v = valorCartaLead(l);
        b.leads += 1;
        b.volTotal += v;
        if (tipoLead(l) === 'ganho') {
          b.ganhos += 1;
          b.volGanho += v;
        }
      }
      Array.from(mesesMap.values())
        .sort((a, b) => a.key.localeCompare(b.key))
        .slice(-12)
        .forEach((b) => buckets.push(b));
    }

    return buckets;
  }, [leadsPeriodo, periodo, mapaEtapa]);

  // Funil de conversão por etapa (trapézios afunilados + etapas de perda separadas)
  const funilEtapasResumo = useMemo(() => {
    const funilAlvo = funilFiltro !== 'todos'
      ? funis.find((f) => f.id === funilFiltro)
      : (funis.find((f) => f.padrao) || funis[0]);

    const etapasAlvo = funilAlvo
      ? etapas.filter((e) => e.funil_id === funilAlvo.id).sort((a, b) => a.ordem - b.ordem)
      : etapas.slice().sort((a, b) => a.ordem - b.ordem);

    const primeiraAtiva = etapasAlvo.find((e) => e.tipo === 'ativo') || etapasAlvo[0];

    const contagem = new Map<string, { qtd: number; valor: number }>();
    etapasAlvo.forEach((e) => contagem.set(e.id, { qtd: 0, valor: 0 }));

    for (const l of leadsPeriodo) {
      const targetId = l.etapa_id && contagem.has(l.etapa_id) ? l.etapa_id : primeiraAtiva?.id;
      if (!targetId) continue;
      const item = contagem.get(targetId)!;
      item.qtd += 1;
      item.valor += valorCartaLead(l);
    }

    const total = Math.max(1, leadsPeriodo.length);
    const etapasFluxo = etapasAlvo.filter((e) => e.tipo !== 'perdido');
    const etapasPerda = etapasAlvo.filter((e) => e.tipo === 'perdido');

    // Cálculo acumulado progressivo (quantos leads alcançaram pelo menos aquela etapa no funil)
    const qtdPorFluxo = etapasFluxo.map((e) => contagem.get(e.id)?.qtd ?? 0);
    const acumulado = etapasFluxo.map((_, idx) =>
      qtdPorFluxo.slice(idx).reduce((acc, n) => acc + n, 0),
    );
    const topoBase = Math.max(1, acumulado[0] || leadsPeriodo.length);

    const itensFluxo = etapasFluxo.map((e, idx) => {
      const c = contagem.get(e.id) || { qtd: 0, valor: 0 };
      const alcancados = acumulado[idx] ?? 0;
      const anteriorAlc = idx > 0 ? (acumulado[idx - 1] ?? 0) : topoBase;
      const taxaPassagem = idx === 0
        ? 100
        : anteriorAlc > 0 ? (alcancados / anteriorAlc) * 100 : 0;

      // Largura visual do trapézio combina proporção real com afunilamento estrutural suave
      const pesoEstrutural = 1 - (idx / Math.max(1, etapasFluxo.length)) * 0.45;
      const pesoReal = topoBase > 0 ? alcancados / topoBase : 0;
      const larguraPct = leadsPeriodo.length > 0
        ? Math.max(26, Math.min(100, (pesoReal * 0.65 + pesoEstrutural * 0.35) * 100))
        : Math.max(32, pesoEstrutural * 100);

      return {
        etapa: e,
        qtd: c.qtd,
        valor: c.valor,
        alcancados,
        pctTotal: (c.qtd / total) * 100,
        taxaPassagem,
        larguraPct,
      };
    });

    const itensPerda = etapasPerda.map((e) => {
      const c = contagem.get(e.id) || { qtd: 0, valor: 0 };
      return {
        etapa: e,
        qtd: c.qtd,
        valor: c.valor,
        pctTotal: (c.qtd / total) * 100,
      };
    });

    return {
      nomeFunil: funilAlvo?.nome || 'Funil Principal',
      itensFluxo,
      itensPerda,
    };
  }, [funis, etapas, funilFiltro, leadsPeriodo]);

  // Mix por segmento
  const segmentosResumo = useMemo(() => {
    const map = new Map<string, { nome: string; qtd: number; valor: number; ganhos: number; volGanho: number }>();
    for (const l of leadsPeriodo) {
      const seg = normalizarSegmento(l);
      const cur = map.get(seg) || { nome: seg, qtd: 0, valor: 0, ganhos: 0, volGanho: 0 };
      const v = valorCartaLead(l);
      cur.qtd += 1;
      cur.valor += v;
      if (tipoLead(l) === 'ganho') {
        cur.ganhos += 1;
        cur.volGanho += v;
      }
      map.set(seg, cur);
    }
    const lista = Array.from(map.values()).sort((a, b) => b.valor - a.valor || b.qtd - a.qtd);
    const totalValor = lista.reduce((acc, i) => acc + i.valor, 0);
    const totalQtd = lista.reduce((acc, i) => acc + i.qtd, 0);
    return {
      totalValor,
      totalQtd,
      itens: lista.map((item, idx) => ({
        ...item,
        cor: CORES_SEGMENTOS[idx % CORES_SEGMENTOS.length],
        pct: totalValor > 0 ? (item.valor / totalValor) * 100 : totalQtd > 0 ? (item.qtd / totalQtd) * 100 : 0,
      })),
    };
  }, [leadsPeriodo, mapaEtapa]);

  // Performance por origem (canal de aquisição)
  const origensResumo = useMemo(() => {
    const map = new Map<string, { origem: string; qtd: number; ganhos: number; volTotal: number; volGanho: number }>();
    for (const l of leadsPeriodo) {
      const origem = (l.origem || 'Simulador').trim();
      const cur = map.get(origem) || { origem, qtd: 0, ganhos: 0, volTotal: 0, volGanho: 0 };
      const v = valorCartaLead(l);
      cur.qtd += 1;
      cur.volTotal += v;
      if (tipoLead(l) === 'ganho') {
        cur.ganhos += 1;
        cur.volGanho += v;
      }
      map.set(origem, cur);
    }
    return Array.from(map.values())
      .map((o) => ({
        ...o,
        conv: o.qtd > 0 ? (o.ganhos / o.qtd) * 100 : 0,
        ticket: o.ganhos > 0 ? o.volGanho / o.ganhos : o.qtd > 0 ? o.volTotal / o.qtd : 0,
      }))
      .sort((a, b) => b.volGanho - a.volGanho || b.qtd - a.qtd);
  }, [leadsPeriodo, mapaEtapa]);

  // Motivos de perda
  const perdasResumo = useMemo(() => {
    const map = new Map<string, { motivo: string; qtd: number; valor: number }>();
    let totalPerdidos = 0;
    for (const l of leadsPeriodo) {
      if (tipoLead(l) !== 'perdido') continue;
      totalPerdidos += 1;
      const motivo = (l.motivo_perda || 'Motivo não informado').trim();
      const cur = map.get(motivo) || { motivo, qtd: 0, valor: 0 };
      cur.qtd += 1;
      cur.valor += valorCartaLead(l);
      map.set(motivo, cur);
    }
    return {
      totalPerdidos,
      itens: Array.from(map.values()).sort((a, b) => b.qtd - a.qtd).slice(0, 6),
    };
  }, [leadsPeriodo, mapaEtapa]);

  // Saúde operacional (sobre leads ativos no escopo atual — independe de data de criação)
  const saudeOperacional = useMemo(() => {
    const atrasados: LeadRow[] = [];
    const hoje: LeadRow[] = [];
    const semResp: LeadRow[] = [];
    const semContato: LeadRow[] = [];

    for (const l of leadsEscopo) {
      if (tipoLead(l) !== 'ativo') continue;
      const fu = statusFollowUp(l.proximo_contato);
      if (fu.status === 'atrasado') atrasados.push(l);
      if (fu.status === 'hoje') hoje.push(l);
      if (!l.responsavel?.trim() && !l.responsavel_id) semResp.push(l);
      if (!l.primeiro_contato_em) semContato.push(l);
    }

    const redistribuicoesSla = logsDistribuicao.filter((lg) => {
      if (lg.tipo !== 'sla_redistribuicao') return false;
      if (!inicio) return true;
      return new Date(lg.created_at).getTime() >= inicio.getTime();
    }).length;

    return { atrasados, hoje, semResp, semContato, redistribuicoesSla };
  }, [leadsEscopo, logsDistribuicao, inicio, mapaEtapa]);

  // Ranking de consultores
  const rankingEquipe = useMemo(() => {
    type Row = {
      nome: string;
      perfil?: UserProfile;
      leads: number;
      ativos: number;
      ganhos: number;
      volGanho: number;
      volAtivo: number;
      somaMinContato: number;
      qtdContato: number;
    };
    const map = new Map<string, Row>();
    const perfilPorNome = new Map<string, UserProfile>();
    const perfilPorId = new Map<string, UserProfile>();
    usuarios.forEach((u) => {
      perfilPorNome.set(u.nome.trim().toLowerCase(), u);
      perfilPorId.set(u.id, u);
    });

    for (const l of leadsPeriodo) {
      const perfil = (l.responsavel_id && perfilPorId.get(l.responsavel_id))
        || (l.responsavel && perfilPorNome.get(l.responsavel.trim().toLowerCase()))
        || undefined;
      const nome = perfil?.nome || l.responsavel?.trim() || 'Sem responsável';
      const cur = map.get(nome) || {
        nome,
        perfil,
        leads: 0,
        ativos: 0,
        ganhos: 0,
        volGanho: 0,
        volAtivo: 0,
        somaMinContato: 0,
        qtdContato: 0,
      };
      const v = valorCartaLead(l);
      const tipo = tipoLead(l);
      cur.leads += 1;
      if (tipo === 'ganho') {
        cur.ganhos += 1;
        cur.volGanho += v;
      } else if (tipo === 'ativo') {
        cur.ativos += 1;
        cur.volAtivo += v;
      }
      if (l.primeiro_contato_em) {
        const diff = (new Date(l.primeiro_contato_em).getTime() - new Date(l.created_at).getTime()) / 60000;
        if (diff >= 0 && diff < 60 * 24 * 30) {
          cur.somaMinContato += diff;
          cur.qtdContato += 1;
        }
      }
      map.set(nome, cur);
    }

    const lista = Array.from(map.values())
      .map((r) => ({
        ...r,
        conv: r.leads > 0 ? (r.ganhos / r.leads) * 100 : 0,
        tempoMedio: r.qtdContato > 0 ? r.somaMinContato / r.qtdContato : null,
      }))
      .sort((a, b) => b.volGanho - a.volGanho || b.ganhos - a.ganhos || b.leads - a.leads);

    const maxVol = Math.max(1, ...lista.map((r) => r.volGanho));
    return { lista, maxVol };
  }, [leadsPeriodo, usuarios, mapaEtapa]);

  // Geometria do gráfico SVG
  const chartW = 760;
  const chartH = 220;
  const padL = 54;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const maxSerie = useMemo(() => {
    const vals = serieTemporal.map((b) => (metricaGrafico === 'volume' ? b.volTotal : b.leads));
    const m = Math.max(1, ...vals);
    return m;
  }, [serieTemporal, metricaGrafico]);

  const bucketHover = hoverIdx !== null ? serieTemporal[hoverIdx] : null;

  // Geometria do Donut SVG (Segmentos)
  const donutSize = 164;
  const donutStroke = 22;
  const donutRadius = (donutSize - donutStroke) / 2;
  const donutCirc = 2 * Math.PI * donutRadius;

  let accOffset = 0;
  const donutArcs = segmentosResumo.itens.map((seg) => {
    const frac = Math.max(0, seg.pct / 100);
    const len = frac * donutCirc;
    const arc = { ...seg, dasharray: `${len} ${donutCirc - len}`, dashoffset: -accOffset };
    accOffset += len;
    return arc;
  });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, width: '100%' }}>
      {/* Barra de Filtros Globais */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          borderRadius: 2,
          border: `1px solid ${M3.outlineVariant}`,
          bgcolor: '#fff',
        }}
      >
        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={1.5}
          useFlexGap
          alignItems={{ xs: 'stretch', lg: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} useFlexGap alignItems={{ sm: 'center' }} flexWrap="wrap">
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'text.secondary', mr: 0.5 }}>
              <FilterListIcon sx={{ fontSize: 18 }} />
              <Typography variant="caption" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Filtros
              </Typography>
            </Stack>

            <ToggleButtonGroup
              size="small"
              exclusive
              value={periodo}
              onChange={(_, v) => v && setPeriodo(v)}
              sx={{
                bgcolor: M3.surfaceContainer,
                p: 0.35,
                borderRadius: 1.5,
                '& .MuiToggleButton-root': {
                  border: 0,
                  borderRadius: '6px !important',
                  px: 1.25,
                  py: 0.45,
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#444746',
                  '&.Mui-selected': {
                    bgcolor: '#fff',
                    color: M3.googleBlue,
                    boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                  },
                },
              }}
            >
              <ToggleButton value="hoje">Hoje</ToggleButton>
              <ToggleButton value="7d">7d</ToggleButton>
              <ToggleButton value="30d">30d</ToggleButton>
              <ToggleButton value="mes">Mês</ToggleButton>
              <ToggleButton value="90d">90d</ToggleButton>
              <ToggleButton value="tudo">Tudo</ToggleButton>
            </ToggleButtonGroup>

            <TextField
              select
              size="small"
              label="Funil"
              value={funilFiltro}
              onChange={(e) => setFunilFiltro(e.target.value)}
              sx={{ minWidth: 165 }}
            >
              <MenuItem value="todos">Todos os funis</MenuItem>
              {funis.map((f) => (
                <MenuItem key={f.id} value={f.id}>{f.nome}</MenuItem>
              ))}
            </TextField>

            {podeVerTodos && (
              <TextField
                select
                size="small"
                label="Consultor"
                value={respFiltro}
                onChange={(e) => setRespFiltro(e.target.value)}
                sx={{ minWidth: 175 }}
              >
                <MenuItem value="todos">Toda a equipe</MenuItem>
                {responsaveisDisponiveis.map((r) => (
                  <MenuItem key={r} value={r}>{r}</MenuItem>
                ))}
              </TextField>
            )}
          </Stack>

          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button size="small" variant="outlined" startIcon={<ViewKanbanIcon />} onClick={onIrParaFunil}>
              Abrir Funil
            </Button>
            <Button size="small" variant="outlined" startIcon={<RefreshIcon />} onClick={onRecarregar} disabled={loading}>
              {loading ? 'Atualizando...' : 'Atualizar'}
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* Faixa 1: KPIs Executivos */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
          gap: 2,
          alignItems: 'stretch',
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            height: '100%',
            minWidth: 0,
            borderRadius: 2,
            border: `1px solid ${M3.outlineVariant}`,
            bgcolor: '#fff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5} mb={1.5}>
            <Box minWidth={0}>
              <Typography variant="overline" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
                Volume Fechado (Vendas)
              </Typography>
              <Typography variant="h4" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 800, color: '#146C2E', mt: 0.75, ...TABULAR_SX }} noWrap>
                {brlCompacto(kpis.volGanho)}
              </Typography>
            </Box>
            <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: 2, bgcolor: '#E6F4EA', color: '#146C2E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MonetizationOnIcon fontSize="small" />
            </Box>
          </Stack>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, ...TABULAR_SX }}>
              <strong>{kpis.qtdGanho}</strong> {kpis.qtdGanho === 1 ? 'venda' : 'vendas'} · Ticket médio {brlCompacto(kpis.ticketMedioGanho)}
            </Typography>
            <DeltaBadge delta={kpis.deltaVolGanho} />
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            height: '100%',
            minWidth: 0,
            borderRadius: 2,
            border: `1px solid ${M3.outlineVariant}`,
            bgcolor: '#fff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5} mb={1.5}>
            <Box minWidth={0}>
              <Typography variant="overline" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
                Pipeline Ativo
              </Typography>
              <Typography variant="h4" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 800, color: M3.googleBlue, mt: 0.75, ...TABULAR_SX }} noWrap>
                {brlCompacto(kpis.volAtivo)}
              </Typography>
            </Box>
            <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: 2, bgcolor: M3.primaryContainer, color: M3.googleBlue, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AccountBalanceWalletIcon fontSize="small" />
            </Box>
          </Stack>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, ...TABULAR_SX }}>
              <strong>{kpis.qtdAtivo}</strong> em aberto · Parcelas {brlCompacto(kpis.parcelasAtivas)}/mês
            </Typography>
            <DeltaBadge delta={kpis.deltaVolAtivo} />
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            height: '100%',
            minWidth: 0,
            borderRadius: 2,
            border: `1px solid ${M3.outlineVariant}`,
            bgcolor: '#fff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5} mb={1.5}>
            <Box minWidth={0}>
              <Typography variant="overline" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
                Taxa de Conversão
              </Typography>
              <Typography variant="h4" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 800, color: '#1F1F1F', mt: 0.75, ...TABULAR_SX }} noWrap>
                {kpis.taxaConvTotal.toFixed(1).replace('.', ',')}%
              </Typography>
            </Box>
            <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: 2, bgcolor: '#FEF3C7', color: '#B06000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PercentIcon fontSize="small" />
            </Box>
          </Stack>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, ...TABULAR_SX }}>
              Win rate (encerrados): <strong>{kpis.taxaWinRate.toFixed(1).replace('.', ',')}%</strong> · {kpis.qtdPerdido} perdidos
            </Typography>
            <DeltaBadge delta={kpis.deltaTaxaConv} />
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            height: '100%',
            minWidth: 0,
            borderRadius: 2,
            border: `1px solid ${M3.outlineVariant}`,
            bgcolor: '#fff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5} mb={1.5}>
            <Box minWidth={0}>
              <Typography variant="overline" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
                Leads Captados
              </Typography>
              <Typography variant="h4" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 800, color: '#1F1F1F', mt: 0.75, ...TABULAR_SX }} noWrap>
                {kpis.total.toLocaleString('pt-BR')}
              </Typography>
            </Box>
            <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: 2, bgcolor: '#F3E8FF', color: '#7C3AED', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <SpeedIcon fontSize="small" />
            </Box>
          </Stack>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, ...TABULAR_SX }}>
              1º contato médio: <strong>{formatarDuracaoMin(kpis.tempoMedioContato)}</strong>
            </Typography>
            <DeltaBadge delta={kpis.deltaTotalLeads} />
          </Box>
        </Paper>
      </Box>

      {/* Faixa 2: Evolução Temporal */}
      <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} mb={2.5}>
          <Box>
            <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, color: '#1F1F1F' }}>
              Evolução de Captação e Vendas
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {bucketHover
                ? `${bucketHover.label}: ${bucketHover.leads} lead(s) (${brl(bucketHover.volTotal)}) · ${bucketHover.ganhos} venda(s) (${brl(bucketHover.volGanho)})`
                : 'Passe o mouse sobre as barras para inspecionar cada período.'}
            </Typography>
          </Box>
          <Stack direction="row" spacing={2} useFlexGap alignItems="center" flexWrap="wrap">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Stack direction="row" spacing={0.6} alignItems="center">
                <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: '#93C5FD' }} />
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Captado</Typography>
              </Stack>
              <Stack direction="row" spacing={0.6} alignItems="center">
                <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: '#146C2E' }} />
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Vendido</Typography>
              </Stack>
            </Stack>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={metricaGrafico}
              onChange={(_, v) => v && setMetricaGrafico(v)}
              sx={{
                bgcolor: M3.surfaceContainer,
                p: 0.25,
                borderRadius: 1.25,
                '& .MuiToggleButton-root': {
                  border: 0,
                  borderRadius: '6px !important',
                  px: 1.25,
                  py: 0.35,
                  fontSize: 11.5,
                  fontWeight: 600,
                  '&.Mui-selected': { bgcolor: '#fff', color: M3.googleBlue, boxShadow: '0 1px 2px rgba(0,0,0,0.08)' },
                },
              }}
            >
              <ToggleButton value="volume">Volume (R$)</ToggleButton>
              <ToggleButton value="quantidade">Qtd. Leads</ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </Stack>

        {serieTemporal.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
            <Typography variant="body2">Nenhum dado registrado no período selecionado.</Typography>
          </Box>
        ) : (
          <Box sx={{ width: '100%', overflowX: 'auto' }}>
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              style={{ width: '100%', minWidth: 520, height: 'auto', display: 'block' }}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {/* Gridlines horizontais */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = padT + plotH * (1 - frac);
                const val = maxSerie * frac;
                const txt = metricaGrafico === 'volume' ? brlCompacto(val) : Math.round(val).toString();
                return (
                  <g key={frac}>
                    <line x1={padL} x2={chartW - padR} y1={y} y2={y} stroke={M3.outlineVariant} strokeDasharray={frac === 0 ? undefined : '3 3'} />
                    <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {txt}
                    </text>
                  </g>
                );
              })}

              {/* Barras */}
              {serieTemporal.map((b, idx) => {
                const step = plotW / serieTemporal.length;
                const barW = Math.min(28, Math.max(6, step * 0.56));
                const x = padL + idx * step + (step - barW) / 2;

                const valTotal = metricaGrafico === 'volume' ? b.volTotal : b.leads;
                const valGanho = metricaGrafico === 'volume' ? b.volGanho : b.ganhos;
                const hTotal = (valTotal / maxSerie) * plotH;
                const hGanho = (valGanho / maxSerie) * plotH;
                const isHover = hoverIdx === idx;
                const mostrarLabel = serieTemporal.length <= 14 || idx % Math.ceil(serieTemporal.length / 10) === 0 || idx === serieTemporal.length - 1;

                return (
                  <g key={b.key} onMouseEnter={() => setHoverIdx(idx)} style={{ cursor: 'pointer' }}>
                    {isHover && (
                      <rect
                        x={padL + idx * step}
                        y={padT}
                        width={step}
                        height={plotH}
                        fill="rgba(11, 87, 208, 0.05)"
                        rx={4}
                      />
                    )}
                    {/* Barra total captado */}
                    <rect
                      x={x}
                      y={padT + plotH - hTotal}
                      width={barW}
                      height={Math.max(valTotal > 0 ? 3 : 0, hTotal)}
                      rx={3}
                      fill={isHover ? M3.googleBlue : '#93C5FD'}
                    />
                    {/* Barra vendas fechadas sobreposta */}
                    {valGanho > 0 && (
                      <rect
                        x={x}
                        y={padT + plotH - hGanho}
                        width={barW}
                        height={Math.max(3, hGanho)}
                        rx={3}
                        fill="#146C2E"
                      />
                    )}
                    {mostrarLabel && (
                      <text
                        x={padL + idx * step + step / 2}
                        y={chartH - 8}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={isHover ? 700 : 500}
                        fill={isHover ? '#1F1F1F' : '#64748B'}
                      >
                        {b.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </Box>
        )}
      </Paper>

      {/* Faixa 3: Funil de Vendas (Representação em Etapas) + Mix por Segmento */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
          gap: 2.5,
          alignItems: 'stretch',
        }}
      >
        <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, height: '100%', minWidth: 0, borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff', display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} mb={2.5}>
              <Box minWidth={0}>
                <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
                  Funil de Vendas por Etapas
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {funilEtapasResumo.nomeFunil} · Avanço de leads, volume em cartas e passagem entre etapas
                </Typography>
              </Box>
              <Chip size="small" label={`${leadsPeriodo.length} leads`} sx={{ fontWeight: 700, bgcolor: M3.surfaceContainerHigh, flexShrink: 0, ...TABULAR_SX }} />
            </Stack>

            {funilEtapasResumo.itensFluxo.length === 0 ? (
              <Typography variant="body2" color="text.secondary" py={4} textAlign="center">
                Nenhuma etapa configurada no funil.
              </Typography>
            ) : (
              <Stack spacing={1.25} sx={{ flex: 1 }}>
                {/* Cabeçalho discreto das colunas */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'minmax(135px, 165px) minmax(140px, 1fr) 124px' },
                    gap: 1.5,
                    px: 1,
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="overline" color="text.secondary" sx={{ fontSize: 10, lineHeight: 1.2 }}>Etapa</Typography>
                  <Typography variant="overline" color="text.secondary" sx={{ fontSize: 10, lineHeight: 1.2, textAlign: 'center', display: { xs: 'none', sm: 'block' } }}>
                    Funil de Conversão
                  </Typography>
                  <Typography variant="overline" color="text.secondary" sx={{ fontSize: 10, lineHeight: 1.2, textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
                    Volume · Passagem
                  </Typography>
                </Box>

                {/* Etapas afuniladas */}
                <Stack spacing={0.5}>
                  {funilEtapasResumo.itensFluxo.map((item, idx) => {
                    const prox = funilEtapasResumo.itensFluxo[idx + 1];
                    const topW = item.larguraPct;
                    const botW = prox ? prox.larguraPct : Math.max(20, topW * 0.82);
                    const topL = (100 - topW) / 2;
                    const topR = 100 - topL;
                    const botL = (100 - botW) / 2;
                    const botR = 100 - botL;
                    const cor = item.etapa.cor || M3.googleBlue;
                    const isHover = hoverEtapaId === item.etapa.id;

                    return (
                      <Tooltip
                        key={item.etapa.id}
                        arrow
                        placement="top"
                        title={
                          <Box sx={{ p: 0.25 }}>
                            <Typography variant="caption" fontWeight={700} display="block">
                              {idx + 1}. {item.etapa.nome}
                            </Typography>
                            <Typography variant="caption" display="block">
                              Nesta etapa: <strong>{item.qtd}</strong> lead(s) ({item.pctTotal.toFixed(1).replace('.', ',')}%)
                            </Typography>
                            <Typography variant="caption" display="block">
                              Volume em cartas: <strong>{brl(item.valor)}</strong>
                            </Typography>
                            {idx > 0 && (
                              <Typography variant="caption" display="block">
                                Passagem da etapa anterior: <strong>{item.taxaPassagem.toFixed(1).replace('.', ',')}%</strong>
                              </Typography>
                            )}
                          </Box>
                        }
                      >
                        <Box
                          onMouseEnter={() => setHoverEtapaId(item.etapa.id)}
                          onMouseLeave={() => setHoverEtapaId(null)}
                          sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'minmax(135px, 165px) minmax(140px, 1fr) 124px' },
                            alignItems: 'center',
                            gap: { xs: 0.75, sm: 1.5 },
                            px: 1,
                            py: 0.4,
                            minHeight: 46,
                            borderRadius: 1.5,
                            bgcolor: isHover ? M3.surface : 'transparent',
                            transition: `background-color 150ms ${M3.motion}`,
                            cursor: 'default',
                          }}
                        >
                          {/* Nome da etapa */}
                          <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                            <Box
                              sx={{
                                width: 20,
                                height: 20,
                                borderRadius: 1,
                                bgcolor: `${cor}18`,
                                color: cor,
                                fontSize: 11,
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                ...TABULAR_SX,
                              }}
                            >
                              {idx + 1}
                            </Box>
                            <Box minWidth={0}>
                              <Typography variant="body2" fontWeight={700} noWrap color="#1F1F1F" sx={{ lineHeight: 1.25 }}>
                                {item.etapa.nome}
                              </Typography>
                              {item.etapa.tipo === 'ganho' && (
                                <Typography variant="caption" sx={{ color: '#146C2E', fontWeight: 700, fontSize: 10.5, lineHeight: 1.1, display: 'block' }}>
                                  Fechamento
                                </Typography>
                              )}
                            </Box>
                          </Stack>

                          {/* Trapézio SVG do funil */}
                          <Box sx={{ position: 'relative', height: 40, width: '100%' }}>
                            <svg
                              viewBox="0 0 100 40"
                              preserveAspectRatio="none"
                              style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}
                            >
                              <polygon
                                points={`${topL},0 ${topR},0 ${botR},40 ${botL},40`}
                                fill={cor}
                                fillOpacity={isHover ? 0.98 : 0.86}
                                style={{ transition: `fill-opacity 150ms ${M3.motion}` }}
                              />
                            </svg>
                            <Box
                              sx={{
                                position: 'absolute',
                                inset: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                pointerEvents: 'none',
                                gap: 0.75,
                                ...TABULAR_SX,
                              }}
                            >
                              <Typography variant="body2" fontWeight={800} sx={{ color: '#fff', textShadow: '0 1px 2px rgba(0,0,0,0.28)' }}>
                                {item.qtd}
                              </Typography>
                              <Typography variant="caption" fontWeight={600} sx={{ color: 'rgba(255,255,255,0.9)', textShadow: '0 1px 2px rgba(0,0,0,0.28)' }}>
                                ({item.pctTotal.toFixed(0)}%)
                              </Typography>
                            </Box>
                          </Box>

                          {/* Volume + Taxa de passagem */}
                          <Stack
                            direction={{ xs: 'row', sm: 'column' }}
                            justifyContent="space-between"
                            alignItems={{ xs: 'center', sm: 'flex-end' }}
                            sx={{ flexShrink: 0, ...TABULAR_SX }}
                          >
                            <Typography variant="body2" fontWeight={700} color="#1F1F1F" noWrap>
                              {brlCompacto(item.valor)}
                            </Typography>
                            <Typography variant="caption" color={idx === 0 ? 'text.secondary' : '#146C2E'} fontWeight={600} noWrap>
                              {idx === 0 ? 'Entrada do funil' : `${item.taxaPassagem.toFixed(0)}% passagem`}
                            </Typography>
                          </Stack>
                        </Box>
                      </Tooltip>
                    );
                  })}
                </Stack>

                {/* Faixa de Perdas (fora do afunilamento de conversão) */}
                {funilEtapasResumo.itensPerda.length > 0 && (
                  <>
                    <Divider sx={{ my: 1 }} />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap flexWrap="wrap">
                      {funilEtapasResumo.itensPerda.map((p) => (
                        <Paper
                          key={p.etapa.id}
                          elevation={0}
                          sx={{
                            flex: 1,
                            minWidth: 200,
                            px: 1.5,
                            py: 1,
                            borderRadius: 1.5,
                            bgcolor: '#FCE8E6',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 1.5,
                          }}
                        >
                          <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                            <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: p.etapa.cor || '#B3261E', flexShrink: 0 }} />
                            <Typography variant="caption" fontWeight={700} color="#B3261E" noWrap>
                              {p.etapa.nome}
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={1.25} alignItems="baseline" sx={{ flexShrink: 0, ...TABULAR_SX }}>
                            <Typography variant="caption" fontWeight={700} color="#B3261E" noWrap>
                              {p.qtd} ({p.pctTotal.toFixed(0)}%)
                            </Typography>
                            <Typography variant="caption" color="#7F1D1D" fontWeight={600} noWrap>
                              {brlCompacto(p.valor)}
                            </Typography>
                          </Stack>
                        </Paper>
                      ))}
                    </Stack>
                  </>
                )}
              </Stack>
            )}
        </Paper>

        <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, height: '100%', minWidth: 0, borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff', display: 'flex', flexDirection: 'column' }}>
          <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
            Mix de Crédito por Segmento
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" mb={2.5}>
            Participação no volume total simulado/negociado
          </Typography>

          {segmentosResumo.itens.length === 0 ? (
            <Typography variant="body2" color="text.secondary" py={6} textAlign="center">
              Sem dados de segmento no período.
            </Typography>
          ) : (
            <Stack
              direction={{ xs: 'column', sm: 'row', lg: 'column', xl: 'row' }}
              spacing={2.5}
              alignItems="center"
              justifyContent="center"
              sx={{ flex: 1 }}
            >
              {/* Donut SVG */}
              <Box sx={{ position: 'relative', width: donutSize, height: donutSize, flexShrink: 0 }}>
                <svg width={donutSize} height={donutSize} viewBox={`0 0 ${donutSize} ${donutSize}`}>
                  <circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={donutRadius}
                    fill="none"
                    stroke={M3.surfaceContainerHigh}
                    strokeWidth={donutStroke}
                  />
                  {donutArcs.map((arc) => (
                    <circle
                      key={arc.nome}
                      cx={donutSize / 2}
                      cy={donutSize / 2}
                      r={donutRadius}
                      fill="none"
                      stroke={arc.cor}
                      strokeWidth={donutStroke}
                      strokeDasharray={arc.dasharray}
                      strokeDashoffset={arc.dashoffset}
                      transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                    />
                  ))}
                </svg>
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    px: 2,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ fontSize: 10.5 }}>
                    Volume Total
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={800} color="#1F1F1F" sx={TABULAR_SX}>
                    {brlCompacto(segmentosResumo.totalValor)}
                  </Typography>
                </Box>
              </Box>

              {/* Legenda */}
              <Stack spacing={1.25} sx={{ flex: 1, width: '100%', minWidth: 0 }}>
                {segmentosResumo.itens.slice(0, 6).map((seg) => (
                  <Stack key={seg.nome} direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
                    <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                      <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: seg.cor, flexShrink: 0 }} />
                      <Box minWidth={0}>
                        <Typography variant="body2" fontWeight={600} noWrap>{seg.nome}</Typography>
                        <Typography variant="caption" color="text.secondary" noWrap display="block" sx={TABULAR_SX}>
                          {seg.qtd} lead{seg.qtd === 1 ? '' : 's'} · {seg.ganhos} venda{seg.ganhos === 1 ? '' : 's'}
                        </Typography>
                      </Box>
                    </Stack>
                    <Box textAlign="right" sx={{ flexShrink: 0, ...TABULAR_SX }}>
                      <Typography variant="body2" fontWeight={700} noWrap>{brlCompacto(seg.valor)}</Typography>
                      <Typography variant="caption" color="text.secondary" noWrap display="block">{seg.pct.toFixed(1).replace('.', ',')}%</Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          )}
        </Paper>
      </Box>

      {/* Faixa 4: Canais de Aquisição + Perdas & Saúde Operacional */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
          gap: 2.5,
          alignItems: 'stretch',
        }}
      >
        <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, height: '100%', minWidth: 0, borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff' }}>
          <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
            Performance por Canal de Aquisição
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" mb={2}>
            Eficiência de cada origem (TAG) em volume de vendas e conversão
          </Typography>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>Origem</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Leads</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Vendas</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Conversão</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Vol. Vendido</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Ticket Médio</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {origensResumo.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      Nenhum lead no período selecionado.
                    </TableCell>
                  </TableRow>
                ) : (
                  origensResumo.map((row) => {
                    const m = metaOrigem(row.origem);
                    return (
                      <TableRow key={row.origem} hover>
                        <TableCell>
                          <Chip
                            size="small"
                            label={m.label}
                            sx={{ bgcolor: m.bg, color: m.color, border: `1px solid ${m.border}`, fontWeight: 700, height: 22 }}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: 'nowrap', ...TABULAR_SX }}>{row.qtd}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#146C2E', whiteSpace: 'nowrap', ...TABULAR_SX }}>{row.ganhos}</TableCell>
                        <TableCell align="right" sx={{ minWidth: 96, whiteSpace: 'nowrap', ...TABULAR_SX }}>
                          <Stack spacing={0.35} alignItems="flex-end">
                            <Typography variant="caption" fontWeight={700}>
                              {row.conv.toFixed(1).replace('.', ',')}%
                            </Typography>
                            <LinearProgress
                              variant="determinate"
                              value={Math.min(100, row.conv)}
                              sx={{
                                width: 64,
                                height: 5,
                                borderRadius: 99,
                                bgcolor: M3.surfaceContainerHigh,
                                '& .MuiLinearProgress-bar': { bgcolor: '#146C2E', borderRadius: 99 },
                              }}
                            />
                          </Stack>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: 'nowrap', ...TABULAR_SX }}>{brlCompacto(row.volGanho)}</TableCell>
                        <TableCell align="right" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', ...TABULAR_SX }}>{brlCompacto(row.ticket)}</TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        <Stack spacing={2.5} sx={{ height: '100%', minWidth: 0 }}>
          {/* Saúde Operacional */}
          <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff' }}>
            <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
              Atenção Operacional
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={2}>
              Indicadores em tempo real da carteira ativa
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 1.25,
                alignItems: 'stretch',
              }}
            >
              {[
                {
                  label: 'Follow-ups atrasados',
                  valor: saudeOperacional.atrasados.length,
                  cor: saudeOperacional.atrasados.length > 0 ? '#B3261E' : '#146C2E',
                  bg: saudeOperacional.atrasados.length > 0 ? '#FCE8E6' : '#E6F4EA',
                  icon: <WarningAmberIcon sx={{ fontSize: 18 }} />,
                  leadExemplo: saudeOperacional.atrasados[0],
                },
                {
                  label: 'Agendados para hoje',
                  valor: saudeOperacional.hoje.length,
                  cor: M3.googleBlue,
                  bg: M3.primaryContainer,
                  icon: <TodayIcon sx={{ fontSize: 18 }} />,
                  leadExemplo: saudeOperacional.hoje[0],
                },
                {
                  label: 'Sem responsável',
                  valor: saudeOperacional.semResp.length,
                  cor: saudeOperacional.semResp.length > 0 ? '#B06000' : '#444746',
                  bg: saudeOperacional.semResp.length > 0 ? '#FEF3C7' : M3.surfaceContainer,
                  icon: <PersonOffIcon sx={{ fontSize: 18 }} />,
                  leadExemplo: saudeOperacional.semResp[0],
                },
                {
                  label: 'Sem 1º contato',
                  valor: saudeOperacional.semContato.length,
                  cor: saudeOperacional.semContato.length > 0 ? '#B06000' : '#146C2E',
                  bg: saudeOperacional.semContato.length > 0 ? '#FEF3C7' : '#E6F4EA',
                  icon: <PhoneMissedIcon sx={{ fontSize: 18 }} />,
                  leadExemplo: saudeOperacional.semContato[0],
                },
              ].map((alerta) => (
                <Tooltip key={alerta.label} title={alerta.leadExemplo ? `Clique para abrir: ${alerta.leadExemplo.nome}` : 'Nenhum item pendente'}>
                  <Paper
                    elevation={0}
                    onClick={() => alerta.leadExemplo && onAbrirLead(alerta.leadExemplo)}
                    sx={{
                      p: 1.5,
                      height: '100%',
                      minWidth: 0,
                      borderRadius: 1.5,
                      bgcolor: alerta.bg,
                      color: alerta.cor,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      cursor: alerta.leadExemplo ? 'pointer' : 'default',
                      transition: `transform 150ms ${M3.motion}`,
                      '&:hover': alerta.leadExemplo ? { transform: 'translateY(-1px)' } : undefined,
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                      {alerta.icon}
                      <Typography variant="h6" fontWeight={800} sx={TABULAR_SX}>{alerta.valor}</Typography>
                    </Stack>
                    <Typography variant="caption" fontWeight={700} sx={{ color: alerta.cor, lineHeight: 1.25, display: 'block' }}>
                      {alerta.label}
                    </Typography>
                  </Paper>
                </Tooltip>
              ))}
            </Box>

            {saudeOperacional.redistribuicoesSla > 0 && (
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ mt: 1.5, px: 1.5, py: 1, borderRadius: 1.5, bgcolor: M3.surfaceContainer }}
              >
                <SwapHorizIcon sx={{ fontSize: 18, color: '#B06000', flexShrink: 0 }} />
                <Typography variant="caption" color="text.secondary">
                  <strong>{saudeOperacional.redistribuicoesSla}</strong> redistribuição(ões) por SLA expirado no período.
                </Typography>
              </Stack>
            )}
          </Paper>

          {/* Motivos de Perda */}
          <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, flex: 1, borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} mb={1.5}>
              <Box minWidth={0}>
                <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
                  Motivos de Perda
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Volume perdido: {brlCompacto(kpis.volPerdido)}
                </Typography>
              </Box>
              <Chip
                size="small"
                label={`${perdasResumo.totalPerdidos} perdido${perdasResumo.totalPerdidos === 1 ? '' : 's'}`}
                sx={{ bgcolor: '#FCE8E6', color: '#B3261E', fontWeight: 700, flexShrink: 0, ...TABULAR_SX }}
              />
            </Stack>

            {perdasResumo.itens.length === 0 ? (
              <Typography variant="body2" color="text.secondary" py={2}>
                Nenhuma perda registrada no período selecionado.
              </Typography>
            ) : (
              <Stack spacing={1.25}>
                {perdasResumo.itens.map((item) => {
                  const pct = perdasResumo.totalPerdidos > 0 ? (item.qtd / perdasResumo.totalPerdidos) * 100 : 0;
                  return (
                    <Box key={item.motivo}>
                      <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={0.4}>
                        <Typography variant="body2" fontWeight={500} noWrap sx={{ pr: 1 }}>{item.motivo}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, ...TABULAR_SX }}>
                          <strong>{item.qtd}</strong> · {brlCompacto(item.valor)}
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: 6,
                          borderRadius: 99,
                          bgcolor: M3.surfaceContainer,
                          '& .MuiLinearProgress-bar': { bgcolor: '#DC2626', borderRadius: 99 },
                        }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Stack>
      </Box>

      {/* Faixa 5: Ranking da Equipe Comercial */}
      {podeVerTodos && (
        <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1} mb={2}>
            <Stack direction="row" spacing={1} alignItems="center">
              <EmojiEventsIcon sx={{ color: '#C9A24B' }} />
              <Box>
                <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
                  Desempenho da Equipe Comercial
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Ranking por volume de cartas vendidas, conversão e agilidade no atendimento
                </Typography>
              </Box>
            </Stack>
            <Chip
              size="small"
              label={`${usuarios.filter((u) => u.ativo && u.disponivel_fila).length} na fila agora`}
              sx={{ bgcolor: '#E6F4EA', color: '#146C2E', fontWeight: 700 }}
            />
          </Stack>

          <Divider sx={{ mb: 1.5 }} />

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>Consultor</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Leads</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Em Aberto</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Vendas</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Conversão</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Volume Vendido</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>Pipeline Ativo</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>1º Contato</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rankingEquipe.lista.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      Nenhum dado de consultores no período selecionado.
                    </TableCell>
                  </TableRow>
                ) : (
                  rankingEquipe.lista.map((r, idx) => (
                    <TableRow key={r.nome} hover>
                      <TableCell>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Avatar
                            sx={{
                              width: 30,
                              height: 30,
                              fontSize: 12,
                              fontWeight: 700,
                              bgcolor: idx === 0 && r.volGanho > 0 ? '#FEF3C7' : M3.primaryContainer,
                              color: idx === 0 && r.volGanho > 0 ? '#B06000' : M3.onPrimaryContainer,
                            }}
                          >
                            {iniciais(r.nome)}
                          </Avatar>
                          <Box minWidth={0}>
                            <Typography variant="body2" fontWeight={600} noWrap>{r.nome}</Typography>
                            {r.perfil && (
                              <Typography variant="caption" sx={{ color: r.perfil.disponivel_fila ? '#146C2E' : 'text.secondary', fontWeight: 600 }}>
                                {r.perfil.disponivel_fila ? '● Na fila' : '○ Fila pausada'}
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: 'nowrap', ...TABULAR_SX }}>{r.leads}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap', ...TABULAR_SX }}>{r.ativos}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#146C2E', whiteSpace: 'nowrap', ...TABULAR_SX }}>{r.ganhos}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: 'nowrap', ...TABULAR_SX }}>
                        {r.conv.toFixed(1).replace('.', ',')}%
                      </TableCell>
                      <TableCell align="right" sx={{ minWidth: 150, whiteSpace: 'nowrap', ...TABULAR_SX }}>
                        <Stack spacing={0.4} alignItems="flex-end">
                          <Typography variant="body2" fontWeight={700} color="#146C2E">
                            {brlCompacto(r.volGanho)}
                          </Typography>
                          <LinearProgress
                            variant="determinate"
                            value={(r.volGanho / rankingEquipe.maxVol) * 100}
                            sx={{
                              width: 96,
                              height: 5,
                              borderRadius: 99,
                              bgcolor: M3.surfaceContainerHigh,
                              '& .MuiLinearProgress-bar': { bgcolor: '#146C2E', borderRadius: 99 },
                            }}
                          />
                        </Stack>
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: M3.googleBlue, whiteSpace: 'nowrap', ...TABULAR_SX }}>
                        {brlCompacto(r.volAtivo)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', ...TABULAR_SX }}>
                        {formatarDuracaoMin(r.tempoMedio)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}

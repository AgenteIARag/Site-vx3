import { useMemo, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Grid, IconButton, InputAdornment, LinearProgress, Menu, MenuItem, Paper, Stack,
  TextField, Tooltip, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import SettingsIcon from '@mui/icons-material/Settings';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import HomeIcon from '@mui/icons-material/Home';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import HandymanIcon from '@mui/icons-material/Handyman';
import EventIcon from '@mui/icons-material/Event';
import NotesIcon from '@mui/icons-material/Notes';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import CheckIcon from '@mui/icons-material/Check';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import { supabase } from './supabase';
import { Categoria, REGRAS, brl, calcularParcela } from './simulador';
import { GOLD, NAVY } from './Layout';
import { CRM_DISPLAY_FONT, M3 } from './theme';
import {
  Funil, FunilEtapa, LeadRow, ORIGENS_LEAD, PRIORIDADE_META, PrioridadeLead,
  brlCompacto, iniciais, linkWhatsAppLead, metaOrigem, parcelaLead, statusFollowUp, tempoRelativo,
  valorCartaLead,
} from './funilTypes';

interface Props {
  funis: Funil[];
  etapas: FunilEtapa[];
  leads: LeadRow[];
  funilSelecionadoId: string;
  nomeMarca: string;
  userEmail: string;
  loading: boolean;
  onSelecionarFunil: (id: string) => void;
  onAbrirConfig: () => void;
  onAbrirLead: (lead: LeadRow) => void;
  onLeadMovido: (leadId: string, funilId: string, novaEtapaId: string) => void;
  onRecarregarTudo: () => Promise<void>;
  onToast: (msg: string, tipo?: 'success' | 'error') => void;
}

function iconeCategoria(cat?: string) {
  const c = (cat || '').toLowerCase();
  if (c.includes('imóv') || c.includes('imov')) return <HomeIcon sx={{ fontSize: 15 }} />;
  if (c.includes('veíc') || c.includes('veic')) return <DirectionsCarIcon sx={{ fontSize: 15 }} />;
  if (c.includes('pesad')) return <LocalShippingIcon sx={{ fontSize: 15 }} />;
  return <HandymanIcon sx={{ fontSize: 15 }} />;
}

export default function FunilKanban({
  funis, etapas, leads, funilSelecionadoId, nomeMarca, userEmail, loading,
  onSelecionarFunil, onAbrirConfig, onAbrirLead, onLeadMovido, onRecarregarTudo, onToast,
}: Props) {
  // Filtros
  const [busca, setBusca] = useState('');
  const [filtroCat, setFiltroCat] = useState('todas');
  const [filtroOrigem, setFiltroOrigem] = useState('todas');
  const [filtroPrio, setFiltroPrio] = useState('todas');
  const [filtroResp, setFiltroResp] = useState('todos');
  const [soFollowUp, setSoFollowUp] = useState(false);

  // Drag & Drop
  const [dragLeadId, setDragLeadId] = useState<string | null>(null);
  const [dragOverEtapaId, setDragOverEtapaId] = useState<string | null>(null);

  // Menu rápido de mover etapa no card
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuLead, setMenuLead] = useState<LeadRow | null>(null);

  // Modal Novo Lead Manual
  const [modalLead, setModalLead] = useState(false);
  const [criandoLead, setCriandoLead] = useState(false);
  const [novoLead, setNovoLead] = useState({
    nome: '',
    whatsapp: '',
    email: '',
    cidade: '',
    origem: 'WhatsApp',
    prioridade: 'media' as PrioridadeLead,
    responsavel: '',
    categoria: 'imovel' as Categoria,
    valor_carta: '200000',
    prazo_meses: '180',
    observacoes: '',
  });

  const funilAtual = funis.find((f) => f.id === funilSelecionadoId) || funis[0] || null;

  const etapasDoFunil = useMemo(
    () => etapas.filter((e) => e.funil_id === funilAtual?.id).sort((a, b) => a.ordem - b.ordem),
    [etapas, funilAtual?.id],
  );

  // Leads pertencentes a este funil (se for o funil padrão ou único, inclui também leads antigos ainda sem funil_id)
  const leadsDoFunil = useMemo(() => {
    if (!funilAtual) return [];
    const ehPadrao = funilAtual.padrao || funis.length === 1;
    return leads.filter((l) => l.funil_id === funilAtual.id || (ehPadrao && !l.funil_id));
  }, [leads, funilAtual, funis.length]);

  const responsaveisUnicos = useMemo(() => {
    const set = new Set<string>();
    leadsDoFunil.forEach((l) => { if (l.responsavel?.trim()) set.add(l.responsavel.trim()); });
    return Array.from(set).sort();
  }, [leadsDoFunil]);

  // Leads filtrados
  const leadsFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return leadsDoFunil.filter((l) => {
      if (q) {
        const sim = l.simulacoes?.[0];
        const texto = [l.nome, l.whatsapp, l.cidade, l.email, l.responsavel, l.origem, l.segmento_interesse, sim?.categoria].filter(Boolean).join(' ').toLowerCase();
        if (!texto.includes(q)) return false;
      }
      if (filtroCat !== 'todas') {
        const cat = (l.simulacoes?.[0]?.categoria || l.segmento_interesse || '').toLowerCase();
        if (!cat.includes(filtroCat.toLowerCase())) return false;
      }
      if (filtroOrigem !== 'todas') {
        if ((l.origem || 'Simulador') !== filtroOrigem) return false;
      }
      if (filtroPrio !== 'todas') {
        if ((l.prioridade || 'media') !== filtroPrio) return false;
      }
      if (filtroResp !== 'todos') {
        if ((l.responsavel || '').trim() !== filtroResp) return false;
      }
      if (soFollowUp) {
        const fu = statusFollowUp(l.proximo_contato);
        if (fu.status !== 'atrasado' && fu.status !== 'hoje') return false;
      }
      return true;
    });
  }, [leadsDoFunil, busca, filtroCat, filtroOrigem, filtroPrio, filtroResp, soFollowUp]);

  // KPIs do Funil (calculados sobre leadsFiltrados)
  const kpis = useMemo(() => {
    const mapaTipo = new Map<string, FunilEtapa['tipo']>();
    etapasDoFunil.forEach((e) => mapaTipo.set(e.id, e.tipo));

    let valorPipeline = 0;
    let qtdPipeline = 0;
    let valorGanho = 0;
    let qtdGanho = 0;
    let valorTotalFunil = 0;
    let followUpsUrgentes = 0;

    leadsFiltrados.forEach((l) => {
      const val = valorCartaLead(l);
      valorTotalFunil += val;
      const tipo = l.etapa_id ? mapaTipo.get(l.etapa_id) || 'ativo' : 'ativo';
      if (tipo === 'ganho') {
        valorGanho += val;
        qtdGanho += 1;
      } else if (tipo === 'ativo') {
        valorPipeline += val;
        qtdPipeline += 1;
      }
      const fu = statusFollowUp(l.proximo_contato);
      if (fu.status === 'atrasado' || fu.status === 'hoje') followUpsUrgentes += 1;
    });

    const taxaConversao = leadsFiltrados.length > 0 ? (qtdGanho / leadsFiltrados.length) * 100 : 0;
    const ticketMedio = leadsFiltrados.length > 0 ? valorTotalFunil / leadsFiltrados.length : 0;

    return { valorPipeline, qtdPipeline, valorGanho, qtdGanho, valorTotalFunil, taxaConversao, ticketMedio, followUpsUrgentes };
  }, [leadsFiltrados, etapasDoFunil]);

  // Leads sem etapa válida neste funil (caem visualmente na primeira coluna se existirem)
  const primeiraEtapaId = etapasDoFunil[0]?.id || '';
  const etapasIdsSet = useMemo(() => new Set(etapasDoFunil.map((e) => e.id)), [etapasDoFunil]);

  const moverParaEtapa = async (lead: LeadRow, novaEtapaId: string) => {
    if (!supabase || !funilAtual) return;
    if (lead.etapa_id === novaEtapaId && lead.funil_id === funilAtual.id) return;

    const etapaAnterior = etapas.find((e) => e.id === lead.etapa_id)?.nome || 'Sem etapa';
    const etapaNova = etapasDoFunil.find((e) => e.id === novaEtapaId)?.nome || 'Nova etapa';

    // Atualização otimista
    onLeadMovido(lead.id, funilAtual.id, novaEtapaId);

    const { error } = await supabase
      .from('leads')
      .update({
        funil_id: funilAtual.id,
        etapa_id: novaEtapaId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', lead.id);

    if (error) {
      onToast('Erro ao mover lead. Recarregando...', 'error');
      await onRecarregarTudo();
      return;
    }

    // Registra histórico de movimentação
    await supabase.from('lead_atividades').insert({
      lead_id: lead.id,
      tipo: 'movimentacao',
      descricao: `Movido de "${etapaAnterior}" para "${etapaNova}"`,
      autor: userEmail,
    });
  };

  const criarLeadManual = async () => {
    if (!supabase || !funilAtual || !primeiraEtapaId) return;
    if (!novoLead.nome.trim() || !novoLead.whatsapp.trim()) {
      onToast('Informe nome e WhatsApp do cliente.', 'error');
      return;
    }
    setCriandoLead(true);
    try {
      const leadId = crypto.randomUUID();
      const { error: e1 } = await supabase.from('leads').insert({
        id: leadId,
        nome: novoLead.nome.trim(),
        whatsapp: novoLead.whatsapp.trim(),
        email: novoLead.email.trim() || null,
        cidade: novoLead.cidade.trim() || null,
        funil_id: funilAtual.id,
        etapa_id: primeiraEtapaId,
        origem: novoLead.origem,
        prioridade: novoLead.prioridade,
        responsavel: novoLead.responsavel.trim() || null,
        observacoes: novoLead.observacoes.trim() || null,
      });
      if (e1) throw e1;

      const valorNum = Number(novoLead.valor_carta) || 0;
      const prazoNum = Number(novoLead.prazo_meses) || 0;
      if (valorNum > 0 && prazoNum > 0) {
        const regra = REGRAS[novoLead.categoria];
        const parcela = calcularParcela(valorNum, prazoNum, regra);
        const { error: e2 } = await supabase.from('simulacoes').insert({
          lead_id: leadId,
          categoria: regra.label,
          valor_carta: valorNum,
          prazo_meses: prazoNum,
          parcela_estimada: Number(parcela.toFixed(2)),
        });
        if (e2) throw e2;
      }

      setModalLead(false);
      setNovoLead({
        nome: '', whatsapp: '', email: '', cidade: '', origem: 'WhatsApp', prioridade: 'media',
        responsavel: '', categoria: 'imovel', valor_carta: '200000', prazo_meses: '180', observacoes: '',
      });
      await onRecarregarTudo();
      onToast('Lead adicionado ao funil!', 'success');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao cadastrar lead.';
      onToast(m, 'error');
    } finally {
      setCriandoLead(false);
    }
  };

  if (funis.length === 0) {
    return (
      <Alert
        severity="info"
        action={
          <Button size="small" color="inherit" variant="outlined" onClick={onAbrirConfig}>
            Configurar Funil
          </Button>
        }
      >
        Nenhum funil de vendas encontrado. Execute a migration <code>004_funil_vendas.sql</code> no Supabase ou crie seu primeiro funil em <b>Config. do Funil</b>.
      </Alert>
    );
  }

  return (
    <Box>
      {/* Cabeçalho do Funil: Seletor + Ações */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ md: 'center' }}
        spacing={2}
        mb={2.5}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
          <TextField
            select
            size="small"
            label="Funil de Vendas"
            value={funilAtual?.id || ''}
            onChange={(e) => onSelecionarFunil(e.target.value)}
            sx={{ minWidth: 250, bgcolor: '#fff' }}
          >
            {funis.map((f) => (
              <MenuItem key={f.id} value={f.id}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <span>{f.nome}</span>
                  {f.padrao && <Chip label="Padrão" size="small" sx={{ height: 18, fontSize: 10, fontWeight: 700 }} />}
                </Stack>
              </MenuItem>
            ))}
          </TextField>
          {funilAtual?.descricao && (
            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', lg: 'block' } }}>
              {funilAtual.descricao}
            </Typography>
          )}
        </Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button size="small" variant="outlined" startIcon={<RefreshIcon />} onClick={onRecarregarTudo} disabled={loading}>
            Atualizar
          </Button>
          <Button size="small" variant="outlined" startIcon={<SettingsIcon />} onClick={onAbrirConfig}>
            Configurar Colunas
          </Button>
          <Button size="small" variant="contained" color="secondary" startIcon={<AddIcon />} onClick={() => setModalLead(true)}>
            Novo Lead
          </Button>
        </Stack>
      </Stack>

      {/* KPIs Financeiros do Funil (Google M3 Tonal Cards) */}
      <Grid container spacing={2} mb={2.5}>
        <Grid item xs={12} sm={6} lg={3}>
          <Paper elevation={0} sx={{ p: 2, borderRadius: 1.5, bgcolor: M3.surfaceContainer, border: `1px solid ${M3.outlineVariant}` }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="overline" sx={{ color: '#444746' }}>Pipeline ativo</Typography>
              <Box sx={{ width: 30, height: 30, borderRadius: 1, bgcolor: M3.primaryContainer, color: M3.onPrimaryContainer, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUpIcon fontSize="small" />
              </Box>
            </Stack>
            <Typography variant="h5" fontWeight={700} sx={{ color: '#1F1F1F', fontVariantNumeric: 'tabular-nums' }} noWrap>
              {brl(kpis.valorPipeline)}
            </Typography>
            <Typography variant="caption" color="text.secondary">{kpis.qtdPipeline} lead(s) em andamento</Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Paper elevation={0} sx={{ p: 2, borderRadius: 1.5, bgcolor: '#E6F4EA', border: '1px solid #CEEAD6' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="overline" sx={{ color: '#137333' }}>Vendas fechadas</Typography>
              <Box sx={{ width: 30, height: 30, borderRadius: 1, bgcolor: '#CEEAD6', color: '#137333', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircleOutlineIcon fontSize="small" />
              </Box>
            </Stack>
            <Typography variant="h5" fontWeight={700} sx={{ color: '#0D652D', fontVariantNumeric: 'tabular-nums' }} noWrap>
              {brl(kpis.valorGanho)}
            </Typography>
            <Typography variant="caption" sx={{ color: '#137333' }}>
              {kpis.qtdGanho} ganho(s) · {kpis.taxaConversao.toFixed(1).replace('.', ',')}% conversão
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Paper elevation={0} sx={{ p: 2, borderRadius: 1.5, bgcolor: M3.surfaceContainer, border: `1px solid ${M3.outlineVariant}` }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="overline" sx={{ color: '#444746' }}>Ticket médio</Typography>
              <Box sx={{ width: 30, height: 30, borderRadius: 1, bgcolor: '#FEF7E0', color: '#B06000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MonetizationOnIcon fontSize="small" />
              </Box>
            </Stack>
            <Typography variant="h5" fontWeight={700} sx={{ color: '#1F1F1F', fontVariantNumeric: 'tabular-nums' }} noWrap>
              {brl(kpis.ticketMedio)}
            </Typography>
            <Typography variant="caption" color="text.secondary">Total: {leadsFiltrados.length} lead(s)</Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Paper
            elevation={0}
            onClick={() => setSoFollowUp((v) => !v)}
            sx={{
              p: 2,
              borderRadius: 1.5,
              cursor: 'pointer',
              border: soFollowUp ? '2px solid #B06000' : `1px solid ${kpis.followUpsUrgentes > 0 ? '#FEEFC3' : M3.outlineVariant}`,
              bgcolor: kpis.followUpsUrgentes > 0 ? '#FEF7E0' : M3.surfaceContainer,
              transition: `all 160ms ${M3.motion}`,
              '&:hover': { filter: 'brightness(0.98)' },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="overline" sx={{ color: kpis.followUpsUrgentes > 0 ? '#B06000' : '#444746' }}>
                Follow-ups pendentes
              </Typography>
              <Box sx={{ width: 30, height: 30, borderRadius: 1, bgcolor: kpis.followUpsUrgentes > 0 ? '#FEEFC3' : M3.surfaceContainerHigh, color: kpis.followUpsUrgentes > 0 ? '#B06000' : '#444746', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <NotificationsActiveIcon fontSize="small" />
              </Box>
            </Stack>
            <Typography variant="h5" fontWeight={700} sx={{ color: kpis.followUpsUrgentes > 0 ? '#B06000' : '#1F1F1F' }}>
              {kpis.followUpsUrgentes}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {soFollowUp ? 'Filtro ativo (clique para limpar)' : 'Clique para filtrar hoje/atrasados'}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Barra de Pesquisa M3 + Filter Chips */}
      <Stack spacing={1.5} mb={2.5}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
          <TextField
            size="small"
            placeholder="Pesquisar leads por nome, WhatsApp, cidade ou consultor..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: '#444746' }} /></InputAdornment>,
            }}
            sx={{
              flex: 1,
              '& .MuiOutlinedInput-root': {
                borderRadius: 1.25,
                bgcolor: M3.surfaceContainer,
                '& fieldset': { borderColor: 'transparent' },
                '&:hover': { bgcolor: M3.surfaceContainerHigh },
                '&:hover fieldset': { borderColor: 'transparent' },
                '&.Mui-focused': { bgcolor: '#fff', boxShadow: '0 2px 8px rgba(11,87,208,0.12)' },
                '&.Mui-focused fieldset': { borderColor: M3.googleBlue, borderWidth: 1.5 },
              },
            }}
          />
          <TextField
            select
            size="small"
            label="Origem (TAG)"
            value={filtroOrigem}
            onChange={(e) => setFiltroOrigem(e.target.value)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="todas">Todas as TAGs</MenuItem>
            {ORIGENS_LEAD.map((o) => (
              <MenuItem key={o} value={o}>{o}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Prioridade"
            value={filtroPrio}
            onChange={(e) => setFiltroPrio(e.target.value)}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="todas">Todas</MenuItem>
            {(Object.keys(PRIORIDADE_META) as PrioridadeLead[]).map((p) => (
              <MenuItem key={p} value={p}>{PRIORIDADE_META[p].label}</MenuItem>
            ))}
          </TextField>
          {responsaveisUnicos.length > 0 && (
            <TextField
              select
              size="small"
              label="Responsável"
              value={filtroResp}
              onChange={(e) => setFiltroResp(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="todos">Todos</MenuItem>
              {responsaveisUnicos.map((r) => (
                <MenuItem key={r} value={r}>{r}</MenuItem>
              ))}
            </TextField>
          )}
        </Stack>

        {/* Google M3 Filter Chips */}
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          {(['todas', 'Imóveis', 'Veículos', 'Pesados', 'Serviços'] as const).map((cat) => {
            const ativo = filtroCat === cat;
            return (
              <Chip
                key={cat}
                label={cat === 'todas' ? 'Todas categorias' : cat}
                icon={ativo ? <CheckIcon sx={{ fontSize: '15px !important', color: `${M3.onPrimaryContainer} !important` }} /> : undefined}
                onClick={() => setFiltroCat(cat)}
                variant={ativo ? 'filled' : 'outlined'}
                sx={{
                  height: 30,
                  borderRadius: 1,
                  px: 0.5,
                  bgcolor: ativo ? M3.primaryContainer : '#fff',
                  color: ativo ? M3.onPrimaryContainer : '#444746',
                  borderColor: ativo ? 'transparent' : '#C4C7C5',
                  '&:hover': { bgcolor: ativo ? M3.primaryContainer : M3.surfaceContainer },
                }}
              />
            );
          })}
          {(busca || filtroCat !== 'todas' || filtroPrio !== 'todas' || filtroResp !== 'todos' || soFollowUp) && (
            <Button
              size="small"
              onClick={() => { setBusca(''); setFiltroCat('todas'); setFiltroPrio('todas'); setFiltroResp('todos'); setSoFollowUp(false); }}
            >
              Limpar filtros
            </Button>
          )}
        </Stack>
      </Stack>

      {/* Board Kanban */}
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          overflowX: 'auto',
          pb: 2,
          alignItems: 'flex-start',
          minHeight: 520,
          '&::-webkit-scrollbar': { height: 10 },
          '&::-webkit-scrollbar-thumb': { bgcolor: '#CBD5E1', borderRadius: 5 },
        }}
      >
        {etapasDoFunil.map((etapa, idxColuna) => {
          const leadsColuna = leadsFiltrados.filter((l) => {
            if (l.etapa_id && etapasIdsSet.has(l.etapa_id)) {
              return l.etapa_id === etapa.id;
            }
            // Fallback: leads sem etapa válida aparecem na primeira coluna
            return idxColuna === 0;
          });

          const totalValorColuna = leadsColuna.reduce((acc, l) => acc + valorCartaLead(l), 0);
          const totalParcelasColuna = leadsColuna.reduce((acc, l) => acc + parcelaLead(l), 0);
          const pctVolume = kpis.valorTotalFunil > 0 ? Math.min(100, (totalValorColuna / kpis.valorTotalFunil) * 100) : 0;
          const estourouWip = Boolean(etapa.limite_wip && leadsColuna.length > etapa.limite_wip);
          const ehAlvoDrag = dragOverEtapaId === etapa.id;

          return (
            <Paper
              key={etapa.id}
              elevation={0}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverEtapaId !== etapa.id) setDragOverEtapaId(etapa.id);
              }}
              onDragLeave={() => {
                if (dragOverEtapaId === etapa.id) setDragOverEtapaId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverEtapaId(null);
                const leadId = e.dataTransfer.getData('text/plain') || dragLeadId;
                setDragLeadId(null);
                if (!leadId) return;
                const leadObj = leads.find((x) => x.id === leadId);
                if (leadObj) moverParaEtapa(leadObj, etapa.id);
              }}
              sx={{
                width: 318,
                minWidth: 318,
                flexShrink: 0,
                borderRadius: 1.75,
                bgcolor: ehAlvoDrag ? M3.primaryContainer : M3.surfaceContainer,
                border: ehAlvoDrag ? `2px dashed ${M3.googleBlue}` : `1px solid ${M3.outlineVariant}`,
                overflow: 'hidden',
                transition: `background-color 180ms ${M3.motion}, border-color 180ms ${M3.motion}`,
              }}
            >
              {/* Faixa de cor superior */}
              <Box sx={{ height: 5, bgcolor: etapa.cor }} />

              {/* Cabeçalho da Coluna com Totais Configuráveis */}
              <Box sx={{ p: 1.75, bgcolor: '#fff', borderBottom: '1px solid #E2E8F0' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                    <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: etapa.cor, flexShrink: 0 }} />
                    <Typography sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, fontSize: '0.875rem', letterSpacing: '-0.015em' }} color="primary" noWrap title={etapa.nome}>
                      {etapa.nome}
                    </Typography>
                  </Stack>

                  {etapa.mostrar_contagem && (
                    <Tooltip title={estourouWip ? `Acima do limite WIP (${etapa.limite_wip})` : 'Quantidade de leads na etapa'}>
                      <Chip
                        size="small"
                        icon={estourouWip ? <WarningAmberIcon sx={{ fontSize: 14 }} /> : undefined}
                        label={etapa.limite_wip ? `${leadsColuna.length}/${etapa.limite_wip}` : leadsColuna.length}
                        color={estourouWip ? 'error' : 'default'}
                        sx={{ height: 22, fontSize: 11, fontWeight: 800 }}
                      />
                    </Tooltip>
                  )}
                </Stack>

                {/* Totais financeiros configuráveis */}
                {(etapa.mostrar_total_valor || etapa.mostrar_total_parcelas) && (
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline" mt={1} spacing={1}>
                    {etapa.mostrar_total_valor && (
                      <Tooltip title={`Total em cartas: ${brl(totalValorColuna)}`}>
                        <Typography variant="body2" fontWeight={800} color="primary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                          {brl(totalValorColuna)}
                        </Typography>
                      </Tooltip>
                    )}
                    {etapa.mostrar_total_parcelas && (
                      <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {brlCompacto(totalParcelasColuna)}/mês
                      </Typography>
                    )}
                  </Stack>
                )}

                {etapa.mostrar_total_valor && (
                  <LinearProgress
                    variant="determinate"
                    value={pctVolume}
                    sx={{
                      mt: 1,
                      height: 4,
                      borderRadius: 2,
                      bgcolor: '#E2E8F0',
                      '& .MuiLinearProgress-bar': { bgcolor: etapa.cor, borderRadius: 2 },
                    }}
                  />
                )}
              </Box>

              {/* Lista de Cards */}
              <Stack spacing={1.25} sx={{ p: 1.25, minHeight: 160, maxHeight: 'calc(100vh - 340px)', overflowY: 'auto' }}>
                {leadsColuna.length === 0 ? (
                  <Box
                    sx={{
                      py: 4,
                      px: 2,
                      textAlign: 'center',
                      borderRadius: 2,
                      border: '1px dashed #CBD5E1',
                      color: 'text.disabled',
                    }}
                  >
                    <Typography variant="caption">Arraste um lead para cá</Typography>
                  </Box>
                ) : (
                  leadsColuna.map((lead) => {
                    const sim = lead.simulacoes?.[0];
                    const valorCarta = valorCartaLead(lead);
                    const prio = lead.prioridade || 'media';
                    const prioMeta = PRIORIDADE_META[prio];
                    const fu = statusFollowUp(lead.proximo_contato);
                    const ehNegociado = Boolean(lead.valor_negocio && Number(lead.valor_negocio) > 0);

                    return (
                      <Paper
                        key={lead.id}
                        draggable
                        onDragStart={(e) => {
                          setDragLeadId(lead.id);
                          e.dataTransfer.setData('text/plain', lead.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDragLeadId(null);
                          setDragOverEtapaId(null);
                        }}
                        onClick={() => onAbrirLead(lead)}
                        elevation={0}
                        sx={{
                          p: 1.75,
                          borderRadius: 1.5,
                          bgcolor: '#fff',
                          border: `1px solid ${M3.outlineVariant}`,
                          borderLeft: prio === 'urgente' || prio === 'alta' ? `4px solid ${prioMeta.color}` : `1px solid ${M3.outlineVariant}`,
                          cursor: 'grab',
                          opacity: dragLeadId === lead.id ? 0.5 : 1,
                          transition: `box-shadow 180ms ${M3.motion}, transform 180ms ${M3.motion}, border-color 180ms ${M3.motion}`,
                          '&:hover': {
                            boxShadow: '0 4px 14px rgba(11, 87, 208, 0.10)',
                            borderColor: '#A8C7FA',
                            transform: 'translateY(-1px)',
                          },
                          '&:active': { cursor: 'grabbing' },
                        }}
                      >
                        {/* Linha 1: Nome + Menu */}
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={0.5}>
                          <Box minWidth={0}>
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <DragIndicatorIcon sx={{ fontSize: 15, color: 'text.disabled', ml: -0.5 }} />
                              <Typography sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, fontSize: '0.875rem', letterSpacing: '-0.015em', color: '#0F172A' }} noWrap title={lead.nome}>
                                {lead.nome}
                              </Typography>
                            </Stack>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pl: 1.75 }} noWrap>
                              {[lead.cidade, tempoRelativo(lead.created_at)].filter(Boolean).join(' · ')}
                            </Typography>
                          </Box>
                          <IconButton
                            size="small"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setMenuLead(lead);
                              setMenuAnchor(ev.currentTarget);
                            }}
                            sx={{ mt: -0.5, mr: -0.5, color: 'text.secondary' }}
                          >
                            <MoreVertIcon fontSize="small" />
                          </IconButton>
                        </Stack>

                        {/* Bloco da Simulação Coletada */}
                        <Box
                          sx={{
                            mt: 1.25,
                            p: 1.25,
                            borderRadius: 2,
                            bgcolor: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: NAVY }}>
                              {iconeCategoria(sim?.categoria || lead.segmento_interesse || undefined)}
                              <Typography variant="caption" fontWeight={700}>
                                {sim?.categoria || lead.segmento_interesse || 'Sem simulação'}
                              </Typography>
                            </Stack>
                            {ehNegociado && (
                              <Chip label="Negociado" size="small" sx={{ height: 17, fontSize: 10, fontWeight: 700, bgcolor: '#FEF3C7', color: '#92400E' }} />
                            )}
                          </Stack>

                          {valorCarta > 0 ? (
                            <>
                              <Typography variant="subtitle1" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, fontSize: '0.98rem', letterSpacing: '-0.02em', lineHeight: 1.25, fontVariantNumeric: 'tabular-nums' }} color="primary">
                                {brl(valorCarta)}
                              </Typography>
                              {sim && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25, fontVariantNumeric: 'tabular-nums' }}>
                                  {sim.prazo_meses}x {brl(Number(sim.parcela_estimada))} ·{' '}
                                  <Box component="span" sx={{ color: 'secondary.main', fontWeight: 700 }}>
                                    50%: {brl(Number(sim.parcela_estimada) / 2)}
                                  </Box>
                                </Typography>
                              )}
                            </>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              {lead.segmento_interesse ? `Interesse: ${lead.segmento_interesse}` : 'Valor da carta não informado'}
                            </Typography>
                          )}
                        </Box>

                        {/* Chips de Origem (TAG) / Prioridade / Follow-up */}
                        <Stack direction="row" spacing={0.75} mt={1.25} flexWrap="wrap" useFlexGap>
                          {(() => {
                            const om = metaOrigem(lead.origem);
                            return (
                              <Chip
                                size="small"
                                label={om.label}
                                sx={{
                                  height: 20,
                                  fontSize: 10,
                                  fontWeight: 800,
                                  bgcolor: om.bg,
                                  color: om.color,
                                  border: `1px solid ${om.border}`,
                                }}
                              />
                            );
                          })()}
                          {(prio === 'alta' || prio === 'urgente') && (
                            <Chip
                              size="small"
                              label={prioMeta.label}
                              sx={{ height: 20, fontSize: 10, fontWeight: 800, bgcolor: prioMeta.bg, color: prioMeta.color }}
                            />
                          )}
                          {fu.status && (
                            <Chip
                              size="small"
                              icon={<EventIcon sx={{ fontSize: '13px !important', color: 'inherit !important' }} />}
                              label={fu.label}
                              sx={{
                                height: 20,
                                fontSize: 10,
                                fontWeight: 700,
                                bgcolor: fu.status === 'atrasado' ? '#FEE2E2' : fu.status === 'hoje' ? '#FEF3C7' : '#EFF6FF',
                                color: fu.status === 'atrasado' ? '#B91C1C' : fu.status === 'hoje' ? '#B45309' : '#1D4ED8',
                              }}
                            />
                          )}
                        </Stack>

                        {/* Rodapé do Card: Responsável + Notas + WhatsApp */}
                        <Divider sx={{ my: 1.25 }} />
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                            {lead.responsavel ? (
                              <Tooltip title={`Consultor: ${lead.responsavel}`}>
                                <Stack direction="row" spacing={0.75} alignItems="center" minWidth={0}>
                                  <Avatar sx={{ width: 22, height: 22, fontSize: 10, fontWeight: 800, bgcolor: NAVY, color: GOLD }}>
                                    {iniciais(lead.responsavel)}
                                  </Avatar>
                                  <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 115 }}>
                                    {lead.responsavel}
                                  </Typography>
                                </Stack>
                              </Tooltip>
                            ) : (
                              <Typography variant="caption" color="text.disabled">Sem consultor</Typography>
                            )}
                            {lead.observacoes && (
                              <Tooltip title={lead.observacoes}>
                                <NotesIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                              </Tooltip>
                            )}
                          </Stack>

                          <Tooltip title={`Chamar ${lead.nome} no WhatsApp`}>
                            <IconButton
                              size="small"
                              color="secondary"
                              href={linkWhatsAppLead(lead, nomeMarca)}
                              target="_blank"
                              onClick={(ev) => ev.stopPropagation()}
                              sx={{ bgcolor: '#F0FDF4', '&:hover': { bgcolor: '#DCFCE7' } }}
                            >
                              <WhatsAppIcon sx={{ fontSize: 17 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </Paper>
                    );
                  })
                )}
              </Stack>
            </Paper>
          );
        })}
      </Box>

      {/* Menu Rápido de Mover Etapa */}
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => { setMenuAnchor(null); setMenuLead(null); }}>
        <MenuItem
          onClick={() => {
            if (menuLead) onAbrirLead(menuLead);
            setMenuAnchor(null);
            setMenuLead(null);
          }}
        >
          Ver detalhes / Editar
        </MenuItem>
        <Divider />
        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ px: 2, py: 0.5, display: 'block' }}>
          Mover para coluna:
        </Typography>
        {etapasDoFunil.map((et) => (
          <MenuItem
            key={et.id}
            disabled={menuLead?.etapa_id === et.id}
            onClick={() => {
              if (menuLead) moverParaEtapa(menuLead, et.id);
              setMenuAnchor(null);
              setMenuLead(null);
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: et.cor }} />
              <span>{et.nome}</span>
            </Stack>
          </MenuItem>
        ))}
      </Menu>

      {/* Modal Novo Lead Manual */}
      <Dialog open={modalLead} onClose={() => setModalLead(false)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={800}>Adicionar Lead ao Funil "{funilAtual?.nome}"</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} mt={0.25}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" required label="Nome do cliente" value={novoLead.nome} onChange={(e) => setNovoLead({ ...novoLead, nome: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" required label="WhatsApp (DDD + número)" value={novoLead.whatsapp} onChange={(e) => setNovoLead({ ...novoLead, whatsapp: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Cidade (opcional)" value={novoLead.cidade} onChange={(e) => setNovoLead({ ...novoLead, cidade: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="E-mail (opcional)" value={novoLead.email} onChange={(e) => setNovoLead({ ...novoLead, email: e.target.value })} />
            </Grid>

            <Grid item xs={12}><Divider><Typography variant="caption" color="text.secondary">Simulação / Interesse</Typography></Divider></Grid>

            <Grid item xs={12} sm={4}>
              <TextField select fullWidth size="small" label="Categoria" value={novoLead.categoria} onChange={(e) => setNovoLead({ ...novoLead, categoria: e.target.value as Categoria })}>
                {(Object.keys(REGRAS) as Categoria[]).map((k) => (
                  <MenuItem key={k} value={k}>{REGRAS[k].label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth size="small" type="number" label="Valor da Carta (R$)" value={novoLead.valor_carta} onChange={(e) => setNovoLead({ ...novoLead, valor_carta: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth size="small" type="number" label="Prazo (meses)" value={novoLead.prazo_meses} onChange={(e) => setNovoLead({ ...novoLead, prazo_meses: e.target.value })} />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField select fullWidth size="small" label="Origem" value={novoLead.origem} onChange={(e) => setNovoLead({ ...novoLead, origem: e.target.value })}>
                {ORIGENS_LEAD.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField select fullWidth size="small" label="Prioridade" value={novoLead.prioridade} onChange={(e) => setNovoLead({ ...novoLead, prioridade: e.target.value as PrioridadeLead })}>
                {(Object.keys(PRIORIDADE_META) as PrioridadeLead[]).map((p) => (
                  <MenuItem key={p} value={p}>{PRIORIDADE_META[p].label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth size="small" label="Responsável" value={novoLead.responsavel} onChange={(e) => setNovoLead({ ...novoLead, responsavel: e.target.value })} />
            </Grid>

            <Grid item xs={12}>
              <TextField fullWidth size="small" multiline minRows={2} label="Observações" value={novoLead.observacoes} onChange={(e) => setNovoLead({ ...novoLead, observacoes: e.target.value })} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setModalLead(false)} color="inherit">Cancelar</Button>
          <Button variant="contained" color="secondary" onClick={criarLeadManual} disabled={criandoLead}>
            {criandoLead ? 'Salvando...' : 'Adicionar ao Funil'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

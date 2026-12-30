import { useMemo, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControlLabel, Grid, IconButton, MenuItem, Paper, Stack, Switch, Tab, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import GroupsIcon from '@mui/icons-material/Groups';
import AltRouteIcon from '@mui/icons-material/AltRoute';
import HistoryIcon from '@mui/icons-material/History';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import TimerIcon from '@mui/icons-material/Timer';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import StarIcon from '@mui/icons-material/Star';
import { supabase } from './supabase';
import { brl } from './simulador';
import { LeadRow, ORIGENS_LEAD, iniciais, tempoRelativo } from './funilTypes';
import { CRM_DISPLAY_FONT, M3 } from './theme';
import { GOLD, NAVY } from './Layout';
import {
  DistribuicaoRegra, ESTRATEGIA_META, Equipe, EquipeMembro, EstrategiaDistribuicao,
  LeadDistribuicaoLog, SEGMENTOS_PADRAO, UserProfile, perfilEmHorarioAgora,
} from './authTypes';

interface Props {
  equipes: Equipe[];
  membros: EquipeMembro[];
  regras: DistribuicaoRegra[];
  logs: LeadDistribuicaoLog[];
  usuarios: UserProfile[];
  leads: LeadRow[];
  onRecarregar: () => Promise<void>;
  onToast: (msg: string, tipo?: 'success' | 'error') => void;
}

const fmtData = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const TIPO_LOG_META: Record<LeadDistribuicaoLog['tipo'], { label: string; color: string; bg: string }> = {
  automatica: { label: 'Automática', color: '#15803D', bg: '#DCFCE7' },
  manual: { label: 'Manual', color: '#1D4ED8', bg: '#EFF6FF' },
  sla_redistribuicao: { label: 'SLA Expirado', color: '#B45309', bg: '#FEF3C7' },
};

export default function AdminDistribuicao({
  equipes, membros, regras, logs, usuarios, leads, onRecarregar, onToast,
}: Props) {
  const [subAba, setSubAba] = useState(0);
  const [equipeSelId, setEquipeSelId] = useState<string>(equipes[0]?.id || '');
  const [executandoAcao, setExecutandoAcao] = useState(false);

  // Dialog Equipe
  const [dialogEquipe, setDialogEquipe] = useState(false);
  const [editEquipeId, setEditEquipeId] = useState<string | null>(null);
  const [eqNome, setEqNome] = useState('');
  const [eqDesc, setEqDesc] = useState('');
  const [eqEstrategia, setEqEstrategia] = useState<EstrategiaDistribuicao>('round_robin');
  const [eqAtiva, setEqAtiva] = useState(true);
  const [eqPadrao, setEqPadrao] = useState(false);
  const [eqSlaAtivo, setEqSlaAtivo] = useState(false);
  const [eqSlaMin, setEqSlaMin] = useState('30');
  const [eqSlaMax, setEqSlaMax] = useState('3');

  // Dialog Membro da Equipe
  const [dialogMembro, setDialogMembro] = useState(false);
  const [editMembroId, setEditMembroId] = useState<string | null>(null);
  const [memUserId, setMemUserId] = useState('');
  const [memAtivoFila, setMemAtivoFila] = useState(true);
  const [memPeso, setMemPeso] = useState('1');
  const [memCota, setMemCota] = useState('');
  const [memSegmentos, setMemSegmentos] = useState<string[]>([]);
  const [memOrigens, setMemOrigens] = useState<string[]>([]);
  const [memValMin, setMemValMin] = useState('');
  const [memValMax, setMemValMax] = useState('');

  // Dialog Regra de Roteamento
  const [dialogRegra, setDialogRegra] = useState(false);
  const [editRegraId, setEditRegraId] = useState<string | null>(null);
  const [regNome, setRegNome] = useState('');
  const [regEquipeId, setRegEquipeId] = useState('');
  const [regPrioridade, setRegPrioridade] = useState('1');
  const [regOrigem, setRegOrigem] = useState('');
  const [regSegmento, setRegSegmento] = useState('');
  const [regValMin, setRegValMin] = useState('');
  const [regValMax, setRegValMax] = useState('');
  const [regAtiva, setRegAtiva] = useState(true);

  // Filtro Logs
  const [filtroTipoLog, setFiltroTipoLog] = useState<'todos' | LeadDistribuicaoLog['tipo']>('todos');

  const equipeAtual = useMemo(
    () => equipes.find((e) => e.id === equipeSelId) || equipes[0] || null,
    [equipes, equipeSelId],
  );

  const membrosDaEquipe = useMemo(
    () => membros.filter((m) => m.equipe_id === equipeAtual?.id).sort((a, b) => a.ordem - b.ordem),
    [membros, equipeAtual?.id],
  );

  const usuariosMap = useMemo(() => new Map(usuarios.map((u) => [u.id, u])), [usuarios]);
  const equipesMap = useMemo(() => new Map(equipes.map((e) => [e.id, e])), [equipes]);
  const leadsMap = useMemo(() => new Map(leads.map((l) => [l.id, l])), [leads]);

  const leadsSemDono = useMemo(() => leads.filter((l) => !l.responsavel_id), [leads]);

  const cargaPorUsuario = useMemo(() => {
    const map = new Map<string, number>();
    leads.forEach((l) => {
      if (l.responsavel_id) map.set(l.responsavel_id, (map.get(l.responsavel_id) || 0) + 1);
    });
    return map;
  }, [leads]);

  const logsFiltrados = useMemo(
    () => logs.filter((lg) => filtroTipoLog === 'todos' || lg.tipo === filtroTipoLog),
    [logs, filtroTipoLog],
  );

  /* ---------- CRUD Equipes ---------- */
  const abrirNovaEquipe = () => {
    setEditEquipeId(null);
    setEqNome('');
    setEqDesc('');
    setEqEstrategia('round_robin');
    setEqAtiva(true);
    setEqPadrao(equipes.length === 0);
    setEqSlaAtivo(false);
    setEqSlaMin('30');
    setEqSlaMax('3');
    setDialogEquipe(true);
  };

  const abrirEditarEquipe = (e: Equipe) => {
    setEditEquipeId(e.id);
    setEqNome(e.nome);
    setEqDesc(e.descricao || '');
    setEqEstrategia(e.estrategia);
    setEqAtiva(e.ativa);
    setEqPadrao(e.padrao);
    setEqSlaAtivo(e.sla_ativo);
    setEqSlaMin(e.sla_minutos ? String(e.sla_minutos) : '30');
    setEqSlaMax(String(e.sla_max_redistribuicoes || 3));
    setDialogEquipe(true);
  };

  const salvarEquipe = async () => {
    if (!supabase) return;
    if (!eqNome.trim()) return onToast('Informe o nome da equipe.', 'error');
    const payload = {
      nome: eqNome.trim(),
      descricao: eqDesc.trim(),
      estrategia: eqEstrategia,
      ativa: eqAtiva,
      padrao: eqPadrao,
      sla_ativo: eqSlaAtivo,
      sla_minutos: eqSlaAtivo ? Math.max(1, Number(eqSlaMin) || 30) : null,
      sla_max_redistribuicoes: Math.max(1, Number(eqSlaMax) || 3),
      updated_at: new Date().toISOString(),
    };
    try {
      if (eqPadrao) {
        await supabase.from('equipes').update({ padrao: false }).neq('id', editEquipeId || '00000000-0000-0000-0000-000000000000');
      }
      if (editEquipeId) {
        const { error } = await supabase.from('equipes').update(payload).eq('id', editEquipeId);
        if (error) throw error;
        onToast('Equipe atualizada!', 'success');
      } else {
        const { data, error } = await supabase.from('equipes').insert({ ...payload, ordem: equipes.length }).select('*').single();
        if (error) throw error;
        if (data?.id) setEquipeSelId(data.id);
        onToast('Equipe criada com sucesso!', 'success');
      }
      setDialogEquipe(false);
      await onRecarregar();
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Erro ao salvar equipe.', 'error');
    }
  };

  const excluirEquipe = async (e: Equipe) => {
    if (!supabase || !confirm(`Excluir a equipe "${e.nome}" e suas regras?`)) return;
    const { error } = await supabase.from('equipes').delete().eq('id', e.id);
    if (error) return onToast(error.message, 'error');
    onToast('Equipe excluída.', 'success');
    await onRecarregar();
  };

  /* ---------- CRUD Membros ---------- */
  const abrirNovoMembro = () => {
    if (!equipeAtual) return;
    const jaNaEquipe = new Set(membrosDaEquipe.map((m) => m.user_id));
    const disponiveis = usuarios.filter((u) => u.ativo && !jaNaEquipe.has(u.id));
    if (disponiveis.length === 0) {
      onToast('Todos os usuários ativos já fazem parte desta equipe.', 'error');
      return;
    }
    setEditMembroId(null);
    setMemUserId(disponiveis[0].id);
    setMemAtivoFila(true);
    setMemPeso('1');
    setMemCota('');
    setMemSegmentos([]);
    setMemOrigens([]);
    setMemValMin('');
    setMemValMax('');
    setDialogMembro(true);
  };

  const abrirEditarMembro = (m: EquipeMembro) => {
    setEditMembroId(m.id);
    setMemUserId(m.user_id);
    setMemAtivoFila(m.ativo_fila);
    setMemPeso(String(m.peso || 1));
    setMemCota(m.cota_diaria ? String(m.cota_diaria) : '');
    setMemSegmentos(m.segmentos || []);
    setMemOrigens(m.origens || []);
    setMemValMin(m.valor_min ? String(m.valor_min) : '');
    setMemValMax(m.valor_max ? String(m.valor_max) : '');
    setDialogMembro(true);
  };

  const salvarMembro = async () => {
    if (!supabase || !equipeAtual) return;
    const payload = {
      equipe_id: equipeAtual.id,
      user_id: memUserId,
      ativo_fila: memAtivoFila,
      peso: Math.min(10, Math.max(1, Number(memPeso) || 1)),
      cota_diaria: memCota.trim() ? Math.max(1, Number(memCota)) : null,
      segmentos: memSegmentos,
      origens: memOrigens,
      valor_min: memValMin.trim() ? Number(memValMin) : null,
      valor_max: memValMax.trim() ? Number(memValMax) : null,
    };
    try {
      if (editMembroId) {
        const { error } = await supabase.from('equipe_membros').update(payload).eq('id', editMembroId);
        if (error) throw error;
        onToast('Configuração do consultor atualizada!', 'success');
      } else {
        const { error } = await supabase.from('equipe_membros').insert({ ...payload, ordem: membrosDaEquipe.length });
        if (error) throw error;
        onToast('Consultor adicionado à equipe!', 'success');
      }
      setDialogMembro(false);
      await onRecarregar();
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Erro ao salvar membro.', 'error');
    }
  };

  const alternarFilaMembro = async (m: EquipeMembro) => {
    if (!supabase) return;
    const { error } = await supabase.from('equipe_membros').update({ ativo_fila: !m.ativo_fila }).eq('id', m.id);
    if (error) return onToast(error.message, 'error');
    await onRecarregar();
  };

  const removerMembro = async (m: EquipeMembro) => {
    if (!supabase || !confirm('Remover este consultor da equipe?')) return;
    const { error } = await supabase.from('equipe_membros').delete().eq('id', m.id);
    if (error) return onToast(error.message, 'error');
    onToast('Consultor removido da equipe.', 'success');
    await onRecarregar();
  };

  /* ---------- CRUD Regras ---------- */
  const abrirNovaRegra = () => {
    setEditRegraId(null);
    setRegNome('');
    setRegEquipeId(equipeAtual?.id || equipes[0]?.id || '');
    setRegPrioridade(String(regras.length + 1));
    setRegOrigem('');
    setRegSegmento('');
    setRegValMin('');
    setRegValMax('');
    setRegAtiva(true);
    setDialogRegra(true);
  };

  const abrirEditarRegra = (r: DistribuicaoRegra) => {
    setEditRegraId(r.id);
    setRegNome(r.nome);
    setRegEquipeId(r.equipe_id);
    setRegPrioridade(String(r.prioridade));
    setRegOrigem(r.origem || '');
    setRegSegmento(r.segmento || '');
    setRegValMin(r.valor_min ? String(r.valor_min) : '');
    setRegValMax(r.valor_max ? String(r.valor_max) : '');
    setRegAtiva(r.ativa);
    setDialogRegra(true);
  };

  const salvarRegra = async () => {
    if (!supabase) return;
    if (!regNome.trim() || !regEquipeId) return onToast('Informe o nome da regra e a equipe de destino.', 'error');
    const payload = {
      nome: regNome.trim(),
      equipe_id: regEquipeId,
      prioridade: Number(regPrioridade) || 0,
      origem: regOrigem.trim() || null,
      segmento: regSegmento.trim() || null,
      valor_min: regValMin.trim() ? Number(regValMin) : null,
      valor_max: regValMax.trim() ? Number(regValMax) : null,
      ativa: regAtiva,
    };
    try {
      if (editRegraId) {
        const { error } = await supabase.from('distribuicao_regras').update(payload).eq('id', editRegraId);
        if (error) throw error;
        onToast('Regra atualizada!', 'success');
      } else {
        const { error } = await supabase.from('distribuicao_regras').insert(payload);
        if (error) throw error;
        onToast('Regra criada com sucesso!', 'success');
      }
      setDialogRegra(false);
      await onRecarregar();
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Erro ao salvar regra.', 'error');
    }
  };

  const excluirRegra = async (r: DistribuicaoRegra) => {
    if (!supabase || !confirm(`Excluir a regra "${r.nome}"?`)) return;
    const { error } = await supabase.from('distribuicao_regras').delete().eq('id', r.id);
    if (error) return onToast(error.message, 'error');
    onToast('Regra excluída.', 'success');
    await onRecarregar();
  };

  /* ---------- Ações SLA e Distribuição em Lote ---------- */
  const verificarSlaAgora = async () => {
    if (!supabase) return;
    setExecutandoAcao(true);
    try {
      const { data, error } = await supabase.rpc('redistribuir_leads_sla');
      if (error) throw error;
      const qtd = (data as { redistribuidos?: number } | null)?.redistribuidos ?? 0;
      onToast(
        qtd > 0 ? `${qtd} lead(s) com SLA vencido foram redistribuídos!` : 'Nenhum lead com SLA vencido no momento.',
        'success',
      );
      await onRecarregar();
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Erro ao executar verificação de SLA.', 'error');
    } finally {
      setExecutandoAcao(false);
    }
  };

  const distribuirSemDono = async () => {
    if (!supabase || leadsSemDono.length === 0) return;
    setExecutandoAcao(true);
    let okCount = 0;
    try {
      for (const l of leadsSemDono.slice(0, 50)) {
        const { data } = await supabase.rpc('distribuir_lead_automaticamente', {
          p_lead_id: l.id,
          p_tipo: 'automatica',
        });
        if ((data as { ok?: boolean } | null)?.ok) okCount++;
      }
      onToast(
        okCount > 0
          ? `${okCount} lead(s) sem responsável distribuídos automaticamente!`
          : 'Nenhum consultor disponível na fila/horário para distribuir os leads.',
        okCount > 0 ? 'success' : 'error',
      );
      await onRecarregar();
    } finally {
      setExecutandoAcao(false);
    }
  };

  const toggleChipArray = (lista: string[], item: string, setter: (v: string[]) => void) => {
    setter(lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);
  };

  const jaNaEquipeIds = new Set(membrosDaEquipe.map((m) => m.user_id));

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2} mb={2.5}>
        <Box>
          <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, color: '#1F1F1F' }}>
            Distribuição Automática de Leads
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Configure equipes, escolha a estratégia de distribuição de cada equipe, defina regras de roteamento e acompanhe o SLA.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            size="small"
            variant="outlined"
            startIcon={<TimerIcon />}
            disabled={executandoAcao}
            onClick={verificarSlaAgora}
            sx={{ bgcolor: '#fff' }}
          >
            Verificar SLA agora
          </Button>
          {leadsSemDono.length > 0 && (
            <Button
              size="small"
              variant="contained"
              color="secondary"
              startIcon={<AutoFixHighIcon />}
              disabled={executandoAcao}
              onClick={distribuirSemDono}
            >
              Distribuir {leadsSemDono.length} sem dono
            </Button>
          )}
        </Stack>
      </Stack>

      <Paper variant="outlined" sx={{ borderRadius: 2.5, bgcolor: '#fff', mb: 2.5 }}>
        <Tabs value={subAba} onChange={(_, v) => setSubAba(v)} sx={{ px: 2, borderBottom: `1px solid ${M3.outlineVariant}` }}>
          <Tab icon={<GroupsIcon fontSize="small" />} iconPosition="start" label={`Equipes & Estratégias (${equipes.length})`} />
          <Tab icon={<AltRouteIcon fontSize="small" />} iconPosition="start" label={`Regras de Entrada (${regras.length})`} />
          <Tab icon={<HistoryIcon fontSize="small" />} iconPosition="start" label={`Auditoria & Logs (${logs.length})`} />
        </Tabs>

        <Box sx={{ p: 2.5 }}>
          {/* ================= SUB-ABA 0: EQUIPES & ESTRATÉGIAS ================= */}
          {subAba === 0 && (
            <Grid container spacing={2.5}>
              {/* Lista de Equipes à esquerda */}
              <Grid item xs={12} md={4}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    Equipes Comerciais
                  </Typography>
                  <Button size="small" startIcon={<AddIcon />} onClick={abrirNovaEquipe}>
                    Nova equipe
                  </Button>
                </Stack>

                <Stack spacing={1.25}>
                  {equipes.length === 0 ? (
                    <Alert severity="info">Crie sua primeira equipe para iniciar a distribuição automática.</Alert>
                  ) : (
                    equipes.map((eq) => {
                      const sel = eq.id === equipeAtual?.id;
                      const est = ESTRATEGIA_META[eq.estrategia];
                      const qtdMembros = membros.filter((m) => m.equipe_id === eq.id).length;
                      return (
                        <Paper
                          key={eq.id}
                          variant="outlined"
                          onClick={() => setEquipeSelId(eq.id)}
                          sx={{
                            p: 1.75,
                            borderRadius: 2,
                            cursor: 'pointer',
                            borderColor: sel ? '#0B57D0' : M3.outlineVariant,
                            bgcolor: sel ? '#F4F8FF' : '#fff',
                            opacity: eq.ativa ? 1 : 0.65,
                            transition: 'all 140ms ease',
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                            <Box minWidth={0}>
                              <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                                <Typography variant="subtitle2" fontWeight={700} noWrap>
                                  {eq.nome}
                                </Typography>
                                {eq.padrao && (
                                  <Chip
                                    icon={<StarIcon sx={{ fontSize: 13 }} />}
                                    label="Padrão"
                                    size="small"
                                    sx={{ height: 20, fontSize: 10.5, fontWeight: 700, bgcolor: '#FEF3C7', color: '#B45309' }}
                                  />
                                )}
                              </Stack>
                              <Chip
                                size="small"
                                label={est.label}
                                sx={{ mt: 0.75, height: 21, fontSize: 11, fontWeight: 700, bgcolor: est.bg, color: est.color }}
                              />
                              <Typography variant="caption" color="text.secondary" display="block" mt={0.75}>
                                {qtdMembros} consultor(es) · {eq.sla_ativo ? `SLA ${eq.sla_minutos}min` : 'SLA desativado'}
                              </Typography>
                            </Box>
                            <Stack direction="row">
                              <IconButton size="small" onClick={(ev) => { ev.stopPropagation(); abrirEditarEquipe(eq); }}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                              <IconButton size="small" color="error" onClick={(ev) => { ev.stopPropagation(); excluirEquipe(eq); }}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Stack>
                          </Stack>
                        </Paper>
                      );
                    })
                  )}
                </Stack>
              </Grid>

              {/* Detalhe e Membros da Equipe Selecionada */}
              <Grid item xs={12} md={8}>
                {!equipeAtual ? (
                  <Alert severity="info">Selecione uma equipe à esquerda para configurar seus consultores e fila.</Alert>
                ) : (
                  <Box>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: M3.surfaceContainer, mb: 2 }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5}>
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                            <Typography variant="subtitle1" fontWeight={700}>
                              {equipeAtual.nome}
                            </Typography>
                            <Chip
                              size="small"
                              label={equipeAtual.ativa ? 'Ativa' : 'Inativa'}
                              color={equipeAtual.ativa ? 'success' : 'default'}
                            />
                            {equipeAtual.sla_ativo && (
                              <Chip
                                size="small"
                                icon={<TimerIcon sx={{ fontSize: 14 }} />}
                                label={`SLA: ${equipeAtual.sla_minutos} min (máx ${equipeAtual.sla_max_redistribuicoes}x)`}
                                sx={{ bgcolor: '#FEF3C7', color: '#B45309', fontWeight: 700 }}
                              />
                            )}
                          </Stack>
                          <Typography variant="body2" color="text.secondary" mt={0.5}>
                            <strong>Estratégia:</strong> {ESTRATEGIA_META[equipeAtual.estrategia].label} — {ESTRATEGIA_META[equipeAtual.estrategia].resumo}
                          </Typography>
                        </Box>
                        <Button variant="contained" size="small" startIcon={<PersonAddIcon />} onClick={abrirNovoMembro} sx={{ flexShrink: 0 }}>
                          Adicionar consultor
                        </Button>
                      </Stack>
                    </Paper>

                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow sx={{ bgcolor: M3.surfaceContainer }}>
                            <TableCell sx={{ fontWeight: 700 }}>Consultor</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Fila</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Parâmetros ({equipeAtual.estrategia})</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Carga / Último</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>Ações</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {membrosDaEquipe.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                Nenhum consultor nesta equipe. Clique em &quot;Adicionar consultor&quot; para montar a fila.
                              </TableCell>
                            </TableRow>
                          ) : (
                            membrosDaEquipe.map((m) => {
                              const u = usuariosMap.get(m.user_id);
                              const emHorario = u ? perfilEmHorarioAgora(u) : false;
                              const carga = cargaPorUsuario.get(m.user_id) || 0;
                              return (
                                <TableRow key={m.id} hover>
                                  <TableCell>
                                    <Stack direction="row" spacing={1.25} alignItems="center">
                                      <Avatar sx={{ width: 30, height: 30, bgcolor: NAVY, color: GOLD, fontSize: 12, fontWeight: 700 }}>
                                        {iniciais(u?.nome)}
                                      </Avatar>
                                      <Box>
                                        <Typography variant="body2" fontWeight={700}>
                                          {u?.nome || 'Usuário removido'}
                                        </Typography>
                                        <Typography variant="caption" color={emHorario ? 'success.main' : 'text.secondary'}>
                                          {emHorario ? 'Em horário de plantão' : 'Fora do turno / pausado global'}
                                        </Typography>
                                      </Box>
                                    </Stack>
                                  </TableCell>
                                  <TableCell>
                                    <Chip
                                      size="small"
                                      clickable
                                      icon={m.ativo_fila ? <PlayArrowIcon sx={{ fontSize: 14 }} /> : <PauseIcon sx={{ fontSize: 14 }} />}
                                      label={m.ativo_fila ? 'Recebendo' : 'Pausado'}
                                      onClick={() => alternarFilaMembro(m)}
                                      sx={{
                                        fontWeight: 700,
                                        fontSize: 11,
                                        bgcolor: m.ativo_fila ? '#DCFCE7' : '#FEF3C7',
                                        color: m.ativo_fila ? '#15803D' : '#B45309',
                                      }}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                                      {equipeAtual.estrategia === 'peso_cota' && (
                                        <Chip size="small" label={`Peso ${m.peso}`} sx={{ height: 20, fontSize: 11 }} />
                                      )}
                                      {m.cota_diaria && (
                                        <Chip size="small" label={`Cota ${m.cota_diaria}/dia`} sx={{ height: 20, fontSize: 11 }} />
                                      )}
                                      {equipeAtual.estrategia === 'segmento' && m.segmentos?.map((s) => (
                                        <Chip key={s} size="small" label={s} color="primary" variant="outlined" sx={{ height: 20, fontSize: 11 }} />
                                      ))}
                                      {equipeAtual.estrategia === 'segmento' && (m.valor_min || m.valor_max) && (
                                        <Chip
                                          size="small"
                                          label={`${m.valor_min ? brl(m.valor_min) : '0'} – ${m.valor_max ? brl(m.valor_max) : '∞'}`}
                                          sx={{ height: 20, fontSize: 11 }}
                                        />
                                      )}
                                      {equipeAtual.estrategia !== 'peso_cota' && equipeAtual.estrategia !== 'segmento' && !m.cota_diaria && (
                                        <Typography variant="caption" color="text.secondary">
                                          Padrão da equipe
                                        </Typography>
                                      )}
                                    </Stack>
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="caption" fontWeight={700} display="block">
                                      {carga} lead(s)
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {m.ultimo_lead_em ? `Último ${tempoRelativo(m.ultimo_lead_em)}` : 'Nunca recebeu'}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right">
                                    <Tooltip title="Editar parâmetros na equipe">
                                      <IconButton size="small" onClick={() => abrirEditarMembro(m)}>
                                        <EditIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Remover da equipe">
                                      <IconButton size="small" color="error" onClick={() => removerMembro(m)}>
                                        <DeleteIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  </TableCell>
                                </TableRow>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}
              </Grid>
            </Grid>
          )}

          {/* ================= SUB-ABA 1: REGRAS DE ROTEAMENTO ================= */}
          {subAba === 1 && (
            <Box>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} mb={2}>
                <Typography variant="body2" color="text.secondary">
                  Quando um lead entra pelo site, as regras abaixo são avaliadas em ordem de prioridade para escolher a <strong>Equipe</strong>. Se nenhuma regra casar, o lead vai para a equipe marcada como <strong>Padrão</strong>.
                </Typography>
                <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={abrirNovaRegra} sx={{ flexShrink: 0 }}>
                  Nova regra
                </Button>
              </Stack>

              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: M3.surfaceContainer }}>
                      <TableCell sx={{ fontWeight: 700, width: 80 }}>Prior.</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Regra</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Condições</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Equipe de destino</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Ações</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {regras.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                          Nenhuma regra personalizada. Todos os leads irão para a equipe padrão.
                        </TableCell>
                      </TableRow>
                    ) : (
                      regras.map((r) => {
                        const eq = equipesMap.get(r.equipe_id);
                        return (
                          <TableRow key={r.id} hover>
                            <TableCell>
                              <Chip size="small" label={`#${r.prioridade}`} sx={{ fontWeight: 700 }} />
                            </TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>{r.nome}</TableCell>
                            <TableCell>
                              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                                {r.origem && <Chip size="small" label={`Origem: ${r.origem}`} variant="outlined" />}
                                {r.segmento && <Chip size="small" label={`Segmento: ${r.segmento}`} variant="outlined" />}
                                {(r.valor_min || r.valor_max) && (
                                  <Chip
                                    size="small"
                                    variant="outlined"
                                    label={`Crédito: ${r.valor_min ? brl(r.valor_min) : '0'} – ${r.valor_max ? brl(r.valor_max) : '∞'}`}
                                  />
                                )}
                                {!r.origem && !r.segmento && !r.valor_min && !r.valor_max && (
                                  <Typography variant="caption" color="text.secondary">Qualquer lead</Typography>
                                )}
                              </Stack>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>
                                {eq?.nome || 'Equipe removida'}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip size="small" label={r.ativa ? 'Ativa' : 'Inativa'} color={r.ativa ? 'success' : 'default'} />
                            </TableCell>
                            <TableCell align="right">
                              <IconButton size="small" onClick={() => abrirEditarRegra(r)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                              <IconButton size="small" color="error" onClick={() => excluirRegra(r)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* ================= SUB-ABA 2: AUDITORIA & LOGS ================= */}
          {subAba === 2 && (
            <Box>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} mb={2}>
                <Typography variant="body2" color="text.secondary">
                  Registro completo de cada distribuição automática, reatribuição manual e redistribuição por SLA expirado.
                </Typography>
                <TextField
                  select
                  size="small"
                  label="Filtrar tipo"
                  value={filtroTipoLog}
                  onChange={(e) => setFiltroTipoLog(e.target.value as 'todos' | LeadDistribuicaoLog['tipo'])}
                  sx={{ minWidth: 190 }}
                >
                  <MenuItem value="todos">Todos os tipos</MenuItem>
                  <MenuItem value="automatica">Automática</MenuItem>
                  <MenuItem value="manual">Manual</MenuItem>
                  <MenuItem value="sla_redistribuicao">SLA Expirado</MenuItem>
                </TextField>
              </Stack>

              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: M3.surfaceContainer }}>
                      <TableCell sx={{ fontWeight: 700 }}>Data/Hora</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Tipo</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Lead</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Atribuição</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Motivo / Regra</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {logsFiltrados.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                          Nenhum evento de distribuição registrado ainda.
                        </TableCell>
                      </TableRow>
                    ) : (
                      logsFiltrados.map((lg) => {
                        const meta = TIPO_LOG_META[lg.tipo];
                        const leadObj = leadsMap.get(lg.lead_id);
                        const deUser = lg.de_user_id ? usuariosMap.get(lg.de_user_id)?.nome : null;
                        const paraUser = lg.para_user_id ? usuariosMap.get(lg.para_user_id)?.nome : '—';
                        return (
                          <TableRow key={lg.id} hover>
                            <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                              {fmtData(lg.created_at)}
                            </TableCell>
                            <TableCell>
                              <Chip size="small" label={meta.label} sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, fontSize: 11 }} />
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              {leadObj?.nome || lg.lead_id.slice(0, 8)}
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>
                                {deUser ? `${deUser} → ${paraUser}` : paraUser}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="caption" color="text.secondary">
                                {lg.motivo}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Box>
      </Paper>

      {/* Dialog Equipe */}
      <Dialog open={dialogEquipe} onClose={() => setDialogEquipe(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
          {editEquipeId ? 'Editar Equipe' : 'Nova Equipe Comercial'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField label="Nome da equipe" size="small" fullWidth required value={eqNome} onChange={(e) => setEqNome(e.target.value)} />
            <TextField label="Descrição" size="small" fullWidth value={eqDesc} onChange={(e) => setEqDesc(e.target.value)} />
            <TextField
              select
              label="Estratégia de distribuição desta equipe"
              size="small"
              fullWidth
              value={eqEstrategia}
              onChange={(e) => setEqEstrategia(e.target.value as EstrategiaDistribuicao)}
              helperText={ESTRATEGIA_META[eqEstrategia].resumo}
            >
              {(Object.keys(ESTRATEGIA_META) as EstrategiaDistribuicao[]).map((k) => (
                <MenuItem key={k} value={k}>
                  {ESTRATEGIA_META[k].label}
                </MenuItem>
              ))}
            </TextField>

            <Stack direction="row" spacing={2}>
              <FormControlLabel control={<Switch checked={eqAtiva} onChange={(e) => setEqAtiva(e.target.checked)} />} label="Equipe ativa" />
              <FormControlLabel control={<Switch checked={eqPadrao} onChange={(e) => setEqPadrao(e.target.checked)} />} label="Equipe padrão (fallback)" />
            </Stack>

            <Divider />

            <FormControlLabel
              control={<Switch checked={eqSlaAtivo} onChange={(e) => setEqSlaAtivo(e.target.checked)} />}
              label="Ativar redistribuição automática por SLA (tempo sem primeiro contato)"
            />
            {eqSlaAtivo && (
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <TextField
                    label="SLA (minutos)"
                    type="number"
                    size="small"
                    fullWidth
                    value={eqSlaMin}
                    onChange={(e) => setEqSlaMin(e.target.value)}
                    helperText="Ex: 15, 30 ou 60 min"
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    label="Máx. redistribuições"
                    type="number"
                    size="small"
                    fullWidth
                    value={eqSlaMax}
                    onChange={(e) => setEqSlaMax(e.target.value)}
                    helperText="Limite de repasses por lead"
                  />
                </Grid>
              </Grid>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialogEquipe(false)} color="inherit">Cancelar</Button>
          <Button variant="contained" onClick={salvarEquipe}>Salvar equipe</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Membro da Equipe */}
      <Dialog open={dialogMembro} onClose={() => setDialogMembro(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
          {editMembroId ? 'Configurar Consultor na Equipe' : 'Adicionar Consultor à Equipe'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              select
              label="Consultor / Usuário"
              size="small"
              fullWidth
              disabled={Boolean(editMembroId)}
              value={memUserId}
              onChange={(e) => setMemUserId(e.target.value)}
            >
              {usuarios
                .filter((u) => u.ativo && (Boolean(editMembroId) || !jaNaEquipeIds.has(u.id)))
                .map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.nome} ({u.email})
                  </MenuItem>
                ))}
            </TextField>

            <FormControlLabel
              control={<Switch checked={memAtivoFila} onChange={(e) => setMemAtivoFila(e.target.checked)} />}
              label="Ativo na fila desta equipe"
            />

            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  label="Peso no rodízio (1 a 10)"
                  type="number"
                  size="small"
                  fullWidth
                  inputProps={{ min: 1, max: 10 }}
                  value={memPeso}
                  onChange={(e) => setMemPeso(e.target.value)}
                  helperText="Usado na estratégia Peso/Cota"
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Cota diária (opcional)"
                  type="number"
                  size="small"
                  fullWidth
                  placeholder="Ilimitado"
                  value={memCota}
                  onChange={(e) => setMemCota(e.target.value)}
                  helperText="Máx. leads recebidos por dia"
                />
              </Grid>
            </Grid>

            {equipeAtual?.estrategia === 'segmento' && (
              <>
                <Divider />
                <Typography variant="subtitle2" fontWeight={700}>
                  Especialidade (estratégia por Segmento)
                </Typography>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" mb={0.75}>
                    Segmentos atendidos (deixe vazio para qualquer segmento)
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    {SEGMENTOS_PADRAO.map((seg) => (
                      <Chip
                        key={seg}
                        label={seg}
                        size="small"
                        clickable
                        color={memSegmentos.includes(seg) ? 'primary' : 'default'}
                        variant={memSegmentos.includes(seg) ? 'filled' : 'outlined'}
                        onClick={() => toggleChipArray(memSegmentos, seg, setMemSegmentos)}
                      />
                    ))}
                  </Stack>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" mb={0.75}>
                    Origens atendidas (deixe vazio para qualquer origem)
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    {ORIGENS_LEAD.map((org) => (
                      <Chip
                        key={org}
                        label={org}
                        size="small"
                        clickable
                        color={memOrigens.includes(org) ? 'primary' : 'default'}
                        variant={memOrigens.includes(org) ? 'filled' : 'outlined'}
                        onClick={() => toggleChipArray(memOrigens, org, setMemOrigens)}
                      />
                    ))}
                  </Stack>
                </Box>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      label="Crédito mínimo (R$)"
                      type="number"
                      size="small"
                      fullWidth
                      placeholder="Sem mínimo"
                      value={memValMin}
                      onChange={(e) => setMemValMin(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="Crédito máximo (R$)"
                      type="number"
                      size="small"
                      fullWidth
                      placeholder="Sem máximo"
                      value={memValMax}
                      onChange={(e) => setMemValMax(e.target.value)}
                    />
                  </Grid>
                </Grid>
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialogMembro(false)} color="inherit">Cancelar</Button>
          <Button variant="contained" onClick={salvarMembro}>Salvar consultor</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Regra de Roteamento */}
      <Dialog open={dialogRegra} onClose={() => setDialogRegra(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
          {editRegraId ? 'Editar Regra de Roteamento' : 'Nova Regra de Roteamento'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              label="Nome da regra"
              size="small"
              fullWidth
              required
              placeholder="Ex: Imóveis acima de R$ 500k → Equipe High Ticket"
              value={regNome}
              onChange={(e) => setRegNome(e.target.value)}
            />
            <Grid container spacing={2}>
              <Grid item xs={8}>
                <TextField
                  select
                  label="Equipe de destino"
                  size="small"
                  fullWidth
                  required
                  value={regEquipeId}
                  onChange={(e) => setRegEquipeId(e.target.value)}
                >
                  {equipes.map((e) => (
                    <MenuItem key={e.id} value={e.id}>
                      {e.nome} ({ESTRATEGIA_META[e.estrategia].label})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={4}>
                <TextField
                  label="Prioridade"
                  type="number"
                  size="small"
                  fullWidth
                  value={regPrioridade}
                  onChange={(e) => setRegPrioridade(e.target.value)}
                  helperText="Menor = 1º"
                />
              </Grid>
            </Grid>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField select label="Origem (opcional)" size="small" fullWidth value={regOrigem} onChange={(e) => setRegOrigem(e.target.value)}>
                  <MenuItem value="">Qualquer origem</MenuItem>
                  {ORIGENS_LEAD.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={6}>
                <TextField select label="Segmento (opcional)" size="small" fullWidth value={regSegmento} onChange={(e) => setRegSegmento(e.target.value)}>
                  <MenuItem value="">Qualquer segmento</MenuItem>
                  {SEGMENTOS_PADRAO.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </TextField>
              </Grid>
            </Grid>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField label="Valor mínimo (R$)" type="number" size="small" fullWidth placeholder="Sem mínimo" value={regValMin} onChange={(e) => setRegValMin(e.target.value)} />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Valor máximo (R$)" type="number" size="small" fullWidth placeholder="Sem máximo" value={regValMax} onChange={(e) => setRegValMax(e.target.value)} />
              </Grid>
            </Grid>
            <FormControlLabel control={<Switch checked={regAtiva} onChange={(e) => setRegAtiva(e.target.checked)} />} label="Regra ativa" />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialogRegra(false)} color="inherit">Cancelar</Button>
          <Button variant="contained" onClick={salvarRegra}>Salvar regra</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

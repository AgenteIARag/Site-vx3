import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  FormControlLabel, Grid, IconButton, MenuItem, Paper, Stack, Switch, TextField, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import SaveIcon from '@mui/icons-material/Save';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import ViewKanbanIcon from '@mui/icons-material/ViewKanban';
import { supabase } from './supabase';
import { GOLD, NAVY } from './Layout';
import {
  CORES_ETAPAS, ETAPAS_PADRAO_TEMPLATE, Funil, FunilEtapa, LeadRow, TIPO_ETAPA_META, TipoEtapa,
} from './funilTypes';

interface Props {
  funis: Funil[];
  etapas: FunilEtapa[];
  leads: LeadRow[];
  funilSelecionadoId: string;
  onSelecionarFunil: (id: string) => void;
  onIrParaKanban: () => void;
  onRecarregarTudo: () => Promise<void>;
  onToast: (msg: string, tipo?: 'success' | 'error') => void;
}

export default function FunilConfig({
  funis, etapas, leads, funilSelecionadoId, onSelecionarFunil, onIrParaKanban, onRecarregarTudo, onToast,
}: Props) {
  const funilAtual = funis.find((f) => f.id === funilSelecionadoId) || funis[0] || null;

  const [nomeFunil, setNomeFunil] = useState('');
  const [descFunil, setDescFunil] = useState('');
  const [etapasEdit, setEtapasEdit] = useState<FunilEtapa[]>([]);
  const [salvando, setSalvando] = useState(false);

  // Modal Novo Funil
  const [modalNovo, setModalNovo] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [novaDesc, setNovaDesc] = useState('');
  const [usarTemplate, setUsarTemplate] = useState(true);
  const [criandoFunil, setCriandoFunil] = useState(false);

  useEffect(() => {
    if (!funilAtual) {
      setNomeFunil('');
      setDescFunil('');
      setEtapasEdit([]);
      return;
    }
    setNomeFunil(funilAtual.nome);
    setDescFunil(funilAtual.descricao || '');
    const lista = etapas
      .filter((e) => e.funil_id === funilAtual.id)
      .sort((a, b) => a.ordem - b.ordem);
    setEtapasEdit(lista);
  }, [funilAtual?.id, funilAtual?.nome, funilAtual?.descricao, etapas]);

  const criarFunil = async () => {
    if (!supabase || !novoNome.trim()) return;
    setCriandoFunil(true);
    try {
      const ehPrimeiro = funis.length === 0;
      const { data: novoFunil, error } = await supabase
        .from('funis')
        .insert({
          nome: novoNome.trim(),
          descricao: novaDesc.trim(),
          padrao: ehPrimeiro,
          ordem: funis.length,
        })
        .select()
        .single();
      if (error || !novoFunil) throw error || new Error('Falha ao criar funil');

      const etapasIniciais = usarTemplate
        ? ETAPAS_PADRAO_TEMPLATE.map((et, i) => ({ ...et, funil_id: novoFunil.id, ordem: i }))
        : [
            { funil_id: novoFunil.id, nome: 'Novo Lead', cor: '#0B1F3A', ordem: 0, tipo: 'ativo' as TipoEtapa, mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: false, limite_wip: null },
            { funil_id: novoFunil.id, nome: 'Fechado', cor: '#16A34A', ordem: 1, tipo: 'ganho' as TipoEtapa, mostrar_contagem: true, mostrar_total_valor: true, mostrar_total_parcelas: false, limite_wip: null },
          ];

      const { error: eEt } = await supabase.from('funil_etapas').insert(etapasIniciais);
      if (eEt) throw eEt;

      setNovoNome('');
      setNovaDesc('');
      setModalNovo(false);
      await onRecarregarTudo();
      onSelecionarFunil(novoFunil.id);
      onToast(`Funil "${novoFunil.nome}" criado com sucesso!`, 'success');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao criar funil.';
      onToast(m, 'error');
    } finally {
      setCriandoFunil(false);
    }
  };

  const definirComoPadrao = async (funil: Funil) => {
    if (!supabase || funil.padrao) return;
    setSalvando(true);
    try {
      await supabase.from('funis').update({ padrao: false }).neq('id', funil.id);
      const { error } = await supabase.from('funis').update({ padrao: true }).eq('id', funil.id);
      if (error) throw error;
      await onRecarregarTudo();
      onToast(`"${funil.nome}" agora é o funil padrão para novos leads do site.`, 'success');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao definir funil padrão.';
      onToast(m, 'error');
    } finally {
      setSalvando(false);
    }
  };

  const excluirFunil = async (funil: Funil) => {
    if (!supabase) return;
    if (funis.length <= 1) {
      onToast('Mantenha pelo menos um funil ativo.', 'error');
      return;
    }
    const qtdLeads = leads.filter((l) => l.funil_id === funil.id).length;
    const aviso = qtdLeads > 0
      ? `Este funil possui ${qtdLeads} lead(s). Eles ficarão sem funil até serem realocados. Deseja excluir "${funil.nome}"?`
      : `Deseja excluir o funil "${funil.nome}" e todas as suas colunas?`;
    if (!confirm(aviso)) return;

    setSalvando(true);
    try {
      const { error } = await supabase.from('funis').delete().eq('id', funil.id);
      if (error) throw error;
      await onRecarregarTudo();
      const proximo = funis.find((f) => f.id !== funil.id);
      if (proximo) onSelecionarFunil(proximo.id);
      onToast('Funil excluído.', 'success');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao excluir funil.';
      onToast(m, 'error');
    } finally {
      setSalvando(false);
    }
  };

  const adicionarColuna = () => {
    if (!funilAtual) return;
    const nova: FunilEtapa = {
      id: `temp_${crypto.randomUUID()}`,
      funil_id: funilAtual.id,
      nome: `Nova Etapa ${etapasEdit.length + 1}`,
      cor: CORES_ETAPAS[etapasEdit.length % CORES_ETAPAS.length],
      ordem: etapasEdit.length,
      tipo: 'ativo',
      mostrar_contagem: true,
      mostrar_total_valor: true,
      mostrar_total_parcelas: false,
      limite_wip: null,
    };
    setEtapasEdit((prev) => [...prev, nova]);
  };

  const atualizarEtapaLocal = (id: string, patch: Partial<FunilEtapa>) => {
    setEtapasEdit((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const moverEtapa = (idx: number, dir: -1 | 1) => {
    const alvo = idx + dir;
    if (alvo < 0 || alvo >= etapasEdit.length) return;
    setEtapasEdit((prev) => {
      const copia = [...prev];
      const [item] = copia.splice(idx, 1);
      copia.splice(alvo, 0, item);
      return copia.map((et, i) => ({ ...et, ordem: i }));
    });
  };

  const removerEtapa = async (etapa: FunilEtapa) => {
    if (etapasEdit.length <= 1) {
      onToast('O funil precisa ter pelo menos 1 coluna.', 'error');
      return;
    }
    if (etapa.id.startsWith('temp_')) {
      setEtapasEdit((prev) => prev.filter((e) => e.id !== etapa.id).map((e, i) => ({ ...e, ordem: i })));
      return;
    }
    const qtdLeads = leads.filter((l) => l.etapa_id === etapa.id).length;
    const outraEtapa = etapasEdit.find((e) => e.id !== etapa.id && !e.id.startsWith('temp_'));
    if (qtdLeads > 0 && !confirm(`A coluna "${etapa.nome}" tem ${qtdLeads} lead(s). Eles serão movidos para "${outraEtapa?.nome || 'a primeira coluna'}". Continuar?`)) {
      return;
    }
    if (!supabase) return;
    setSalvando(true);
    try {
      if (qtdLeads > 0 && outraEtapa) {
        await supabase.from('leads').update({ etapa_id: outraEtapa.id }).eq('etapa_id', etapa.id);
      }
      const { error } = await supabase.from('funil_etapas').delete().eq('id', etapa.id);
      if (error) throw error;
      await onRecarregarTudo();
      onToast(`Coluna "${etapa.nome}" removida.`, 'success');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao remover coluna.';
      onToast(m, 'error');
    } finally {
      setSalvando(false);
    }
  };

  const salvarFunilEColunas = async () => {
    if (!supabase || !funilAtual) return;
    if (!nomeFunil.trim()) {
      onToast('Informe o nome do funil.', 'error');
      return;
    }
    setSalvando(true);
    try {
      // 1. Atualiza dados do funil
      const { error: eFunil } = await supabase
        .from('funis')
        .update({ nome: nomeFunil.trim(), descricao: descFunil.trim() })
        .eq('id', funilAtual.id);
      if (eFunil) throw eFunil;

      // 2. Separa etapas novas vs existentes
      const novas = etapasEdit
        .map((et, idx) => ({ ...et, ordem: idx }))
        .filter((et) => et.id.startsWith('temp_'))
        .map(({ id: _id, created_at: _c, ...rest }) => ({
          ...rest,
          nome: rest.nome.trim() || 'Sem nome',
          limite_wip: rest.limite_wip ? Number(rest.limite_wip) : null,
        }));

      const existentes = etapasEdit
        .map((et, idx) => ({ ...et, ordem: idx }))
        .filter((et) => !et.id.startsWith('temp_'));

      if (novas.length > 0) {
        const { error: eIns } = await supabase.from('funil_etapas').insert(novas);
        if (eIns) throw eIns;
      }

      for (const et of existentes) {
        const { error: eUpd } = await supabase
          .from('funil_etapas')
          .update({
            nome: et.nome.trim() || 'Sem nome',
            cor: et.cor,
            ordem: et.ordem,
            tipo: et.tipo,
            mostrar_contagem: et.mostrar_contagem,
            mostrar_total_valor: et.mostrar_total_valor,
            mostrar_total_parcelas: et.mostrar_total_parcelas,
            limite_wip: et.limite_wip ? Number(et.limite_wip) : null,
          })
          .eq('id', et.id);
        if (eUpd) throw eUpd;
      }

      await onRecarregarTudo();
      onToast('Configurações do funil e colunas salvas com sucesso!', 'success');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao salvar configurações do funil.';
      onToast(m, 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={3}>
        <Box>
          <Typography variant="h6" fontWeight={800} color="primary">
            Configurações de Funis e Colunas
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Crie múltiplos funis de vendas, personalize etapas, cores, ordem, limites e quais totais cada coluna exibe no Kanban.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.25}>
          <Button variant="outlined" size="small" startIcon={<ViewKanbanIcon />} onClick={onIrParaKanban}>
            Abrir Kanban
          </Button>
          <Button variant="contained" color="primary" size="small" startIcon={<AddIcon />} onClick={() => setModalNovo(true)}>
            Novo Funil
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={3}>
        {/* Lista de Funis à esquerda */}
        <Grid item xs={12} md={4} lg={3.5}>
          <Typography variant="overline" fontWeight={800} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            Seus Funis ({funis.length})
          </Typography>
          <Stack spacing={1.25}>
            {funis.length === 0 ? (
              <Alert severity="info">
                Nenhum funil cadastrado ainda. Clique em <b>Novo Funil</b> ou execute a migration <code>004_funil_vendas.sql</code>.
              </Alert>
            ) : (
              funis.map((f) => {
                const ativo = f.id === funilAtual?.id;
                const qtdCol = etapas.filter((e) => e.funil_id === f.id).length;
                const qtdLeads = leads.filter((l) => l.funil_id === f.id).length;
                return (
                  <Paper
                    key={f.id}
                    variant="outlined"
                    onClick={() => onSelecionarFunil(f.id)}
                    sx={{
                      p: 2,
                      borderRadius: 2.5,
                      cursor: 'pointer',
                      borderColor: ativo ? NAVY : '#E2E8F0',
                      borderWidth: ativo ? 2 : 1,
                      bgcolor: ativo ? '#F8FAFC' : '#fff',
                      transition: 'all .15s',
                      '&:hover': { borderColor: NAVY },
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                      <Box minWidth={0}>
                        <Typography fontWeight={800} fontSize={14} color="primary" noWrap>
                          {f.nome}
                        </Typography>
                        {f.descricao && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
                            {f.descricao}
                          </Typography>
                        )}
                      </Box>
                      <Tooltip title={f.padrao ? 'Funil padrão para novos leads' : 'Definir como padrão'}>
                        <IconButton
                          size="small"
                          onClick={(ev) => { ev.stopPropagation(); definirComoPadrao(f); }}
                          sx={{ color: f.padrao ? GOLD : 'text.disabled', mt: -0.5 }}
                        >
                          {f.padrao ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                    </Stack>
                    <Stack direction="row" spacing={1} mt={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Chip size="small" label={`${qtdCol} colunas`} sx={{ height: 20, fontSize: 11 }} />
                      <Chip size="small" label={`${qtdLeads} leads`} sx={{ height: 20, fontSize: 11 }} />
                      {f.padrao && (
                        <Chip size="small" label="Padrão" sx={{ height: 20, fontSize: 10, fontWeight: 800, bgcolor: 'rgba(201,162,75,0.2)', color: NAVY }} />
                      )}
                    </Stack>
                  </Paper>
                );
              })
            )}
          </Stack>
        </Grid>

        {/* Editor do Funil e Colunas à direita */}
        <Grid item xs={12} md={8} lg={8.5}>
          {!funilAtual ? (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
              <Typography color="text.secondary">Selecione ou crie um funil para configurar suas colunas.</Typography>
            </Paper>
          ) : (
            <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
              {/* Dados gerais do Funil */}
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} mb={2.5}>
                <Typography variant="subtitle1" fontWeight={800} color="primary">
                  Detalhes do Funil
                </Typography>
                <Stack direction="row" spacing={1}>
                  {!funilAtual.padrao && (
                    <Button size="small" variant="outlined" startIcon={<StarBorderIcon />} onClick={() => definirComoPadrao(funilAtual)} disabled={salvando}>
                      Tornar padrão
                    </Button>
                  )}
                  {funis.length > 1 && (
                    <Button size="small" color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={() => excluirFunil(funilAtual)} disabled={salvando}>
                      Excluir funil
                    </Button>
                  )}
                </Stack>
              </Stack>

              <Grid container spacing={2} mb={3}>
                <Grid item xs={12} sm={5}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Nome do Funil"
                    value={nomeFunil}
                    onChange={(e) => setNomeFunil(e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={7}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Descrição (opcional)"
                    value={descFunil}
                    onChange={(e) => setDescFunil(e.target.value)}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ mb: 3 }} />

              {/* Colunas do Kanban */}
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={800} color="primary">
                    Colunas do Kanban ({etapasEdit.length})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Defina a ordem, cor, tipo da etapa e quais totais aparecem no cabeçalho de cada coluna.
                  </Typography>
                </Box>
                <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={adicionarColuna}>
                  Adicionar coluna
                </Button>
              </Stack>

              <Stack spacing={2}>
                {etapasEdit.map((et, idx) => {
                  const qtdLeads = leads.filter((l) => l.etapa_id === et.id).length;
                  return (
                    <Paper
                      key={et.id}
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        borderLeft: `5px solid ${et.cor}`,
                        bgcolor: '#FAFBFD',
                      }}
                    >
                      <Grid container spacing={2} alignItems="center">
                        {/* Ordem + Nome + Tipo */}
                        <Grid item xs={12} sm={5}>
                          <TextField
                            fullWidth
                            size="small"
                            label={`Coluna #${idx + 1}`}
                            value={et.nome}
                            onChange={(e) => atualizarEtapaLocal(et.id, { nome: e.target.value })}
                          />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                          <TextField
                            select
                            fullWidth
                            size="small"
                            label="Tipo da etapa"
                            value={et.tipo}
                            onChange={(e) => atualizarEtapaLocal(et.id, { tipo: e.target.value as TipoEtapa })}
                          >
                            {(Object.keys(TIPO_ETAPA_META) as TipoEtapa[]).map((t) => (
                              <MenuItem key={t} value={t}>{TIPO_ETAPA_META[t].label}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid item xs={12} sm={3}>
                          <Stack direction="row" justifyContent="flex-end" spacing={0.5} alignItems="center">
                            <Chip size="small" label={`${qtdLeads} leads`} sx={{ height: 22, fontSize: 11, mr: 0.5 }} />
                            <Tooltip title="Mover para cima">
                              <span>
                                <IconButton size="small" disabled={idx === 0} onClick={() => moverEtapa(idx, -1)}>
                                  <ArrowUpwardIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                            <Tooltip title="Mover para baixo">
                              <span>
                                <IconButton size="small" disabled={idx === etapasEdit.length - 1} onClick={() => moverEtapa(idx, 1)}>
                                  <ArrowDownwardIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                            <Tooltip title="Remover coluna">
                              <IconButton size="small" color="error" onClick={() => removerEtapa(et)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </Grid>

                        {/* Seletor de cor */}
                        <Grid item xs={12} md={6}>
                          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                            <Typography variant="caption" color="text.secondary" fontWeight={600} mr={0.5}>
                              Cor:
                            </Typography>
                            {CORES_ETAPAS.map((cor) => (
                              <Box
                                key={cor}
                                onClick={() => atualizarEtapaLocal(et.id, { cor })}
                                sx={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: '50%',
                                  bgcolor: cor,
                                  cursor: 'pointer',
                                  border: et.cor === cor ? '2px solid #000' : '2px solid transparent',
                                  outline: et.cor === cor ? '2px solid #fff' : 'none',
                                  outlineOffset: -3,
                                }}
                              />
                            ))}
                            <input
                              type="color"
                              value={et.cor}
                              onChange={(e) => atualizarEtapaLocal(et.id, { cor: e.target.value })}
                              title="Escolher cor personalizada"
                              style={{ width: 26, height: 26, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                            />
                          </Stack>
                        </Grid>

                        {/* Limite WIP */}
                        <Grid item xs={12} md={6}>
                          <TextField
                            size="small"
                            type="number"
                            label="Limite WIP (máx. de leads — opcional)"
                            placeholder="Sem limite"
                            inputProps={{ min: 1, max: 500 }}
                            value={et.limite_wip ?? ''}
                            onChange={(e) => atualizarEtapaLocal(et.id, { limite_wip: e.target.value ? Number(e.target.value) : null })}
                            fullWidth
                          />
                        </Grid>

                        {/* Switches de Totais por Coluna */}
                        <Grid item xs={12}>
                          <Box sx={{ bgcolor: '#fff', border: '1px solid #E2E8F0', borderRadius: 2, px: 2, py: 1 }}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                              Totais exibidos no cabeçalho desta coluna:
                            </Typography>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.5, sm: 2.5 }}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    size="small"
                                    checked={et.mostrar_contagem}
                                    onChange={(e) => atualizarEtapaLocal(et.id, { mostrar_contagem: e.target.checked })}
                                  />
                                }
                                label={<Typography variant="caption" fontWeight={600}>Qtd. de leads</Typography>}
                              />
                              <FormControlLabel
                                control={
                                  <Switch
                                    size="small"
                                    checked={et.mostrar_total_valor}
                                    onChange={(e) => atualizarEtapaLocal(et.id, { mostrar_total_valor: e.target.checked })}
                                  />
                                }
                                label={<Typography variant="caption" fontWeight={600}>Soma das cartas (R$)</Typography>}
                              />
                              <FormControlLabel
                                control={
                                  <Switch
                                    size="small"
                                    checked={et.mostrar_total_parcelas}
                                    onChange={(e) => atualizarEtapaLocal(et.id, { mostrar_total_parcelas: e.target.checked })}
                                  />
                                }
                                label={<Typography variant="caption" fontWeight={600}>Soma das parcelas/mês</Typography>}
                              />
                            </Stack>
                          </Box>
                        </Grid>
                      </Grid>
                    </Paper>
                  );
                })}
              </Stack>

              <Stack direction="row" justifyContent="flex-end" mt={3}>
                <Button
                  variant="contained"
                  color="secondary"
                  startIcon={<SaveIcon />}
                  onClick={salvarFunilEColunas}
                  disabled={salvando}
                >
                  {salvando ? 'Salvando...' : 'Salvar Funil e Colunas'}
                </Button>
              </Stack>
            </Paper>
          )}
        </Grid>
      </Grid>

      {/* Modal Criar Novo Funil */}
      <Dialog open={modalNovo} onClose={() => setModalNovo(false)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={800}>Criar Novo Funil de Vendas</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              autoFocus
              fullWidth
              size="small"
              label="Nome do Funil"
              placeholder="Ex.: Cartas Contempladas, Imóveis VIP..."
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
            />
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="Descrição (opcional)"
              placeholder="Para qual perfil de cliente este funil será usado?"
              value={novaDesc}
              onChange={(e) => setNovaDesc(e.target.value)}
            />
            <FormControlLabel
              control={<Switch checked={usarTemplate} onChange={(e) => setUsarTemplate(e.target.checked)} />}
              label={<Typography variant="body2">Iniciar com as 6 etapas padrão de consórcios</Typography>}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setModalNovo(false)} color="inherit">Cancelar</Button>
          <Button variant="contained" onClick={criarFunil} disabled={criandoFunil || !novoNome.trim()}>
            {criandoFunil ? 'Criando...' : 'Criar Funil'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

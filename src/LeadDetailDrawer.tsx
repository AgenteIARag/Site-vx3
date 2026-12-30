import { useEffect, useState } from 'react';
import {
  Avatar, Box, Button, Chip, CircularProgress, Divider, Drawer, Grid, IconButton,
  MenuItem, Paper, Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import SendIcon from '@mui/icons-material/Send';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import EventIcon from '@mui/icons-material/Event';
import NoteAltIcon from '@mui/icons-material/NoteAlt';
import DescriptionIcon from '@mui/icons-material/Description';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { supabase } from './supabase';
import { brl } from './simulador';
import { GOLD, NAVY } from './Layout';
import { M3 } from './theme';
import {
  Funil, FunilEtapa, LeadAtividade, LeadRow, ORIGENS_LEAD, PRIORIDADE_META,
  PrioridadeLead, TipoAtividade, iniciais, linkWhatsAppLead, metaOrigem,
} from './funilTypes';
import { UserProfile } from './authTypes';

interface Props {
  lead: LeadRow | null;
  open: boolean;
  onClose: () => void;
  funis: Funil[];
  etapas: FunilEtapa[];
  nomeMarca: string;
  userEmail: string;
  usuarios?: UserProfile[];
  podeReatribuir?: boolean;
  podeExcluir?: boolean;
  onLeadAtualizado: (leadAtualizado: LeadRow) => void;
  onLeadExcluido: (leadId: string) => void;
  onToast: (msg: string, tipo?: 'success' | 'error') => void;
}

const fmtDataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const isoParaInputLocal = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const ATIVIDADE_META: Record<TipoAtividade, { label: string; color: string }> = {
  nota: { label: 'Nota', color: '#475569' },
  ligacao: { label: 'Ligação', color: '#2563EB' },
  whatsapp: { label: 'WhatsApp', color: '#16A34A' },
  proposta: { label: 'Proposta', color: '#C9A24B' },
  movimentacao: { label: 'Movimentação', color: '#7C3AED' },
};

export default function LeadDetailDrawer({
  lead, open, onClose, funis, etapas, nomeMarca, userEmail,
  usuarios = [], podeReatribuir = true, podeExcluir = true,
  onLeadAtualizado, onLeadExcluido, onToast,
}: Props) {
  const [funilId, setFunilId] = useState('');
  const [etapaId, setEtapaId] = useState('');
  const [prioridade, setPrioridade] = useState<PrioridadeLead>('media');
  const [responsavel, setResponsavel] = useState('');
  const [responsavelId, setResponsavelId] = useState('');
  const [origem, setOrigem] = useState('Simulador');
  const [proximoContato, setProximoContato] = useState('');
  const [valorNegocio, setValorNegocio] = useState('');
  const [motivoPerda, setMotivoPerda] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);

  // Atividades
  const [atividades, setAtividades] = useState<LeadAtividade[]>([]);
  const [loadingAtiv, setLoadingAtiv] = useState(false);
  const [tipoAtiv, setTipoAtiv] = useState<TipoAtividade>('nota');
  const [descAtiv, setDescAtiv] = useState('');
  const [enviandoAtiv, setEnviandoAtiv] = useState(false);

  useEffect(() => {
    if (!lead) return;
    setFunilId(lead.funil_id || funis[0]?.id || '');
    setEtapaId(lead.etapa_id || '');
    setPrioridade(lead.prioridade || 'media');
    setResponsavel(lead.responsavel || '');
    setResponsavelId(lead.responsavel_id || '');
    setOrigem(lead.origem || 'Simulador');
    setProximoContato(isoParaInputLocal(lead.proximo_contato));
    setValorNegocio(lead.valor_negocio ? String(lead.valor_negocio) : '');
    setMotivoPerda(lead.motivo_perda || '');
    setObservacoes(lead.observacoes || '');
    carregarAtividades(lead.id);
  }, [lead?.id]);

  const carregarAtividades = async (leadId: string) => {
    if (!supabase) return;
    setLoadingAtiv(true);
    try {
      const { data, error } = await supabase
        .from('lead_atividades')
        .select('*')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (!error && data) setAtividades(data as LeadAtividade[]);
    } catch {
      // ignora caso tabela ainda não exista
    } finally {
      setLoadingAtiv(false);
    }
  };

  if (!lead) return null;

  const etapasDoFunil = etapas
    .filter((e) => e.funil_id === funilId)
    .sort((a, b) => a.ordem - b.ordem);

  const etapaAtualObj = etapas.find((e) => e.id === etapaId);
  const sim = lead.simulacoes?.[0];

  const trocarFunil = (novoFunilId: string) => {
    setFunilId(novoFunilId);
    const primeiraEtapa = etapas
      .filter((e) => e.funil_id === novoFunilId)
      .sort((a, b) => a.ordem - b.ordem)[0];
    setEtapaId(primeiraEtapa?.id || '');
  };

  const salvarAlteracoes = async () => {
    if (!supabase) return;
    setSalvando(true);
    try {
      const consultorSelecionado = usuarios.find((u) => u.id === responsavelId);
      const nomeRespFinal = consultorSelecionado ? consultorSelecionado.nome : (responsavel.trim() || null);
      const mudouResponsavelId = podeReatribuir && responsavelId && responsavelId !== (lead.responsavel_id || '');

      const payload = {
        funil_id: funilId || null,
        etapa_id: etapaId || null,
        prioridade,
        responsavel: nomeRespFinal,
        responsavel_id: responsavelId || lead.responsavel_id || null,
        origem: origem.trim() || 'Simulador',
        proximo_contato: proximoContato ? new Date(proximoContato).toISOString() : null,
        valor_negocio: valorNegocio.trim() ? Number(valorNegocio) : null,
        motivo_perda: etapaAtualObj?.tipo === 'perdido' ? motivoPerda.trim() || null : null,
        observacoes: observacoes.trim() || null,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('leads').update(payload).eq('id', lead.id);
      if (error) throw error;

      // Se houve reatribuição de consultor, registra no log oficial de distribuição via RPC
      if (mudouResponsavelId) {
        await supabase.rpc('reatribuir_lead_manual', {
          p_lead_id: lead.id,
          p_novo_user_id: responsavelId,
          p_motivo: 'Reatribuição manual no detalhe do lead',
        });
        carregarAtividades(lead.id);
      }

      // Registra atividade automática se houve mudança de etapa
      if (lead.etapa_id !== etapaId && etapaAtualObj) {
        const etapaAnterior = etapas.find((e) => e.id === lead.etapa_id)?.nome || 'Sem etapa';
        await supabase.from('lead_atividades').insert({
          lead_id: lead.id,
          tipo: 'movimentacao',
          descricao: `Movido de "${etapaAnterior}" para "${etapaAtualObj.nome}"`,
          autor: userEmail,
        });
        carregarAtividades(lead.id);
      }

      onLeadAtualizado({ ...lead, ...payload });
      onToast('Dados do lead salvos!', 'success');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao salvar lead.';
      onToast(m, 'error');
    } finally {
      setSalvando(false);
    }
  };

  const adicionarAtividade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !descAtiv.trim()) return;
    setEnviandoAtiv(true);
    try {
      const { data, error } = await supabase
        .from('lead_atividades')
        .insert({
          lead_id: lead.id,
          tipo: tipoAtiv,
          descricao: descAtiv.trim(),
          autor: userEmail,
        })
        .select()
        .single();
      if (error) throw error;
      if (data) setAtividades((prev) => [data as LeadAtividade, ...prev]);
      setDescAtiv('');
      onToast('Atividade registrada!', 'success');
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'Erro ao registrar atividade.';
      onToast(m, 'error');
    } finally {
      setEnviandoAtiv(false);
    }
  };

  const excluir = async () => {
    if (!supabase || !confirm(`Excluir permanentemente o lead "${lead.nome}"?`)) return;
    const { error } = await supabase.from('leads').delete().eq('id', lead.id);
    if (error) {
      onToast('Erro ao excluir lead.', 'error');
      return;
    }
    onLeadExcluido(lead.id);
    onClose();
    onToast('Lead excluído.', 'success');
  };

  const iconeAtividade = (t: TipoAtividade) => {
    switch (t) {
      case 'whatsapp': return <WhatsAppIcon sx={{ fontSize: 16 }} />;
      case 'ligacao': return <PhoneIcon sx={{ fontSize: 16 }} />;
      case 'proposta': return <DescriptionIcon sx={{ fontSize: 16 }} />;
      case 'movimentacao': return <SwapHorizIcon sx={{ fontSize: 16 }} />;
      default: return <NoteAltIcon sx={{ fontSize: 16 }} />;
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 520 },
          bgcolor: M3.surface,
          borderTopLeftRadius: { sm: 14 },
          borderBottomLeftRadius: { sm: 14 },
          overflow: 'hidden',
        },
      }}
    >
      {/* Cabeçalho fixo */}
      <Box sx={{ bgcolor: NAVY, color: '#fff', px: 3, py: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <Stack direction="row" spacing={1.75} alignItems="center" minWidth={0}>
            <Avatar sx={{ bgcolor: GOLD, color: NAVY, fontWeight: 800, width: 44, height: 44 }}>
              {iniciais(lead.nome)}
            </Avatar>
            <Box minWidth={0}>
              <Typography variant="h6" fontWeight={800} noWrap>{lead.nome}</Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
                Entrada em {fmtDataHora(lead.created_at)}
              </Typography>
            </Box>
          </Stack>
          <IconButton onClick={onClose} sx={{ color: 'rgba(255,255,255,0.8)' }}>
            <CloseIcon />
          </IconButton>
        </Stack>

        {/* Contatos rápidos + TAG de Origem */}
        <Stack direction="row" flexWrap="wrap" gap={1.25} mt={2} alignItems="center">
          {(() => {
            const om = metaOrigem(lead.origem);
            return (
              <Chip
                size="small"
                label={`TAG: ${om.label}`}
                sx={{ bgcolor: om.bg, color: om.color, fontWeight: 800 }}
              />
            );
          })()}
          {lead.segmento_interesse && (
            <Chip
              size="small"
              label={`Interesse: ${lead.segmento_interesse}`}
              sx={{ bgcolor: 'rgba(201,162,75,0.22)', color: '#FDE68A', fontWeight: 700 }}
            />
          )}
          <Chip
            size="small"
            icon={<PhoneIcon sx={{ color: '#fff !important', fontSize: 15 }} />}
            label={lead.whatsapp}
            sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff', fontWeight: 600 }}
          />
          {lead.cidade && (
            <Chip
              size="small"
              icon={<LocationOnIcon sx={{ color: '#fff !important', fontSize: 15 }} />}
              label={lead.cidade}
              sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' }}
            />
          )}
          {lead.email && (
            <Chip
              size="small"
              icon={<EmailIcon sx={{ color: '#fff !important', fontSize: 15 }} />}
              label={lead.email}
              sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' }}
            />
          )}
        </Stack>

        <Stack direction="row" spacing={1} mt={2}>
          <Button
            size="small"
            variant="contained"
            color="secondary"
            startIcon={<WhatsAppIcon />}
            href={linkWhatsAppLead(lead, nomeMarca)}
            target="_blank"
            sx={{ flex: 1 }}
          >
            Chamar no WhatsApp
          </Button>
          {podeExcluir && (
            <Tooltip title="Excluir lead">
              <IconButton
                size="small"
                onClick={excluir}
                sx={{ bgcolor: 'rgba(220,38,38,0.18)', color: '#FCA5A5', '&:hover': { bgcolor: 'rgba(220,38,38,0.35)' } }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Box>

      {/* Corpo com scroll */}
      <Box sx={{ p: 3, overflowY: 'auto', flex: 1 }}>
        <Stack spacing={2.5}>
          {/* Bloco da Simulação Coletada */}
          <Paper elevation={0} sx={{ p: 2.25, borderRadius: 2.5, border: '1px solid #BBF7D0', bgcolor: '#F0FDF4' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="caption" fontWeight={800} color="secondary.main" sx={{ letterSpacing: 0.6 }}>
                DADOS DA SIMULAÇÃO COLETADA
              </Typography>
              {sim && (
                <Chip label={sim.categoria} size="small" color="primary" sx={{ fontWeight: 700, height: 22 }} />
              )}
            </Stack>
            {sim ? (
              <Grid container spacing={1.5}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Valor da Carta</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {brl(Number(sim.valor_carta))}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Prazo</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary">
                    {sim.prazo_meses} meses
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Parcela normal</Typography>
                  <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {brl(Number(sim.parcela_estimada))}/mês
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Meia parcela (50%)</Typography>
                  <Typography variant="body2" fontWeight={800} color="secondary.main" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {brl(Number(sim.parcela_estimada) / 2)}/mês
                  </Typography>
                </Grid>
              </Grid>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Lead cadastrado sem simulação vinculada. Você pode informar o valor negociado abaixo.
              </Typography>
            )}
          </Paper>

          {/* Gestão no Funil */}
          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid #E2E8F0', bgcolor: '#fff' }}>
            <Typography variant="subtitle2" fontWeight={800} color="primary" mb={2}>
              Gestão Comercial & Funil
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Funil de Vendas"
                  value={funilId}
                  onChange={(e) => trocarFunil(e.target.value)}
                >
                  {funis.map((f) => (
                    <MenuItem key={f.id} value={f.id}>{f.nome}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Etapa (Coluna)"
                  value={etapaId}
                  onChange={(e) => setEtapaId(e.target.value)}
                >
                  {etapasDoFunil.map((et) => (
                    <MenuItem key={et.id} value={et.id}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: et.cor }} />
                        <span>{et.nome}</span>
                      </Stack>
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Prioridade"
                  value={prioridade}
                  onChange={(e) => setPrioridade(e.target.value as PrioridadeLead)}
                >
                  {(Object.keys(PRIORIDADE_META) as PrioridadeLead[]).map((p) => (
                    <MenuItem key={p} value={p}>{PRIORIDADE_META[p].label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                {usuarios.length > 0 ? (
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label="Consultor Responsável"
                    disabled={!podeReatribuir}
                    value={responsavelId}
                    onChange={(e) => {
                      setResponsavelId(e.target.value);
                      const u = usuarios.find((x) => x.id === e.target.value);
                      if (u) setResponsavel(u.nome);
                    }}
                    helperText={!podeReatribuir ? 'Apenas gerentes/admins podem reatribuir' : undefined}
                  >
                    <MenuItem value="">Sem responsável</MenuItem>
                    {usuarios.filter((u) => u.ativo || u.id === responsavelId).map((u) => (
                      <MenuItem key={u.id} value={u.id}>
                        {u.nome} {!u.disponivel_fila ? '(Pausado)' : ''}
                      </MenuItem>
                    ))}
                  </TextField>
                ) : (
                  <TextField
                    fullWidth
                    size="small"
                    label="Consultor Responsável"
                    placeholder="Ex.: Carlos Silva"
                    disabled={!podeReatribuir}
                    value={responsavel}
                    onChange={(e) => setResponsavel(e.target.value)}
                  />
                )}
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Origem"
                  value={ORIGENS_LEAD.includes(origem) ? origem : 'Simulador'}
                  onChange={(e) => setOrigem(e.target.value)}
                >
                  {ORIGENS_LEAD.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Valor Negociado (R$)"
                  placeholder={sim ? String(sim.valor_carta) : 'Opcional'}
                  value={valorNegocio}
                  onChange={(e) => setValorNegocio(e.target.value)}
                  helperText="Substitui o valor da carta nos totais"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  type="datetime-local"
                  label="Próximo Contato (Follow-up)"
                  InputLabelProps={{ shrink: true }}
                  InputProps={{ startAdornment: <EventIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }}
                  value={proximoContato}
                  onChange={(e) => setProximoContato(e.target.value)}
                />
              </Grid>

              {etapaAtualObj?.tipo === 'perdido' && (
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Motivo da perda"
                    placeholder="Ex.: Sem entrada no momento, fechou com concorrente..."
                    value={motivoPerda}
                    onChange={(e) => setMotivoPerda(e.target.value)}
                  />
                </Grid>
              )}

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  minRows={2}
                  label="Observações gerais"
                  placeholder="Anotações importantes sobre o perfil do cliente..."
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  startIcon={<SaveIcon />}
                  onClick={salvarAlteracoes}
                  disabled={salvando}
                >
                  {salvando ? 'Salvando...' : 'Salvar alterações do Lead'}
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Timeline de Atividades */}
          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid #E2E8F0', bgcolor: '#fff' }}>
            <Typography variant="subtitle2" fontWeight={800} color="primary" mb={1.5}>
              Histórico de Atividades
            </Typography>

            <Box component="form" onSubmit={adicionarAtividade} mb={2.5}>
              <Stack spacing={1.25}>
                <Stack direction="row" spacing={1}>
                  <TextField
                    select
                    size="small"
                    value={tipoAtiv}
                    onChange={(e) => setTipoAtiv(e.target.value as TipoAtividade)}
                    sx={{ minWidth: 130 }}
                  >
                    <MenuItem value="nota">Nota</MenuItem>
                    <MenuItem value="whatsapp">WhatsApp</MenuItem>
                    <MenuItem value="ligacao">Ligação</MenuItem>
                    <MenuItem value="proposta">Proposta</MenuItem>
                  </TextField>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Registrar interação com o cliente..."
                    value={descAtiv}
                    onChange={(e) => setDescAtiv(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    color="secondary"
                    disabled={enviandoAtiv || !descAtiv.trim()}
                    sx={{ minWidth: 44, px: 1.5 }}
                  >
                    <SendIcon fontSize="small" />
                  </Button>
                </Stack>
              </Stack>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {loadingAtiv ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                <CircularProgress size={22} />
              </Box>
            ) : atividades.length === 0 ? (
              <Typography variant="body2" color="text.secondary" textAlign="center" py={1}>
                Nenhuma atividade registrada ainda.
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {atividades.map((at) => {
                  const meta = ATIVIDADE_META[at.tipo] || ATIVIDADE_META.nota;
                  return (
                    <Box key={at.id} sx={{ pl: 1.75, borderLeft: `3px solid ${meta.color}`, py: 0.25 }}>
                      <Stack direction="row" spacing={1} alignItems="center" mb={0.25}>
                        <Box sx={{ color: meta.color, display: 'flex', alignItems: 'center' }}>
                          {iconeAtividade(at.tipo)}
                        </Box>
                        <Typography variant="caption" fontWeight={700} sx={{ color: meta.color }}>
                          {meta.label}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          · {fmtDataHora(at.created_at)}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                        {at.descricao}
                      </Typography>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Stack>
      </Box>
    </Drawer>
  );
}

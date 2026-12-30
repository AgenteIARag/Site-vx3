import { useMemo, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControlLabel, Grid, IconButton, MenuItem, Paper, Stack, Switch, Tab, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import KeyIcon from '@mui/icons-material/Key';
import DeleteIcon from '@mui/icons-material/Delete';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ScheduleIcon from '@mui/icons-material/Schedule';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import { supabase } from './supabase';
import { iniciais } from './funilTypes';
import { M3, CRM_DISPLAY_FONT } from './theme';
import { GOLD, NAVY } from './Layout';
import {
  DIAS_SEMANA_LABELS, PERMISSOES_DEFINICAO, PERMISSOES_PADRAO, PermissoesMap, ROLE_META,
  UserProfile, UserRole, perfilEmHorarioAgora,
} from './authTypes';

interface Props {
  usuarios: UserProfile[];
  usuarioAtual: UserProfile | null;
  onRecarregar: () => Promise<void>;
  onToast: (msg: string, tipo?: 'success' | 'error') => void;
}

interface FormUsuario {
  id?: string;
  nome: string;
  email: string;
  password: string;
  cargo: string;
  whatsapp: string;
  role: UserRole;
  ativo: boolean;
  disponivel_fila: boolean;
  horario_inicio: string;
  horario_fim: string;
  dias_semana: number[];
  ignorar_horario: boolean;
  permissoes: PermissoesMap;
}

const formInicial = (): FormUsuario => ({
  nome: '',
  email: '',
  password: '',
  cargo: 'Consultor Comercial',
  whatsapp: '',
  role: 'consultor',
  ativo: true,
  disponivel_fila: true,
  horario_inicio: '08:00',
  horario_fim: '19:00',
  dias_semana: [1, 2, 3, 4, 5],
  ignorar_horario: false,
  permissoes: { ...PERMISSOES_PADRAO.consultor },
});

export default function AdminUsuarios({ usuarios, usuarioAtual, onRecarregar, onToast }: Props) {
  const [busca, setBusca] = useState('');
  const [filtroRole, setFiltroRole] = useState<'todos' | UserRole>('todos');

  // Dialog Criar / Editar
  const [dialogAberto, setDialogAberto] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [abaDialog, setAbaDialog] = useState(0);
  const [form, setForm] = useState<FormUsuario>(formInicial());
  const [salvando, setSalvando] = useState(false);

  // Dialog Alterar Senha
  const [senhaDialogUser, setSenhaDialogUser] = useState<UserProfile | null>(null);
  const [novaSenha, setNovaSenha] = useState('');
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return usuarios.filter((u) => {
      if (filtroRole !== 'todos' && u.role !== filtroRole) return false;
      if (!q) return true;
      return (
        u.nome.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.cargo ?? '').toLowerCase().includes(q)
      );
    });
  }, [usuarios, busca, filtroRole]);

  const kpis = useMemo(() => {
    const total = usuarios.length;
    const ativos = usuarios.filter((u) => u.ativo).length;
    const naFilaAgora = usuarios.filter((u) => perfilEmHorarioAgora(u)).length;
    const gestores = usuarios.filter((u) => u.ativo && (u.role === 'admin' || u.role === 'gerente')).length;
    return { total, ativos, naFilaAgora, gestores };
  }, [usuarios]);

  const abrirNovo = () => {
    setForm(formInicial());
    setModoEdicao(false);
    setAbaDialog(0);
    setDialogAberto(true);
  };

  const abrirEdicao = (u: UserProfile) => {
    const basePerms = { ...PERMISSOES_PADRAO[u.role], ...(u.permissoes || {}) } as PermissoesMap;
    setForm({
      id: u.id,
      nome: u.nome,
      email: u.email,
      password: '',
      cargo: u.cargo || '',
      whatsapp: u.whatsapp || '',
      role: u.role,
      ativo: u.ativo,
      disponivel_fila: u.disponivel_fila,
      horario_inicio: (u.horario_inicio || '08:00').slice(0, 5),
      horario_fim: (u.horario_fim || '19:00').slice(0, 5),
      dias_semana: u.dias_semana?.length ? u.dias_semana : [1, 2, 3, 4, 5],
      ignorar_horario: Boolean(u.ignorar_horario),
      permissoes: basePerms,
    });
    setModoEdicao(true);
    setAbaDialog(0);
    setDialogAberto(true);
  };

  const mudarRole = (novoRole: UserRole) => {
    setForm((prev) => ({
      ...prev,
      role: novoRole,
      permissoes: { ...PERMISSOES_PADRAO[novoRole] },
    }));
  };

  const toggleDia = (dia: number) => {
    setForm((prev) => {
      const tem = prev.dias_semana.includes(dia);
      const dias = tem ? prev.dias_semana.filter((d) => d !== dia) : [...prev.dias_semana, dia].sort((a, b) => a - b);
      return { ...prev, dias_semana: dias };
    });
  };

  const chamarEdgeAdminUsers = async (body: Record<string, unknown>) => {
    if (!supabase) throw new Error('Supabase não configurado.');
    const { data, error } = await supabase.functions.invoke('admin-users', { body });
    if (error) {
      throw new Error(
        error.message?.includes('Failed to send') || error.message?.includes('FunctionsFetchError')
          ? 'Edge Function "admin-users" não encontrada no Supabase. Execute: supabase functions deploy admin-users'
          : error.message,
      );
    }
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      throw new Error(String(data.error));
    }
    return data;
  };

  const salvarUsuario = async () => {
    if (!supabase) return;
    if (!form.nome.trim() || !form.email.trim()) {
      onToast('Preencha nome e e-mail.', 'error');
      return;
    }
    if (!modoEdicao && form.password.trim().length < 6) {
      onToast('Defina uma senha com no mínimo 6 caracteres.', 'error');
      return;
    }

    setSalvando(true);
    try {
      if (!modoEdicao) {
        await chamarEdgeAdminUsers({
          action: 'create',
          email: form.email.trim().toLowerCase(),
          password: form.password,
          nome: form.nome.trim(),
          cargo: form.cargo.trim(),
          whatsapp: form.whatsapp.replace(/\D/g, ''),
          role: form.role,
          permissoes: form.permissoes,
          disponivel_fila: form.disponivel_fila,
          horario_inicio: form.horario_inicio,
          horario_fim: form.horario_fim,
          dias_semana: form.dias_semana,
          ignorar_horario: form.ignorar_horario,
        });
        onToast(`Usuário "${form.nome.trim()}" criado com sucesso!`, 'success');
      } else if (form.id) {
        const { error } = await supabase
          .from('user_profiles')
          .update({
            nome: form.nome.trim(),
            cargo: form.cargo.trim(),
            whatsapp: form.whatsapp.replace(/\D/g, ''),
            role: form.role,
            permissoes: form.permissoes,
            disponivel_fila: form.disponivel_fila,
            horario_inicio: form.horario_inicio,
            horario_fim: form.horario_fim,
            dias_semana: form.dias_semana,
            ignorar_horario: form.ignorar_horario,
            updated_at: new Date().toISOString(),
          })
          .eq('id', form.id);
        if (error) throw error;
        onToast('Permissões e dados do usuário atualizados!', 'success');
      }

      setDialogAberto(false);
      await onRecarregar();
    } catch (e: unknown) {
      onToast(e instanceof Error ? e.message : 'Erro ao salvar usuário.', 'error');
    } finally {
      setSalvando(false);
    }
  };

  const alternarFila = async (u: UserProfile) => {
    if (!supabase) return;
    const novoValor = !u.disponivel_fila;
    const { error } = await supabase
      .from('user_profiles')
      .update({ disponivel_fila: novoValor, updated_at: new Date().toISOString() })
      .eq('id', u.id);
    if (error) {
      onToast('Erro ao alterar disponibilidade na fila.', 'error');
      return;
    }
    onToast(`${u.nome} ${novoValor ? 'ativado na fila de leads' : 'pausado na fila de leads'}.`, 'success');
    await onRecarregar();
  };

  const alternarAtivo = async (u: UserProfile) => {
    if (!supabase) return;
    if (u.id === usuarioAtual?.id) {
      onToast('Você não pode bloquear o seu próprio acesso.', 'error');
      return;
    }
    const novoAtivo = !u.ativo;
    try {
      await chamarEdgeAdminUsers({ action: 'toggle_active', user_id: u.id, ativo: novoAtivo });
      onToast(`Acesso de ${u.nome} ${novoAtivo ? 'reativado' : 'bloqueado'}.`, 'success');
      await onRecarregar();
    } catch {
      // Fallback: atualiza ao menos a flag no user_profiles (bloqueando RLS)
      const { error } = await supabase
        .from('user_profiles')
        .update({ ativo: novoAtivo, disponivel_fila: novoAtivo ? u.disponivel_fila : false })
        .eq('id', u.id);
      if (error) {
        onToast('Erro ao alterar status do usuário.', 'error');
      } else {
        onToast(`Status atualizado no perfil. Para bloquear login no Auth, publique a Edge Function admin-users.`, 'success');
        await onRecarregar();
      }
    }
  };

  const excluirUsuario = async (u: UserProfile) => {
    if (u.id === usuarioAtual?.id) {
      onToast('Você não pode excluir seu próprio usuário.', 'error');
      return;
    }
    if (!confirm(`Excluir permanentemente o usuário "${u.nome}" (${u.email})?`)) return;
    try {
      await chamarEdgeAdminUsers({ action: 'delete', user_id: u.id });
      onToast('Usuário excluído com sucesso.', 'success');
      await onRecarregar();
    } catch (e: unknown) {
      onToast(e instanceof Error ? e.message : 'Erro ao excluir usuário.', 'error');
    }
  };

  const confirmarNovaSenha = async () => {
    if (!senhaDialogUser) return;
    if (novaSenha.trim().length < 6) {
      onToast('A nova senha deve ter pelo menos 6 caracteres.', 'error');
      return;
    }
    setSalvandoSenha(true);
    try {
      await chamarEdgeAdminUsers({
        action: 'update_password',
        user_id: senhaDialogUser.id,
        password: novaSenha,
      });
      onToast(`Senha de ${senhaDialogUser.nome} atualizada com sucesso!`, 'success');
      setSenhaDialogUser(null);
      setNovaSenha('');
    } catch (e: unknown) {
      onToast(e instanceof Error ? e.message : 'Erro ao redefinir senha.', 'error');
    } finally {
      setSalvandoSenha(false);
    }
  };

  const gruposPermissoes: ('CRM & Leads' | 'Gestão & Equipe' | 'Site Institucional')[] = [
    'CRM & Leads',
    'Gestão & Equipe',
    'Site Institucional',
  ];

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={2.5}>
        <Box>
          <Typography variant="h6" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, color: '#1F1F1F' }}>
            Usuários, Perfis & Permissões
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Gerencie logins, senhas, permissões granulares por módulo e a escala de atendimento de cada consultor.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={abrirNovo} sx={{ flexShrink: 0 }}>
          Novo usuário
        </Button>
      </Stack>

      {/* KPIs */}
      <Grid container spacing={2} mb={2.5}>
        {[
          { label: 'Total de usuários', valor: kpis.total, cor: NAVY },
          { label: 'Usuários ativos', valor: kpis.ativos, cor: '#15803D' },
          { label: 'Disponíveis na fila agora', valor: kpis.naFilaAgora, cor: '#0B57D0' },
          { label: 'Admins & Gerentes', valor: kpis.gestores, cor: '#B45309' },
        ].map((k) => (
          <Grid item xs={6} md={3} key={k.label}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#fff' }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                {k.label}
              </Typography>
              <Typography variant="h4" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 800, color: k.cor, mt: 0.5 }}>
                {k.valor}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Filtros */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} mb={2}>
        <TextField
          size="small"
          placeholder="Buscar por nome, e-mail ou cargo..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          sx={{ flex: 1, bgcolor: '#fff' }}
        />
        <TextField
          select
          size="small"
          label="Perfil"
          value={filtroRole}
          onChange={(e) => setFiltroRole(e.target.value as 'todos' | UserRole)}
          sx={{ minWidth: 190, bgcolor: '#fff' }}
        >
          <MenuItem value="todos">Todos os perfis</MenuItem>
          <MenuItem value="admin">Administrador</MenuItem>
          <MenuItem value="gerente">Gerente Comercial</MenuItem>
          <MenuItem value="consultor">Consultor / Vendedor</MenuItem>
        </TextField>
      </Stack>

      {/* Tabela de Usuários */}
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.5, bgcolor: '#fff' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: M3.surfaceContainer }}>
              <TableCell sx={{ fontWeight: 700 }}>Usuário</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Perfil</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Fila de Leads</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Escala / Plantão</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtrados.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                  Nenhum usuário encontrado.
                </TableCell>
              </TableRow>
            ) : (
              filtrados.map((u) => {
                const roleMeta = ROLE_META[u.role];
                const emHorario = perfilEmHorarioAgora(u);
                const diasTxt = u.ignorar_horario
                  ? 'Plantão 24h'
                  : (u.dias_semana || [])
                      .map((d) => DIAS_SEMANA_LABELS.find((x) => x.idx === d)?.curto)
                      .filter(Boolean)
                      .join(', ');
                return (
                  <TableRow key={u.id} hover sx={{ opacity: u.ativo ? 1 : 0.6 }}>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar sx={{ width: 34, height: 34, bgcolor: NAVY, color: GOLD, fontSize: 13, fontWeight: 700 }}>
                          {iniciais(u.nome)}
                        </Avatar>
                        <Box minWidth={0}>
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {u.nome}
                            </Typography>
                            {u.id === usuarioAtual?.id && (
                              <Chip label="Você" size="small" sx={{ height: 18, fontSize: 10.5, fontWeight: 700 }} />
                            )}
                          </Stack>
                          <Typography variant="caption" color="text.secondary" display="block" noWrap>
                            {u.email}{u.cargo ? ` · ${u.cargo}` : ''}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={roleMeta.label}
                        sx={{ bgcolor: roleMeta.bg, color: roleMeta.color, fontWeight: 700, fontSize: 11.5 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Tooltip title={u.disponivel_fila ? 'Clique para pausar recebimento de leads' : 'Clique para ativar na fila'}>
                        <Chip
                          size="small"
                          clickable
                          disabled={!u.ativo}
                          icon={u.disponivel_fila ? <PlayArrowIcon sx={{ fontSize: 15 }} /> : <PauseIcon sx={{ fontSize: 15 }} />}
                          label={u.disponivel_fila ? 'Ativo na fila' : 'Pausado'}
                          onClick={() => alternarFila(u)}
                          sx={{
                            fontWeight: 700,
                            fontSize: 11.5,
                            bgcolor: u.disponivel_fila ? '#DCFCE7' : '#FEF3C7',
                            color: u.disponivel_fila ? '#15803D' : '#B45309',
                          }}
                        />
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Stack spacing={0.25}>
                        <Typography variant="caption" fontWeight={600}>
                          {u.ignorar_horario
                            ? 'Sem restrição (24h)'
                            : `${(u.horario_inicio || '08:00').slice(0, 5)} às ${(u.horario_fim || '19:00').slice(0, 5)}`}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {diasTxt || 'Sem dias'} ·{' '}
                          <Box component="span" sx={{ color: emHorario ? '#15803D' : '#94A3B8', fontWeight: 700 }}>
                            {emHorario ? 'Recebendo agora' : 'Fora do turno'}
                          </Box>
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={u.ativo ? 'Ativo' : 'Bloqueado'}
                        color={u.ativo ? 'success' : 'default'}
                        variant={u.ativo ? 'filled' : 'outlined'}
                        sx={{ fontWeight: 700, fontSize: 11 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="Editar perfil, permissões e escala">
                          <IconButton size="small" onClick={() => abrirEdicao(u)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Alterar senha">
                          <IconButton size="small" onClick={() => { setSenhaDialogUser(u); setNovaSenha(''); }}>
                            <KeyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={u.ativo ? 'Bloquear acesso' : 'Reativar acesso'}>
                          <span>
                            <IconButton
                              size="small"
                              disabled={u.id === usuarioAtual?.id}
                              color={u.ativo ? 'warning' : 'success'}
                              onClick={() => alternarAtivo(u)}
                            >
                              {u.ativo ? <BlockIcon fontSize="small" /> : <CheckCircleOutlineIcon fontSize="small" />}
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Excluir usuário">
                          <span>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={u.id === usuarioAtual?.id}
                              onClick={() => excluirUsuario(u)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Dialog Criar / Editar Usuário */}
      <Dialog open={dialogAberto} onClose={() => setDialogAberto(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
          {modoEdicao ? `Editar usuário — ${form.nome}` : 'Cadastrar novo usuário'}
        </DialogTitle>
        <DialogContent dividers>
          <Tabs value={abaDialog} onChange={(_, v) => setAbaDialog(v)} sx={{ mb: 2.5, borderBottom: `1px solid ${M3.outlineVariant}` }}>
            <Tab label="Dados & Perfil" />
            <Tab icon={<AdminPanelSettingsIcon fontSize="small" />} iconPosition="start" label="Permissões Granulares" />
            <Tab icon={<ScheduleIcon fontSize="small" />} iconPosition="start" label="Escala / Plantão" />
          </Tabs>

          {/* Aba 0: Dados & Perfil */}
          {abaDialog === 0 && (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Nome completo"
                  size="small"
                  fullWidth
                  required
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="E-mail de acesso (login)"
                  type="email"
                  size="small"
                  fullWidth
                  required
                  disabled={modoEdicao}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Grid>
              {!modoEdicao && (
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Senha inicial"
                    type="password"
                    size="small"
                    fullWidth
                    required
                    helperText="Mínimo 6 caracteres. O usuário já entra ativo."
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </Grid>
              )}
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  label="Perfil base"
                  size="small"
                  fullWidth
                  value={form.role}
                  onChange={(e) => mudarRole(e.target.value as UserRole)}
                  helperText={ROLE_META[form.role].desc}
                >
                  <MenuItem value="admin">Administrador</MenuItem>
                  <MenuItem value="gerente">Gerente Comercial</MenuItem>
                  <MenuItem value="consultor">Consultor / Vendedor</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Cargo / Função"
                  size="small"
                  fullWidth
                  placeholder="Ex: Consultor Sênior de Imóveis"
                  value={form.cargo}
                  onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="WhatsApp"
                  size="small"
                  fullWidth
                  placeholder="11999999999"
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={form.disponivel_fila}
                      onChange={(e) => setForm({ ...form, disponivel_fila: e.target.checked })}
                    />
                  }
                  label="Disponível para receber leads automaticamente na fila"
                />
              </Grid>
            </Grid>
          )}

          {/* Aba 1: Permissões Granulares */}
          {abaDialog === 1 && (
            <Box>
              {form.role === 'admin' && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Usuários com perfil <strong>Administrador</strong> possuem acesso irrestrito a todos os módulos. Para personalizar permissões, selecione o perfil <strong>Gerente</strong> ou <strong>Consultor</strong>.
                </Alert>
              )}
              <Stack spacing={2.5}>
                {gruposPermissoes.map((grupo) => (
                  <Paper key={grupo} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={700} color="primary" mb={1}>
                      {grupo}
                    </Typography>
                    <Grid container spacing={1}>
                      {PERMISSOES_DEFINICAO.filter((p) => p.grupo === grupo).map((perm) => (
                        <Grid item xs={12} sm={6} key={perm.key}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                size="small"
                                disabled={form.role === 'admin'}
                                checked={form.role === 'admin' ? true : Boolean(form.permissoes[perm.key])}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    permissoes: { ...prev.permissoes, [perm.key]: e.target.checked },
                                  }))
                                }
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" fontWeight={600} lineHeight={1.2}>
                                  {perm.label}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {perm.desc}
                                </Typography>
                              </Box>
                            }
                            sx={{ alignItems: 'flex-start', m: 0 }}
                          />
                        </Grid>
                      ))}
                    </Grid>
                  </Paper>
                ))}
              </Stack>
            </Box>
          )}

          {/* Aba 2: Escala / Plantão */}
          {abaDialog === 2 && (
            <Stack spacing={2.5}>
              <FormControlLabel
                control={
                  <Switch
                    checked={form.ignorar_horario}
                    onChange={(e) => setForm({ ...form, ignorar_horario: e.target.checked })}
                  />
                }
                label="Plantão 24h (receber leads em qualquer dia e horário enquanto estiver ativo na fila)"
              />
              <Divider />
              <Box sx={{ opacity: form.ignorar_horario ? 0.45 : 1, pointerEvents: form.ignorar_horario ? 'none' : 'auto' }}>
                <Typography variant="subtitle2" fontWeight={700} mb={1}>
                  Dias de atendimento
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={2.5}>
                  {DIAS_SEMANA_LABELS.map((d) => {
                    const sel = form.dias_semana.includes(d.idx);
                    return (
                      <Chip
                        key={d.idx}
                        label={d.curto}
                        clickable
                        onClick={() => toggleDia(d.idx)}
                        color={sel ? 'primary' : 'default'}
                        variant={sel ? 'filled' : 'outlined'}
                        sx={{ fontWeight: 700, minWidth: 52 }}
                      />
                    );
                  })}
                </Stack>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Início do expediente"
                      type="time"
                      size="small"
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      value={form.horario_inicio}
                      onChange={(e) => setForm({ ...form, horario_inicio: e.target.value })}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Fim do expediente"
                      type="time"
                      size="small"
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      value={form.horario_fim}
                      onChange={(e) => setForm({ ...form, horario_fim: e.target.value })}
                    />
                  </Grid>
                </Grid>
                <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>
                  Horário de referência: Brasília (America/Sao_Paulo). Fora desse período, novos leads pulam para o próximo consultor de plantão.
                </Typography>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialogAberto(false)} color="inherit">
            Cancelar
          </Button>
          <Button variant="contained" onClick={salvarUsuario} disabled={salvando}>
            {salvando ? 'Salvando...' : modoEdicao ? 'Salvar alterações' : 'Criar usuário'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Alterar Senha */}
      <Dialog open={Boolean(senhaDialogUser)} onClose={() => setSenhaDialogUser(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700 }}>
          Alterar senha
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Definir nova senha de acesso para <strong>{senhaDialogUser?.nome}</strong> ({senhaDialogUser?.email}).
          </Typography>
          <TextField
            label="Nova senha"
            type="password"
            size="small"
            fullWidth
            autoFocus
            helperText="Mínimo 6 caracteres."
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setSenhaDialogUser(null)} color="inherit">
            Cancelar
          </Button>
          <Button variant="contained" onClick={confirmarNovaSenha} disabled={salvandoSenha}>
            {salvandoSenha ? 'Atualizando...' : 'Atualizar senha'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

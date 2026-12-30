import { useEffect, useState } from 'react';
import {
  Alert, AppBar, Box, Button, Chip, CircularProgress, Container, Divider, Drawer, Grid, IconButton,
  List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Paper, Snackbar, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, ThemeProvider, Toolbar, Tooltip, Typography,
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import SaveIcon from '@mui/icons-material/Save';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteIcon from '@mui/icons-material/Delete';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DownloadIcon from '@mui/icons-material/Download';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import AddIcon from '@mui/icons-material/Add';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PeopleIcon from '@mui/icons-material/People';
import WorkIcon from '@mui/icons-material/Work';
import BusinessIcon from '@mui/icons-material/Business';
import PercentIcon from '@mui/icons-material/Percent';
import ImageIcon from '@mui/icons-material/Image';
import ViewKanbanIcon from '@mui/icons-material/ViewKanban';
import TuneIcon from '@mui/icons-material/Tune';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ViewCarouselIcon from '@mui/icons-material/ViewCarousel';
import CategoryIcon from '@mui/icons-material/Category';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import AltRouteIcon from '@mui/icons-material/AltRoute';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { supabase } from './supabase';
import { CardProdutoConfig, SiteConfig, SiteImagensConfig, useSiteConfig } from './SiteConfigContext';
import { GOLD, NAVY } from './Layout';
import { brl } from './simulador';
import { CRM_DISPLAY_FONT, M3, crmTheme } from './theme';
import { Funil, FunilEtapa, LeadRow, ORIGENS_LEAD, metaOrigem } from './funilTypes';
import FunilKanban from './FunilKanban';
import FunilConfig from './FunilConfig';
import LeadDetailDrawer from './LeadDetailDrawer';
import { AbaBannersHome, AbaSegmentosEMicroWhats } from './AdminSiteExtras';
import AdminUsuarios from './AdminUsuarios';
import AdminDistribuicao from './AdminDistribuicao';
import AdminDashboard from './AdminDashboard';
import {
  DistribuicaoRegra, Equipe, EquipeMembro, LeadDistribuicaoLog, PERMISSOES_PADRAO,
  PermissaoKey, ROLE_META, UserProfile, temPermissao,
} from './authTypes';

interface CandidatoRow {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade?: string | null;
  area_interesse?: string | null;
  experiencia?: string | null;
  curriculo_path?: string | null;
  created_at: string;
}

const fmtData = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Admin() {
  const { config, setConfigLocal, recarregarConfig } = useSiteConfig();
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [usuarioAtual, setUsuarioAtual] = useState<UserProfile | null>(null);
  const [checandoAuth, setChecandoAuth] = useState(true);

  // Login
  const [emailLogin, setEmailLogin] = useState('');
  const [senhaLogin, setSenhaLogin] = useState('');
  const [erroLogin, setErroLogin] = useState('');
  const [entrando, setEntrando] = useState(false);

  // Dashboard
  const [aba, setAba] = useState(11);
  const [menuMobile, setMenuMobile] = useState(false);
  const [form, setForm] = useState<SiteConfig>(config);
  const [salvando, setSalvando] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; tipo: 'success' | 'error' } | null>(null);

  // Dados
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [candidatos, setCandidatos] = useState<CandidatoRow[]>([]);
  const [funis, setFunis] = useState<Funil[]>([]);
  const [etapas, setEtapas] = useState<FunilEtapa[]>([]);
  const [usuarios, setUsuarios] = useState<UserProfile[]>([]);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [equipeMembros, setEquipeMembros] = useState<EquipeMembro[]>([]);
  const [regrasDistribuicao, setRegrasDistribuicao] = useState<DistribuicaoRegra[]>([]);
  const [logsDistribuicao, setLogsDistribuicao] = useState<LeadDistribuicaoLog[]>([]);
  const [funilSelecionadoId, setFunilSelecionadoId] = useState('');
  const [leadAberto, setLeadAberto] = useState<LeadRow | null>(null);
  const [buscaLead, setBuscaLead] = useState('');
  const [filtroOrigemLead, setFiltroOrigemLead] = useState('todas');
  const [loadingDados, setLoadingDados] = useState(false);

  useEffect(() => {
    setForm(config);
  }, [config]);

  useEffect(() => {
    if (!supabase) {
      setChecandoAuth(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user?.id ?? null);
      setUserEmail(data.session?.user?.email ?? null);
      setChecandoAuth(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, sess) => {
      setUserId(sess?.user?.id ?? null);
      setUserEmail(sess?.user?.email ?? null);
      if (!sess) setUsuarioAtual(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const carregarDados = async () => {
    if (!supabase) return;
    setLoadingDados(true);
    try {
      const [
        { data: lData },
        { data: cData },
        { data: fData },
        { data: eData },
        { data: uData, error: uErr },
        { data: eqData },
        { data: emData },
        { data: rgData },
        { data: lgData },
      ] = await Promise.all([
        supabase.from('leads').select('*, simulacoes(*)').order('created_at', { ascending: false }).limit(500),
        supabase.from('candidatos').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('funis').select('*').order('padrao', { ascending: false }).order('ordem', { ascending: true }),
        supabase.from('funil_etapas').select('*').order('ordem', { ascending: true }),
        supabase.from('user_profiles').select('*').order('nome', { ascending: true }),
        supabase.from('equipes').select('*').order('padrao', { ascending: false }).order('ordem', { ascending: true }),
        supabase.from('equipe_membros').select('*').order('ordem', { ascending: true }),
        supabase.from('distribuicao_regras').select('*').order('prioridade', { ascending: true }),
        supabase.from('lead_distribuicao_logs').select('*').order('created_at', { ascending: false }).limit(200),
      ]);
      if (lData) setLeads(lData as LeadRow[]);
      if (cData) setCandidatos(cData as CandidatoRow[]);
      if (fData) {
        const listaFunis = fData as Funil[];
        setFunis(listaFunis);
        setFunilSelecionadoId((atual) => (atual && listaFunis.some((f) => f.id === atual) ? atual : listaFunis[0]?.id || ''));
      }
      if (eData) setEtapas(eData as FunilEtapa[]);
      if (!uErr && uData) {
        const listaU = uData as UserProfile[];
        setUsuarios(listaU);
        const meuPerfil = listaU.find((u) => u.id === userId || u.email === userEmail) || null;
        if (meuPerfil) {
          setUsuarioAtual(meuPerfil);
        } else if (userId && userEmail) {
          // Fallback caso o perfil ainda não tenha sido semeado
          setUsuarioAtual({
            id: userId,
            email: userEmail,
            nome: userEmail.split('@')[0],
            role: 'admin',
            ativo: true,
            permissoes: PERMISSOES_PADRAO.admin,
            disponivel_fila: true,
            horario_inicio: '08:00',
            horario_fim: '19:00',
            dias_semana: [1, 2, 3, 4, 5],
            ignorar_horario: false,
          });
        }
      } else if (userId && userEmail) {
        // Fallback antes de rodar a migration 006
        setUsuarioAtual({
          id: userId,
          email: userEmail,
          nome: userEmail.split('@')[0],
          role: 'admin',
          ativo: true,
          permissoes: PERMISSOES_PADRAO.admin,
          disponivel_fila: true,
          horario_inicio: '08:00',
          horario_fim: '19:00',
          dias_semana: [1, 2, 3, 4, 5],
          ignorar_horario: false,
        });
      }
      if (eqData) setEquipes(eqData as Equipe[]);
      if (emData) setEquipeMembros(emData as EquipeMembro[]);
      if (rgData) setRegrasDistribuicao(rgData as DistribuicaoRegra[]);
      if (lgData) setLogsDistribuicao(lgData as LeadDistribuicaoLog[]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDados(false);
    }
  };

  const alternarMinhaFila = async () => {
    if (!supabase || !usuarioAtual) return;
    const novo = !usuarioAtual.disponivel_fila;
    const { error } = await supabase
      .from('user_profiles')
      .update({ disponivel_fila: novo, updated_at: new Date().toISOString() })
      .eq('id', usuarioAtual.id);
    if (error) {
      setToast({ msg: 'Erro ao atualizar sua disponibilidade na fila.', tipo: 'error' });
      return;
    }
    setUsuarioAtual({ ...usuarioAtual, disponivel_fila: novo });
    setUsuarios((prev) => prev.map((u) => (u.id === usuarioAtual.id ? { ...u, disponivel_fila: novo } : u)));
    setToast({
      msg: novo ? 'Você está ATIVO para receber novos leads.' : 'Você PAUSOU o recebimento automático de leads.',
      tipo: 'success',
    });
  };

  useEffect(() => {
    if (userEmail) {
      carregarDados();
      recarregarConfig();
    }
  }, [userEmail]);

  const fazerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return setErroLogin('Supabase não configurado no .env.');
    setErroLogin('');
    setEntrando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: emailLogin.trim(), password: senhaLogin });
    if (error) setErroLogin('E-mail ou senha inválidos.');
    setEntrando(false);
  };

  const sair = async () => {
    if (supabase) await supabase.auth.signOut();
  };

  const salvarConfiguracoes = async () => {
    if (!supabase) return;
    setSalvando(true);
    try {
      const payload = {
        id: 1,
        ...form,
        whatsapp: form.whatsapp.replace(/\D/g, ''),
        percentual_contempladas: Number(form.percentual_contempladas) || 0,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('site_config').upsert(payload, { onConflict: 'id' });
      if (error) throw error;
      setConfigLocal({ ...form, whatsapp: payload.whatsapp, percentual_contempladas: payload.percentual_contempladas });
      setToast({ msg: 'Configurações salvas e aplicadas no site!', tipo: 'success' });
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro ao salvar. Verifique se executou a migration 003 no Supabase.';
      setToast({ msg: m, tipo: 'error' });
    } finally {
      setSalvando(false);
    }
  };

  const uploadAsset = async (file: File, destino: string): Promise<string | null> => {
    if (!supabase) return null;
    setUploadingKey(destino);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${destino}_${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('site-assets').upload(path, file, {
        contentType: file.type,
        upsert: true,
      });
      if (error) throw error;
      const { data } = supabase.storage.from('site-assets').getPublicUrl(path);
      setToast({ msg: 'Imagem enviada! Clique em "Salvar alterações" para publicar.', tipo: 'success' });
      return data.publicUrl;
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : 'Erro no upload da imagem.';
      setToast({ msg: m, tipo: 'error' });
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const excluirLead = async (id: string) => {
    if (!supabase || !confirm('Excluir este lead?')) return;
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (!error) setLeads((prev) => prev.filter((x) => x.id !== id));
  };

  const excluirCandidato = async (id: string) => {
    if (!supabase || !confirm('Excluir esta candidatura?')) return;
    const { error } = await supabase.from('candidatos').delete().eq('id', id);
    if (!error) setCandidatos((prev) => prev.filter((x) => x.id !== id));
  };

  const baixarCurriculo = async (path: string) => {
    if (!supabase) return;
    const { data, error } = await supabase.storage.from('curriculos').createSignedUrl(path, 120);
    if (error || !data?.signedUrl) {
      setToast({ msg: 'Não foi possível gerar o link do currículo.', tipo: 'error' });
      return;
    }
    window.open(data.signedUrl, '_blank');
  };

  const exportarLeadsCSV = () => {
    const cab = ['Data', 'Origem (TAG)', 'Nome', 'WhatsApp', 'Segmento de Interesse', 'E-mail', 'Cidade', 'Categoria Simulação', 'Valor Carta', 'Prazo', 'Parcela'];
    const linhas = leads.map((l) => {
      const s = l.simulacoes?.[0];
      return [
        fmtData(l.created_at),
        l.origem || 'Simulador',
        l.nome,
        l.whatsapp,
        l.segmento_interesse ?? s?.categoria ?? '',
        l.email ?? '',
        l.cidade ?? '',
        s?.categoria ?? '',
        s?.valor_carta ?? '',
        s?.prazo_meses ?? '',
        s?.parcela_estimada ?? '',
      ]
        .map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';');
    });
    const blob = new Blob(['\uFEFF' + [cab.join(';'), ...linhas].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'leads-vx3.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const atualizarCard = (idx: number, patch: Partial<CardProdutoConfig>) => {
    setForm((prev) => ({
      ...prev,
      cards_produtos: prev.cards_produtos.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  };

  if (checandoAuth) {
    return (
      <Box sx={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  /* ---------- Tela de Login ---------- */
  if (!userEmail) {
    return (
      <ThemeProvider theme={crmTheme}>
        <Box sx={{ minHeight: '100vh', bgcolor: NAVY, display: 'flex', alignItems: 'center', py: 6, fontFeatureSettings: '"cv02", "cv03", "cv04", "cv11"' }}>
          <Container maxWidth="xs">
            <Paper elevation={10} sx={{ p: 4, borderRadius: 3.5 }}>
              <Stack alignItems="center" spacing={1} mb={3}>
                <Box sx={{ width: 52, height: 52, borderRadius: 2.5, bgcolor: NAVY, color: GOLD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <LockIcon />
                </Box>
                <Typography variant="h5" fontWeight={700} color="primary">Painel CRM</Typography>
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  Acesse com seu usuário do Supabase para gerenciar o funil e o site da {config.nome_marca}.
                </Typography>
              </Stack>
              <Box component="form" onSubmit={fazerLogin}>
                <Stack spacing={2}>
                  <TextField label="E-mail" type="email" size="small" required value={emailLogin} onChange={(e) => setEmailLogin(e.target.value)} />
                  <TextField label="Senha" type="password" size="small" required value={senhaLogin} onChange={(e) => setSenhaLogin(e.target.value)} />
                  {erroLogin && <Alert severity="error">{erroLogin}</Alert>}
                  <Button type="submit" variant="contained" color="primary" size="large" disabled={entrando}>
                    {entrando ? 'Entrando...' : 'Entrar no painel'}
                  </Button>
                  <Button href="#/" size="small" color="inherit">← Voltar ao site</Button>
                </Stack>
              </Box>
            </Paper>
          </Container>
        </Box>
      </ThemeProvider>
    );
  }

  const leadsFiltrados = leads.filter((l) => {
    if (filtroOrigemLead !== 'todas' && (l.origem || 'Simulador') !== filtroOrigemLead) return false;
    const q = buscaLead.trim().toLowerCase();
    if (!q) return true;
    return (
      l.nome.toLowerCase().includes(q) ||
      l.whatsapp.includes(q) ||
      (l.cidade ?? '').toLowerCase().includes(q) ||
      (l.origem ?? '').toLowerCase().includes(q) ||
      (l.segmento_interesse ?? '').toLowerCase().includes(q)
    );
  });

  const exCredito = 100000;
  const exEntradaOrig = 30000;
  const exEntradaFinal = exEntradaOrig + exCredito * ((Number(form.percentual_contempladas) || 0) / 100);

  const DRAWER_W = 264;
  const pode = (perm: PermissaoKey) => temPermissao(usuarioAtual, perm);

  // Caso usuário esteja bloqueado/inativo no perfil
  if (usuarioAtual && !usuarioAtual.ativo) {
    return (
      <ThemeProvider theme={crmTheme}>
        <Box sx={{ minHeight: '100vh', bgcolor: NAVY, display: 'flex', alignItems: 'center', py: 6 }}>
          <Container maxWidth="xs">
            <Paper elevation={10} sx={{ p: 4, borderRadius: 3.5, textAlign: 'center' }}>
              <LockIcon color="error" sx={{ fontSize: 44, mb: 1 }} />
              <Typography variant="h6" fontWeight={700} mb={1}>Acesso suspenso</Typography>
              <Typography variant="body2" color="text.secondary" mb={3}>
                Seu usuário ({usuarioAtual.email}) está desativado. Entre em contato com o administrador.
              </Typography>
              <Button variant="contained" fullWidth onClick={sair}>Sair</Button>
            </Paper>
          </Container>
        </Box>
      </ThemeProvider>
    );
  }

  const menuCrmBase: { id: number; label: string; icon: JSX.Element; badge?: number; perm: PermissaoKey }[] = [
    { id: 11, label: 'Dashboard', icon: <DashboardIcon fontSize="small" />, perm: 'funil_ver' },
    { id: 0, label: 'Funil de Vendas', icon: <ViewKanbanIcon fontSize="small" />, badge: leads.length, perm: 'funil_ver' },
    { id: 1, label: 'Leads (Lista)', icon: <PeopleIcon fontSize="small" />, perm: 'funil_ver' },
    { id: 9, label: 'Distribuição de Leads', icon: <AltRouteIcon fontSize="small" />, badge: equipes.length || undefined, perm: 'distribuicao_gerenciar' },
    { id: 10, label: 'Usuários & Permissões', icon: <ManageAccountsIcon fontSize="small" />, badge: usuarios.length || undefined, perm: 'usuarios_gerenciar' },
    { id: 2, label: 'Candidatos', icon: <WorkIcon fontSize="small" />, badge: candidatos.length, perm: 'candidatos_ver' },
    { id: 3, label: 'Config. do Funil', icon: <TuneIcon fontSize="small" />, badge: funis.length || undefined, perm: 'funil_config' },
  ];
  const itensMenuCrm = menuCrmBase.filter((i) => pode(i.perm));

  const menuSiteBase: { id: number; label: string; icon: JSX.Element; perm: PermissaoKey }[] = [
    { id: 4, label: 'Empresa & Contatos', icon: <BusinessIcon fontSize="small" />, perm: 'site_config' },
    { id: 5, label: 'Contempladas (%)', icon: <PercentIcon fontSize="small" />, perm: 'site_config' },
    { id: 6, label: 'Cabeçalhos & Cards', icon: <ImageIcon fontSize="small" />, perm: 'site_config' },
    { id: 7, label: 'Banner Rotativo', icon: <ViewCarouselIcon fontSize="small" />, perm: 'site_config' },
    { id: 8, label: 'Segmentos & MicroWhats', icon: <CategoryIcon fontSize="small" />, perm: 'site_config' },
  ];
  const itensMenuSite = menuSiteBase.filter((i) => pode(i.perm));

  const todosItensVisiveis = [...itensMenuCrm, ...itensMenuSite];
  const abaAtualObj = todosItensVisiveis.find((i) => i.id === aba) || todosItensVisiveis[0];
  const abaEfetiva = abaAtualObj?.id ?? 0;
  const abaConfigSite = abaEfetiva >= 4 && abaEfetiva <= 8;

  const conteudoSidebar = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: M3.surfaceContainer, color: '#1F1F1F' }}>
      <Box sx={{ px: 2.5, pt: 2.75, pb: 2 }}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 1.5,
              bgcolor: NAVY,
              color: GOLD,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: CRM_DISPLAY_FONT,
              fontWeight: 800,
              fontSize: 15,
              flexShrink: 0,
            }}
          >
            V3
          </Box>
          <Box minWidth={0}>
            <Typography variant="subtitle1" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, lineHeight: 1.15, color: '#1F1F1F' }} noWrap>
              {form.nome_marca}
            </Typography>
            <Typography variant="caption" sx={{ color: '#444746', fontWeight: 500 }}>
              CRM & Gestão Comercial
            </Typography>
          </Box>
        </Stack>
      </Box>

      <List sx={{ px: 1.5, py: 0.5, flex: 1, overflowY: 'auto' }}>
        <Typography variant="overline" sx={{ px: 1.75, pt: 1, pb: 0.75, display: 'block', color: '#444746', fontSize: 10.5 }}>
          Atendimento & Gestão
        </Typography>
        {itensMenuCrm.map((item) => {
          const ativo = abaEfetiva === item.id;
          return (
            <ListItemButton
              key={item.label}
              selected={ativo}
              onClick={() => { setAba(item.id); setMenuMobile(false); }}
              sx={{
                borderRadius: 1.25,
                mb: 0.5,
                py: 1,
                px: 1.75,
                bgcolor: ativo ? `${M3.primaryContainer} !important` : 'transparent',
                color: ativo ? M3.onPrimaryContainer : '#444746',
                transition: `all 160ms ${M3.motion}`,
                '&:hover': { bgcolor: ativo ? M3.primaryContainer : 'rgba(11, 87, 208, 0.06)', color: '#1F1F1F' },
              }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: ativo ? M3.onPrimaryContainer : '#444746' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: 13.5, fontWeight: ativo ? 700 : 500 }}
              />
              {item.badge !== undefined && (
                <Chip
                  label={item.badge}
                  size="small"
                  sx={{
                    height: 20, minWidth: 24, fontSize: 11, fontWeight: 700, borderRadius: 999,
                    bgcolor: ativo ? '#fff' : M3.surfaceContainerHigh,
                    color: ativo ? M3.onPrimaryContainer : '#444746',
                  }}
                />
              )}
            </ListItemButton>
          );
        })}

        {itensMenuSite.length > 0 && (
          <>
            <Divider sx={{ my: 1.5, mx: 1, borderColor: M3.outlineVariant }} />
            <Typography variant="overline" sx={{ px: 1.75, pb: 0.75, display: 'block', color: '#444746', fontSize: 10.5 }}>
              Site Institucional
            </Typography>
            {itensMenuSite.map((item) => {
              const ativo = abaEfetiva === item.id;
              return (
                <ListItemButton
                  key={item.label}
                  selected={ativo}
                  onClick={() => { setAba(item.id); setMenuMobile(false); }}
                  sx={{
                    borderRadius: 1.25,
                    mb: 0.5,
                    py: 1,
                    px: 1.75,
                    bgcolor: ativo ? `${M3.primaryContainer} !important` : 'transparent',
                    color: ativo ? M3.onPrimaryContainer : '#444746',
                    transition: `all 160ms ${M3.motion}`,
                    '&:hover': { bgcolor: ativo ? M3.primaryContainer : 'rgba(11, 87, 208, 0.06)', color: '#1F1F1F' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 34, color: ativo ? M3.onPrimaryContainer : '#444746' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: 13.5, fontWeight: ativo ? 700 : 500 }}
                  />
                </ListItemButton>
              );
            })}
          </>
        )}
      </List>

      <Box sx={{ p: 2, borderTop: `1px solid ${M3.outlineVariant}` }}>
        {usuarioAtual && (
          <Box sx={{ mb: 1.25, px: 0.5 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5} mb={0.5}>
              <Typography variant="caption" sx={{ color: '#1F1F1F', fontWeight: 700 }} noWrap title={usuarioAtual.nome}>
                {usuarioAtual.nome}
              </Typography>
              <Chip
                size="small"
                label={ROLE_META[usuarioAtual.role].label}
                sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: ROLE_META[usuarioAtual.role].bg, color: ROLE_META[usuarioAtual.role].color }}
              />
            </Stack>
            <Tooltip title="Clique para ativar ou pausar o recebimento automático de novos leads">
              <Chip
                size="small"
                clickable
                onClick={alternarMinhaFila}
                icon={usuarioAtual.disponivel_fila ? <PlayArrowIcon sx={{ fontSize: 14 }} /> : <PauseIcon sx={{ fontSize: 14 }} />}
                label={usuarioAtual.disponivel_fila ? 'Na fila de leads' : 'Fila pausada'}
                sx={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  fontWeight: 700,
                  fontSize: 11.5,
                  bgcolor: usuarioAtual.disponivel_fila ? '#DCFCE7' : '#FEF3C7',
                  color: usuarioAtual.disponivel_fila ? '#15803D' : '#B45309',
                }}
              />
            </Tooltip>
          </Box>
        )}
        <Typography variant="caption" sx={{ color: '#444746', display: 'block', mb: 1.25, px: 0.5, fontWeight: 500 }} noWrap title={userEmail}>
          {userEmail}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button href="#/" fullWidth size="small" variant="outlined" startIcon={<OpenInNewIcon fontSize="small" />} sx={{ bgcolor: '#fff' }}>
            Site
          </Button>
          <Button fullWidth size="small" color="inherit" startIcon={<LogoutIcon fontSize="small" />} onClick={sair} sx={{ color: '#444746' }}>
            Sair
          </Button>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <ThemeProvider theme={crmTheme}>
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: '#F8FAFC',
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
        fontFeatureSettings: '"cv02", "cv03", "cv04", "cv11"',
      }}
    >
      {/* Sidebar fixa no desktop */}
      <Box component="nav" sx={{ width: { md: DRAWER_W }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={menuMobile}
          onClose={() => setMenuMobile(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_W, border: 0 } }}
        >
          {conteudoSidebar}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: DRAWER_W, border: 0 } }}
        >
          {conteudoSidebar}
        </Drawer>
      </Box>

      {/* Conteúdo principal à direita */}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', pb: 5, bgcolor: M3.surfaceContainer }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: M3.surfaceContainer, color: '#1F1F1F', borderBottom: 'none' }}>
          <Toolbar sx={{ justifyContent: 'space-between', gap: 2, minHeight: { xs: 56, md: 64 }, px: { xs: 2, md: 3.5 } }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <IconButton onClick={() => setMenuMobile(true)} sx={{ display: { md: 'none' }, color: '#1F1F1F' }} aria-label="Abrir menu">
                <MenuIcon />
              </IconButton>
              <Typography variant="h5" sx={{ fontFamily: CRM_DISPLAY_FONT, fontWeight: 700, color: '#1F1F1F' }}>
                {abaAtualObj?.label}
              </Typography>
            </Stack>
            {abaConfigSite && (
              <Button
                variant="contained"
                color="primary"
                size="small"
                startIcon={<SaveIcon />}
                onClick={salvarConfiguracoes}
                disabled={salvando}
              >
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            )}
          </Toolbar>
        </AppBar>

        <Container maxWidth={false} sx={{ maxWidth: abaEfetiva === 0 ? '100%' : 1440, pt: 0.5, px: { xs: 1.5, sm: 2.5, md: 3 } }}>
          {/* KPIs rápidos do site (ocultos no Dashboard, Kanban, Config Funil, Distribuição e Usuários que possuem KPIs próprios) */}
          {abaEfetiva !== 11 && abaEfetiva !== 0 && abaEfetiva !== 3 && abaEfetiva !== 9 && abaEfetiva !== 10 && (
            <Grid container spacing={2} mb={2.5}>
              {[
                ['Total de Leads', leads.length.toString()],
                ['Candidatos (RH)', candidatos.length.toString()],
                ['% Contempladas', `+${Number(form.percentual_contempladas || 0).toFixed(1).replace('.', ',')}%`],
                ['WhatsApp ativo', form.whatsapp_exibicao || form.whatsapp],
              ].map(([k, v]) => (
                <Grid item xs={6} lg={3} key={k}>
                  <Paper elevation={0} sx={{ p: 2.25, borderRadius: 1.5, border: `1px solid ${M3.outlineVariant}`, bgcolor: '#fff' }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>{k}</Typography>
                    <Typography variant="h5" fontWeight={700} color="#1F1F1F" noWrap>{v}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          )}

          {/* ABA 11: DASHBOARD EXECUTIVO */}
          {abaEfetiva === 11 ? (
            <AdminDashboard
              leads={leads}
              funis={funis}
              etapas={etapas}
              usuarios={usuarios}
              logsDistribuicao={logsDistribuicao}
              loading={loadingDados}
              podeVerTodos={pode('leads_ver_todos')}
              onRecarregar={carregarDados}
              onIrParaFunil={() => setAba(0)}
              onAbrirLead={(l) => setLeadAberto(l)}
            />
          ) : (
          <Paper elevation={0} sx={{ borderRadius: 2, border: `1px solid ${M3.outlineVariant}`, overflow: 'hidden', bgcolor: '#fff' }}>
            <Box sx={{ p: { xs: 2, md: abaEfetiva === 0 ? 3 : 3.5 } }}>
            {/* ABA 0: FUNIL DE VENDAS (KANBAN) */}
            {abaEfetiva === 0 && (
              <FunilKanban
                funis={funis}
                etapas={etapas}
                leads={leads}
                funilSelecionadoId={funilSelecionadoId}
                nomeMarca={form.nome_marca}
                userEmail={userEmail}
                loading={loadingDados}
                onSelecionarFunil={setFunilSelecionadoId}
                onAbrirConfig={() => setAba(3)}
                onAbrirLead={(l) => setLeadAberto(l)}
                onLeadMovido={(leadId, funilId, novaEtapaId) => {
                  setLeads((prev) => prev.map((x) => (x.id === leadId ? { ...x, funil_id: funilId, etapa_id: novaEtapaId } : x)));
                }}
                onRecarregarTudo={carregarDados}
                onToast={(msg, tipo = 'success') => setToast({ msg, tipo })}
              />
            )}

            {/* ABA 1: LEADS (LISTA) */}
            {abaEfetiva === 1 && (
              <Box>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} mb={3}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                    <TextField size="small" placeholder="Buscar por nome, telefone, cidade ou segmento..." value={buscaLead} onChange={(e) => setBuscaLead(e.target.value)} sx={{ minWidth: { sm: 300 } }} />
                    <TextField
                      select
                      size="small"
                      label="Origem (TAG)"
                      value={filtroOrigemLead}
                      onChange={(e) => setFiltroOrigemLead(e.target.value)}
                      sx={{ minWidth: 165 }}
                    >
                      <MenuItem value="todas">Todas as TAGs</MenuItem>
                      {ORIGENS_LEAD.map((o) => (
                        <MenuItem key={o} value={o}>{o}</MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Button size="small" variant="outlined" startIcon={<ViewKanbanIcon />} onClick={() => setAba(0)}>Ver no Kanban</Button>
                    <Button size="small" variant="outlined" startIcon={<RefreshIcon />} onClick={carregarDados} disabled={loadingDados}>Atualizar</Button>
                    {pode('leads_exportar') && (
                      <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={exportarLeadsCSV} disabled={!leads.length}>Exportar CSV</Button>
                    )}
                  </Stack>
                </Stack>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                        {['Data', 'Origem (TAG)', 'Nome', 'Responsável', 'WhatsApp', 'Etapa no Funil', 'Simulação / Interesse', 'Ações'].map((h) => (
                          <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {leadsFiltrados.length === 0 ? (
                        <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>Nenhum lead encontrado.</TableCell></TableRow>
                      ) : (
                        leadsFiltrados.map((l) => {
                          const sim = l.simulacoes?.[0];
                          const etapaObj = etapas.find((e) => e.id === l.etapa_id);
                          const om = metaOrigem(l.origem);
                          const num = l.whatsapp.replace(/\D/g, '');
                          const zapCli = `https://wa.me/${num.startsWith('55') ? num : '55' + num}?text=${encodeURIComponent(`Olá ${l.nome}, tudo bem? Aqui é da ${form.nome_marca}!`)}`;
                          return (
                            <TableRow key={l.id} hover sx={{ cursor: 'pointer' }} onClick={() => setLeadAberto(l)}>
                              <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>{fmtData(l.created_at)}</TableCell>
                              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                <Chip
                                  size="small"
                                  label={om.label}
                                  sx={{ height: 22, fontSize: 11, fontWeight: 800, bgcolor: om.bg, color: om.color, border: `1px solid ${om.border}` }}
                                />
                              </TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>{l.nome}</TableCell>
                              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                {l.responsavel ? (
                                  <Chip size="small" label={l.responsavel} variant="outlined" sx={{ height: 22, fontSize: 11, fontWeight: 600 }} />
                                ) : (
                                  <Typography variant="caption" color="warning.main" fontWeight={600}>Sem dono</Typography>
                                )}
                              </TableCell>
                              <TableCell sx={{ whiteSpace: 'nowrap' }}>{l.whatsapp}</TableCell>
                              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                {etapaObj ? (
                                  <Chip
                                    size="small"
                                    label={etapaObj.nome}
                                    sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: `${etapaObj.cor}1A`, color: etapaObj.cor, border: `1px solid ${etapaObj.cor}44` }}
                                  />
                                ) : (
                                  <Typography variant="caption" color="text.disabled">—</Typography>
                                )}
                              </TableCell>
                              <TableCell sx={{ fontSize: 12 }}>
                                {sim
                                  ? `${sim.categoria} · ${brl(sim.valor_carta)} (${sim.prazo_meses}x ${brl(sim.parcela_estimada)})`
                                  : l.segmento_interesse
                                    ? `Interesse: ${l.segmento_interesse}`
                                    : 'Sem detalhes'}
                              </TableCell>
                              <TableCell sx={{ whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                                <Tooltip title="Abrir detalhes do lead">
                                  <IconButton size="small" color="primary" onClick={() => setLeadAberto(l)}><VisibilityIcon fontSize="small" /></IconButton>
                                </Tooltip>
                                <Tooltip title="Chamar no WhatsApp">
                                  <IconButton size="small" color="secondary" href={zapCli} target="_blank"><WhatsAppIcon fontSize="small" /></IconButton>
                                </Tooltip>
                                {pode('leads_excluir') && (
                                  <Tooltip title="Excluir">
                                    <IconButton size="small" color="error" onClick={() => excluirLead(l.id)}><DeleteIcon fontSize="small" /></IconButton>
                                  </Tooltip>
                                )}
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

            {/* ABA 2: CANDIDATOS */}
            {abaEfetiva === 2 && (
              <Box>
                <Stack direction="row" justifyContent="flex-end" mb={2}>
                  <Button size="small" variant="outlined" startIcon={<RefreshIcon />} onClick={carregarDados} disabled={loadingDados}>Atualizar</Button>
                </Stack>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                        {['Data', 'Candidato', 'Contato', 'Área / Cidade', 'Experiência', 'Currículo / Ações'].map((h) => (
                          <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {candidatos.length === 0 ? (
                        <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>Nenhuma candidatura recebida ainda.</TableCell></TableRow>
                      ) : (
                        candidatos.map((c) => (
                          <TableRow key={c.id} hover>
                            <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>{fmtData(c.created_at)}</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>{c.nome}</TableCell>
                            <TableCell sx={{ fontSize: 12 }}>{c.telefone}<br />{c.email}</TableCell>
                            <TableCell sx={{ fontSize: 12 }}>{c.area_interesse || '—'}<br />{c.cidade || ''}</TableCell>
                            <TableCell sx={{ fontSize: 12, maxWidth: 260, whiteSpace: 'pre-line' }}>{c.experiencia || '—'}</TableCell>
                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                              {c.curriculo_path && (
                                <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={() => baixarCurriculo(c.curriculo_path!)} sx={{ mr: 1 }}>
                                  Currículo
                                </Button>
                              )}
                              <IconButton size="small" color="error" onClick={() => excluirCandidato(c.id)}><DeleteIcon fontSize="small" /></IconButton>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {/* ABA 3: CONFIGURAÇÕES DO FUNIL */}
            {abaEfetiva === 3 && (
              <FunilConfig
                funis={funis}
                etapas={etapas}
                leads={leads}
                funilSelecionadoId={funilSelecionadoId}
                onSelecionarFunil={setFunilSelecionadoId}
                onIrParaKanban={() => setAba(0)}
                onRecarregarTudo={carregarDados}
                onToast={(msg, tipo = 'success') => setToast({ msg, tipo })}
              />
            )}

            {/* ABA 4: EMPRESA & CONTATOS */}
            {abaEfetiva === 4 && (
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Typography variant="h6" fontWeight={800} color="primary">Identidade e Contatos</Typography>
                  <Typography variant="body2" color="text.secondary">Essas informações atualizam automaticamente o cabeçalho, rodapé, página de contato, política de privacidade e todos os links de WhatsApp.</Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField fullWidth size="small" label="Nome da marca / Razão social" value={form.nome_marca} onChange={(e) => setForm({ ...form, nome_marca: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField fullWidth size="small" label="WhatsApp (só dígitos com DDI 55)" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} helperText="Ex.: 557587099988" />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField fullWidth size="small" label="WhatsApp exibição" value={form.whatsapp_exibicao} onChange={(e) => setForm({ ...form, whatsapp_exibicao: e.target.value })} helperText="Ex.: (75) 8709-9988" />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField fullWidth size="small" label="CNPJ" value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField fullWidth size="small" label="E-mail comercial (opcional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField fullWidth size="small" label="Instagram (ex: @vx3consorcios)" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth size="small" label="Endereço completo" value={form.endereco} onChange={(e) => setForm({ ...form, endereco: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth size="small" label="Horário de atendimento" value={form.horario} onChange={(e) => setForm({ ...form, horario: e.target.value })} />
                </Grid>

                <Grid item xs={12}><Divider /></Grid>
                <Grid item xs={12}>
                  <Typography variant="h6" fontWeight={800} color="primary">Textos Principais</Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth size="small" label="Título da Home (parte branca)" value={form.hero_titulo} onChange={(e) => setForm({ ...form, hero_titulo: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth size="small" label="Título da Home (destaque dourado)" value={form.hero_destaque} onChange={(e) => setForm({ ...form, hero_destaque: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth size="small" label="Subtítulo da Home" value={form.hero_subtitulo} onChange={(e) => setForm({ ...form, hero_subtitulo: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth size="small" multiline minRows={3} label="Texto de Quem Somos" value={form.quem_somos_texto} onChange={(e) => setForm({ ...form, quem_somos_texto: e.target.value })} />
                </Grid>
              </Grid>
            )}

            {/* ABA 5: CONTEMPLADAS (%) */}
            {abaEfetiva === 5 && (
              <Grid container spacing={3} maxWidth={720}>
                <Grid item xs={12}>
                  <Typography variant="h6" fontWeight={800} color="primary">Regra de Preço das Cartas Contempladas</Typography>
                  <Typography variant="body2" color="text.secondary" mt={0.5}>
                    Percentual aplicado sobre o <b>valor do crédito</b> e somado automaticamente à entrada original de cada cota exibida no site.
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    inputProps={{ step: '0.5', min: '0', max: '50' }}
                    label="Percentual sobre o crédito (%)"
                    value={form.percentual_contempladas}
                    onChange={(e) => setForm({ ...form, percentual_contempladas: Number(e.target.value) })}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Paper variant="outlined" sx={{ p: 2.5, bgcolor: '#F0FDF4', borderColor: '#86EFAC' }}>
                    <Typography variant="subtitle2" fontWeight={800} color="secondary.main">Prévia do cálculo ao vivo</Typography>
                    <Typography variant="body2" mt={1}>
                      Crédito: <b>{brl(exCredito)}</b> · Entrada original: <b>{brl(exEntradaOrig)}</b>
                    </Typography>
                    <Typography variant="body2">
                      Acréscimo ({Number(form.percentual_contempladas || 0)}% do crédito): <b>+{brl(exCredito * ((Number(form.percentual_contempladas) || 0) / 100))}</b>
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="primary" mt={1}>
                      Entrada exibida no site: {brl(exEntradaFinal)}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            )}

            {/* ABA 6: CABEÇALHOS, IMAGENS & CARDS */}
            {abaEfetiva === 6 && (
              <Stack spacing={4}>
                <Box>
                  <Typography variant="h6" fontWeight={800} color="primary" mb={0.5}>Logo e Cabeçalhos das Seções</Typography>
                  <Typography variant="body2" color="text.secondary" mb={2.5}>
                    Altere a logo da marca e a imagem de fundo do cabeçalho de cada página do site.
                  </Typography>
                  <Grid container spacing={3}>
                    {([
                      ['logo', 'Logo da Marca (PNG/SVG transparente — opcional)'],
                      ['header_quem_somos', 'Cabeçalho — Quem Somos'],
                      ['header_imoveis', 'Cabeçalho — Imóveis'],
                      ['header_veiculos', 'Cabeçalho — Veículos'],
                      ['header_servicos', 'Cabeçalho — Serviços'],
                      ['header_contempladas', 'Cabeçalho — Cartas Contempladas'],
                      ['header_como_funciona', 'Cabeçalho — Como Funciona'],
                      ['header_simulacao', 'Cabeçalho — Simulação'],
                      ['header_contato', 'Cabeçalho — Contato'],
                      ['trabalhe_capa', 'Cabeçalho — Trabalhe Conosco'],
                    ] as [keyof SiteImagensConfig, string][]).map(([chave, label]) => (
                      <Grid item xs={12} md={6} key={chave}>
                        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
                          <Typography fontWeight={700} fontSize={14} mb={1.5}>{label}</Typography>
                          {form.imagens[chave] && (
                            <Box
                              component="img"
                              src={form.imagens[chave]}
                              alt={label}
                              sx={{ width: '100%', height: 130, objectFit: chave === 'logo' ? 'contain' : 'cover', borderRadius: 2, bgcolor: chave === 'logo' ? NAVY : '#0B1F3A', p: chave === 'logo' ? 1.5 : 0, mb: 1.5 }}
                            />
                          )}
                          <Stack direction="row" spacing={1} alignItems="center">
                            <TextField
                              fullWidth
                              size="small"
                              label="URL da imagem"
                              value={form.imagens[chave] || ''}
                              onChange={(e) => setForm({ ...form, imagens: { ...form.imagens, [chave]: e.target.value } })}
                            />
                            <Button component="label" variant="outlined" size="small" startIcon={<UploadFileIcon />} disabled={uploadingKey === chave} sx={{ whiteSpace: 'nowrap' }}>
                              {uploadingKey === chave ? '...' : 'Enviar'}
                              <input
                                hidden
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const url = await uploadAsset(f, chave);
                                  if (url) setForm((p) => ({ ...p, imagens: { ...p.imagens, [chave]: url } }));
                                }}
                              />
                            </Button>
                          </Stack>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Box>

                <Divider />

                <Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                    <Box>
                      <Typography variant="h6" fontWeight={800} color="primary">Cards de Produtos (Página Inicial)</Typography>
                      <Typography variant="body2" color="text.secondary">Edite textos, links ou troque as fotos dos cards.</Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<AddIcon />}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          cards_produtos: [...p.cards_produtos, { titulo: 'Novo Produto', descricao: 'Descrição do consórcio.', rota: '/simulacao', imagem: '/img/imovel.jpg' }],
                        }))
                      }
                    >
                      Adicionar card
                    </Button>
                  </Stack>

                  <Grid container spacing={3}>
                    {form.cards_produtos.map((card, idx) => (
                      <Grid item xs={12} md={4} key={idx}>
                        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
                          <Box
                            component="img"
                            src={card.imagem}
                            alt={card.titulo}
                            sx={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 2, mb: 2, bgcolor: '#F1F5F9' }}
                          />
                          <Stack spacing={1.5}>
                            <TextField fullWidth size="small" label="Título" value={card.titulo} onChange={(e) => atualizarCard(idx, { titulo: e.target.value })} />
                            <TextField fullWidth size="small" multiline minRows={2} label="Descrição" value={card.descricao} onChange={(e) => atualizarCard(idx, { descricao: e.target.value })} />
                            <TextField fullWidth size="small" label="Rota (ex: /imoveis)" value={card.rota} onChange={(e) => atualizarCard(idx, { rota: e.target.value })} />
                            <Stack direction="row" spacing={1}>
                              <TextField fullWidth size="small" label="URL da imagem" value={card.imagem} onChange={(e) => atualizarCard(idx, { imagem: e.target.value })} />
                              <Button component="label" variant="outlined" size="small" disabled={uploadingKey === `card_${idx}`}>
                                {uploadingKey === `card_${idx}` ? '...' : 'Foto'}
                                <input
                                  hidden
                                  type="file"
                                  accept="image/*"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    const url = await uploadAsset(f, `card_${idx}`);
                                    if (url) atualizarCard(idx, { imagem: url });
                                  }}
                                />
                              </Button>
                            </Stack>
                            {form.cards_produtos.length > 1 && (
                              <Button
                                size="small"
                                color="error"
                                startIcon={<DeleteIcon />}
                                onClick={() => setForm((p) => ({ ...p, cards_produtos: p.cards_produtos.filter((_, i) => i !== idx) }))}
                              >
                                Remover card
                              </Button>
                            )}
                          </Stack>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </Stack>
            )}

            {/* ABA 7: BANNER ROTATIVO (HOME) */}
            {abaEfetiva === 7 && (
              <AbaBannersHome
                form={form}
                setForm={setForm}
                uploadingKey={uploadingKey}
                uploadAsset={uploadAsset}
              />
            )}

            {/* ABA 8: SEGMENTOS & MICRO WHATSAPP */}
            {abaEfetiva === 8 && (
              <AbaSegmentosEMicroWhats
                form={form}
                setForm={setForm}
              />
            )}

            {/* ABA 9: DISTRIBUIÇÃO AUTOMÁTICA DE LEADS */}
            {abaEfetiva === 9 && pode('distribuicao_gerenciar') && (
              <AdminDistribuicao
                equipes={equipes}
                membros={equipeMembros}
                regras={regrasDistribuicao}
                logs={logsDistribuicao}
                usuarios={usuarios}
                leads={leads}
                onRecarregar={carregarDados}
                onToast={(msg, tipo = 'success') => setToast({ msg, tipo })}
              />
            )}

            {/* ABA 10: USUÁRIOS & PERMISSÕES */}
            {abaEfetiva === 10 && pode('usuarios_gerenciar') && (
              <AdminUsuarios
                usuarios={usuarios}
                usuarioAtual={usuarioAtual}
                onRecarregar={carregarDados}
                onToast={(msg, tipo = 'success') => setToast({ msg, tipo })}
              />
            )}
            </Box>
          </Paper>
          )}
        </Container>
      </Box>

      <LeadDetailDrawer
        lead={leadAberto}
        open={Boolean(leadAberto)}
        onClose={() => setLeadAberto(null)}
        funis={funis}
        etapas={etapas}
        nomeMarca={form.nome_marca}
        userEmail={userEmail}
        usuarios={usuarios}
        podeReatribuir={pode('leads_reatribuir')}
        podeExcluir={pode('leads_excluir')}
        onLeadAtualizado={(atualizado) => {
          setLeads((prev) => prev.map((x) => (x.id === atualizado.id ? atualizado : x)));
          setLeadAberto(atualizado);
        }}
        onLeadExcluido={(id) => {
          setLeads((prev) => prev.filter((x) => x.id !== id));
          setLeadAberto(null);
        }}
        onToast={(msg, tipo = 'success') => setToast({ msg, tipo })}
      />

      <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast(null)}>
        <Alert severity={toast?.tipo ?? 'success'} onClose={() => setToast(null)} variant="filled">
          {toast?.msg}
        </Alert>
      </Snackbar>
    </Box>
    </ThemeProvider>
  );
}

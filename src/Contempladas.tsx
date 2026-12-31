import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Container, Dialog, DialogActions,
  DialogContent, DialogTitle, Divider, Grid, IconButton, InputAdornment, MenuItem, Paper,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField,
  Tooltip, Typography,
} from '@mui/material';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import RefreshIcon from '@mui/icons-material/Refresh';
import DownloadIcon from '@mui/icons-material/Download';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CloseIcon from '@mui/icons-material/Close';
import FunctionsIcon from '@mui/icons-material/Functions';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import HandymanIcon from '@mui/icons-material/Handyman';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SearchIcon from '@mui/icons-material/Search';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import SavingsIcon from '@mui/icons-material/Savings';
import PaymentsIcon from '@mui/icons-material/Payments';
import { GOLD, NAVY } from './Layout';
import { useSiteConfig } from './SiteConfigContext';
import { trackWhatsAppClick } from './analytics';

export interface CotaContemplada {
  codigo: string;
  administradora_nome: string;
  segmento: string;
  credito: number;
  entrada: number;
  prazo: number;
  parcela: number;
  transferencia: number;
  observacao_publica?: string | null;
}

const SB_URL = import.meta.env.VITE_CONTEMPLADAS_URL || 'https://cbwtzvjklmrokdexlkyy.supabase.co';
const SB_KEY = import.meta.env.VITE_CONTEMPLADAS_KEY || 'sb_publishable_tCzD8qwowzMKit5x1qUhJw_Us6rjBYd';
const CAMPOS = 'codigo,administradora_nome,segmento,credito,entrada,prazo,parcela,transferencia,observacao_publica';

let cacheCotasCruas: CotaContemplada[] | null = null;

async function buscarTodasCotasCruas(): Promise<CotaContemplada[]> {
  const acc: CotaContemplada[] = [];
  for (let page = 0; page <= 20; page++) {
    const url = `${SB_URL}/rest/v1/cotas?select=${CAMPOS}&publicar=eq.true&status=eq.dispon%C3%ADvel&order=credito.desc&limit=1000&offset=${page * 1000}`;
    const res = await fetch(url, {
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
    });
    if (!res.ok) throw new Error(`Erro ${res.status} ao carregar cartas contempladas.`);
    const lote: CotaContemplada[] = await res.json();
    acc.push(...lote);
    if (lote.length < 1000) break;
  }
  cacheCotasCruas = acc;
  return acc;
}

function useCotas() {
  const { config } = useSiteConfig();
  const [cruas, setCruas] = useState<CotaContemplada[]>(cacheCotasCruas ?? []);
  const [loading, setLoading] = useState(!cacheCotasCruas);
  const [erro, setErro] = useState('');

  const carregar = async (forcar = false) => {
    if (!forcar && cacheCotasCruas) {
      setCruas(cacheCotasCruas);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErro('');
    try {
      const dados = await buscarTodasCotasCruas();
      setCruas(dados);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar as cotas agora.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregar(false);
  }, []);

  const fator = (Number(config.percentual_contempladas) || 0) / 100;
  const cotas = useMemo(
    () =>
      cruas.map((c) => ({
        ...c,
        entrada: Number(((Number(c.entrada) || 0) + (Number(c.credito) || 0) * fator).toFixed(2)),
      })),
    [cruas, fator],
  );

  return { cotas, loading, erro, recarregar: () => carregar(true) };
}

const brl0 = (v: number) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl2 = (v: number) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });

function numBR(v: string): number {
  const t = v.replace(/[R$\s]/g, '');
  if (!t) return 0;
  if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.')) || 0;
  return Number(t.replace(/\./g, '')) || 0;
}

const CORES_ADM = [NAVY, '#1E3A66', '#166534', '#92400E', '#155E75', '#374151', '#78350F', '#0F766E'];
function corAdm(nome: string) {
  let h = 0;
  for (let i = 0; i < nome.length; i++) h = (h * 31 + nome.charCodeAt(i)) | 0;
  return CORES_ADM[Math.abs(h) % CORES_ADM.length];
}
function siglaAdm(nome: string) {
  const p = (nome || 'VX').trim().split(/\s+/);
  return p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[0][0] + p[1][0]).toUpperCase();
}

function iconeSeg(seg: string, size = 16) {
  const s = (seg || '').toLowerCase();
  if (s.includes('imóv') || s.includes('imov')) return <HomeWorkIcon sx={{ fontSize: size, color: GOLD }} />;
  if (s.includes('pesad') || s.includes('caminh')) return <LocalShippingIcon sx={{ fontSize: size, color: GOLD }} />;
  if (s.includes('serv')) return <HandymanIcon sx={{ fontSize: size, color: GOLD }} />;
  return <DirectionsCarIcon sx={{ fontSize: size, color: GOLD }} />;
}

function msgWhatsCota(c: CotaContemplada) {
  return `Olá! Me interesso pela cota contemplada ${c.codigo} (${c.segmento}, ${c.administradora_nome}), crédito ${brl2(c.credito)}, entrada ${brl2(c.entrada)} e ${c.prazo}x de ${brl2(c.parcela)}, que vi no site da Vx3 Consórcios.`;
}

function msgWhatsJuncao(lista: CotaContemplada[]) {
  const cred = lista.reduce((a, c) => a + Number(c.credito || 0), 0);
  const ent = lista.reduce((a, c) => a + Number(c.entrada || 0), 0);
  const cods = lista.map((c) => `${c.codigo} (${c.administradora_nome} - ${brl0(c.credito)})`).join(', ');
  return `Olá! Tenho interesse na junção de ${lista.length} cotas contempladas no site da Vx3 Consórcios:\n${cods}\nCrédito total: ${brl2(cred)} | Entrada total: ${brl2(ent)}.`;
}

function baixarExcel(lista: CotaContemplada[]) {
  const cab = ['Código', 'Categoria', 'Crédito', 'Entrada', 'Nº Parcelas', 'Vlr Parcela', 'Saldo Devedor', 'Transferência', '% Entrada', 'Administradora'];
  const linhas = lista.map((c) => {
    const saldo = (Number(c.prazo) || 0) * (Number(c.parcela) || 0);
    const pct = c.credito > 0 ? ((c.entrada / c.credito) * 100).toFixed(1).replace('.', ',') + '%' : '0%';
    return [c.codigo, c.segmento, c.credito, c.entrada, c.prazo, c.parcela, saldo, c.transferencia, pct, c.administradora_nome]
      .map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';');
  });
  const blob = new Blob(['\uFEFF' + [cab.join(';'), ...linhas].join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'cartas-contempladas-vx3.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

const FULL_CONTAINER_SX = { maxWidth: 1680, mx: 'auto', px: { xs: 2, sm: 3, md: 4, xl: 6 } };
const NUM_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' as const };
const INPUT_SX = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#F8FAFC',
    borderRadius: 2.5,
    transition: 'background-color .15s',
    '&.Mui-focused': { bgcolor: '#fff' },
  },
};

/* ---------- Modal de Junção (soma das selecionadas) ---------- */

function ModalJuncao({ open, onClose, selecionadas }: { open: boolean; onClose: () => void; selecionadas: CotaContemplada[] }) {
  const { zapLinkCfg } = useSiteConfig();
  const [copiado, setCopiado] = useState(false);
  const cred = selecionadas.reduce((a, c) => a + Number(c.credito || 0), 0);
  const ent = selecionadas.reduce((a, c) => a + Number(c.entrada || 0), 0);
  const parc = selecionadas.reduce((a, c) => a + Number(c.parcela || 0), 0);
  const saldo = selecionadas.reduce((a, c) => a + (Number(c.prazo) || 0) * (Number(c.parcela) || 0), 0);
  const transf = selecionadas.reduce((a, c) => a + Number(c.transferencia || 0), 0);
  const pct = cred > 0 ? ((ent / cred) * 100).toFixed(1).replace('.', ',') : '0,0';

  const copiar = () => {
    navigator.clipboard.writeText(msgWhatsJuncao(selecionadas));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3.5, overflow: 'hidden' } }}>
      <DialogTitle sx={{ bgcolor: NAVY, color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2 }}>
        <Typography fontWeight={800}>Resultado da junção ({selecionadas.length} cotas)</Typography>
        <Stack direction="row" spacing={0.5}>
          <Tooltip title={copiado ? 'Copiado!' : 'Copiar resumo'}>
            <IconButton onClick={copiar} size="small" sx={{ color: GOLD }}><ContentCopyIcon fontSize="small" /></IconButton>
          </Tooltip>
          <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}><CloseIcon fontSize="small" /></IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ pt: 3 }}>
        <Grid container spacing={2} mb={2.5} mt={0.5}>
          {[
            ['Crédito total', brl2(cred), true],
            ['Entrada total', `${brl2(ent)} (${pct}%)`, false],
            ['Soma das parcelas', brl2(parc), false],
            ['Saldo devedor total', brl2(saldo), false],
            ['Transferência total', brl2(transf), false],
          ].map(([k, v, dest]) => (
            <Grid item xs={12} sm={dest ? 12 : 6} key={k as string}>
              <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2.5, bgcolor: dest ? '#F0FDF4' : '#F8FAFC', borderColor: dest ? '#86EFAC' : '#E2E8F0' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>{k}</Typography>
                <Typography variant={dest ? 'h5' : 'subtitle1'} fontWeight={800} color={dest ? 'secondary.main' : 'primary.main'} sx={NUM_SX}>{v}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
        <Divider sx={{ my: 2 }} />
        <Typography variant="subtitle2" fontWeight={700} mb={1}>Cotas incluídas</Typography>
        <Stack spacing={1}>
          {selecionadas.map((c) => (
            <Stack key={c.codigo} direction="row" justifyContent="space-between" sx={{ fontSize: 13, py: 0.75, borderBottom: '1px solid #F1F5F9' }}>
              <span><b>{c.codigo}</b> · {c.administradora_nome} ({c.segmento})</span>
              <b style={{ fontVariantNumeric: 'tabular-nums' }}>{brl0(c.credito)}</b>
            </Stack>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2.5, bgcolor: '#F8FAFC' }}>
        <Button onClick={copiar} variant="outlined" startIcon={<ContentCopyIcon />}>
          {copiado ? 'Resumo copiado!' : 'Copiar resumo'}
        </Button>
        <Button className="btn-whatsapp-contemplada" data-track="whatsapp-contemplada" href={zapLinkCfg(msgWhatsJuncao(selecionadas))} onClick={() => trackWhatsAppClick('Contempladas Junção', { quantidade_cotas: selecionadas.length })} target="_blank" variant="contained" color="secondary" startIcon={<WhatsAppIcon />}>
          Negociar no WhatsApp
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/* ---------- Motor Principal (largura total, responsivo e moderno) ---------- */

function PainelContempladas({ modoResumo = false }: { modoResumo?: boolean }) {
  const { zapLinkCfg } = useSiteConfig();
  const { cotas, loading, erro, recarregar } = useCotas();
  const [seg, setSeg] = useState('');
  const [adm, setAdm] = useState('');
  const [busca, setBusca] = useState('');
  const [cMin, setCMin] = useState('');
  const [cMax, setCMax] = useState('');
  const [pMax, setPMax] = useState('');
  const [ord, setOrd] = useState<'pentrada' | 'parcela' | 'cred_desc' | 'cred_asc' | 'codigo'>('cred_desc');
  const [limite, setLimite] = useState(modoResumo ? 12 : 60);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);

  const segmentos = useMemo(
    () => Array.from(new Set(cotas.map((c) => c.segmento).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [cotas],
  );
  const administradoras = useMemo(
    () => Array.from(new Set(cotas.map((c) => c.administradora_nome).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [cotas],
  );

  const filtradas = useMemo(() => {
    const min = numBR(cMin);
    const max = numBR(cMax);
    const parcMax = numBR(pMax);
    const usaFaixa = min > 0 && max > 0;
    const q = busca.trim().toLowerCase();

    const list = cotas.filter((c) => {
      if (seg && c.segmento !== seg) return false;
      if (adm && c.administradora_nome !== adm) return false;
      if (usaFaixa && (c.credito < min || c.credito > max)) return false;
      if (!usaFaixa && min > 0 && c.credito < min) return false;
      if (!usaFaixa && max > 0 && c.credito > max) return false;
      if (parcMax > 0 && c.parcela > parcMax) return false;
      if (q && !c.codigo.toLowerCase().includes(q) && !c.administradora_nome.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (ord === 'pentrada') {
        const pa = a.credito > 0 ? a.entrada / a.credito : 99;
        const pb = b.credito > 0 ? b.entrada / b.credito : 99;
        return pa - pb;
      }
      if (ord === 'parcela') return a.parcela - b.parcela;
      if (ord === 'cred_asc') return a.credito - b.credito;
      if (ord === 'codigo') return a.codigo.localeCompare(b.codigo, 'pt-BR');
      return b.credito - a.credito;
    });
  }, [cotas, seg, adm, busca, cMin, cMax, pMax, ord]);

  const mostrar = filtradas.slice(0, limite);
  const selecionadas = useMemo(() => cotas.filter((c) => sel.has(c.codigo)), [cotas, sel]);
  const credTotalFiltradas = useMemo(() => filtradas.reduce((a, c) => a + Number(c.credito || 0), 0), [filtradas]);
  const menorEntrada = useMemo(() => (filtradas.length ? Math.min(...filtradas.map((c) => Number(c.entrada || 0))) : 0), [filtradas]);
  const menorParcela = useMemo(() => (filtradas.length ? Math.min(...filtradas.map((c) => Number(c.parcela || 0))) : 0), [filtradas]);

  const toggleUma = (cod: string) => {
    setSel((prev) => {
      const next = new Set(prev);
      if (next.has(cod)) next.delete(cod); else next.add(cod);
      return next;
    });
  };
  const toggleTodas = (checked: boolean) => {
    if (!checked) setSel(new Set());
    else setSel(new Set(mostrar.map((c) => c.codigo)));
  };
  const limparFiltros = () => {
    setSeg(''); setAdm(''); setBusca(''); setCMin(''); setCMax(''); setPMax(''); setOrd('cred_desc');
  };

  const selCred = selecionadas.reduce((a, c) => a + Number(c.credito || 0), 0);
  const selEnt = selecionadas.reduce((a, c) => a + Number(c.entrada || 0), 0);

  return (
    <Box>
      {/* Pills rápidos de segmento */}
      {!loading && segmentos.length > 0 && (
        <Stack direction="row" spacing={1} mb={2.5} flexWrap="wrap" useFlexGap>
          <Chip
            label={`Todos (${cotas.length.toLocaleString('pt-BR')})`}
            onClick={() => setSeg('')}
            sx={{
              fontWeight: 700, px: 1, height: 36, borderRadius: 2.5,
              bgcolor: seg === '' ? NAVY : '#fff',
              color: seg === '' ? '#fff' : 'text.primary',
              border: '1px solid', borderColor: seg === '' ? NAVY : '#CBD5E1',
              '&:hover': { bgcolor: seg === '' ? NAVY : '#F1F5F9' },
            }}
          />
          {segmentos.map((s) => {
            const ativo = seg === s;
            return (
              <Chip
                key={s}
                icon={iconeSeg(s, 17)}
                label={s}
                onClick={() => setSeg(ativo ? '' : s)}
                sx={{
                  fontWeight: 700, px: 1, height: 36, borderRadius: 2.5,
                  bgcolor: ativo ? NAVY : '#fff',
                  color: ativo ? '#fff' : 'text.primary',
                  border: '1px solid', borderColor: ativo ? NAVY : '#CBD5E1',
                  '&:hover': { bgcolor: ativo ? NAVY : '#F1F5F9' },
                }}
              />
            );
          })}
        </Stack>
      )}

      {/* Card de filtros moderno */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 }, mb: 3, borderRadius: 3.5, bgcolor: '#fff',
          border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(11,31,58,0.05)',
        }}
      >
        <Grid container spacing={2} alignItems="flex-end">
          <Grid item xs={12} sm={6} lg={2}>
            <TextField fullWidth select size="small" label="Segmento" value={seg} onChange={(e) => setSeg(e.target.value)} sx={INPUT_SX}>
              <MenuItem value="">Todos</MenuItem>
              {segmentos.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6} lg={2.2}>
            <TextField fullWidth select size="small" label="Administradora" value={adm} onChange={(e) => setAdm(e.target.value)} sx={INPUT_SX}>
              <MenuItem value="">Todas</MenuItem>
              {administradoras.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6} lg={1.8}>
            <TextField
              fullWidth size="small" label="Código" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: 45132" sx={INPUT_SX}
              InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> }}
            />
          </Grid>
          <Grid item xs={12} sm={6} lg={3}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
              Faixa de crédito
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField fullWidth size="small" value={cMin} onChange={(e) => setCMin(e.target.value)} placeholder="de R$ 100.000" sx={INPUT_SX} />
              <ArrowForwardIcon fontSize="small" sx={{ color: GOLD, flexShrink: 0 }} />
              <TextField fullWidth size="small" value={cMax} onChange={(e) => setCMax(e.target.value)} placeholder="até R$ 500.000" sx={INPUT_SX} />
            </Stack>
          </Grid>
          <Grid item xs={6} lg={1.5}>
            <TextField fullWidth size="small" label="Parcela até" value={pMax} onChange={(e) => setPMax(e.target.value)} placeholder="Sem limite" sx={INPUT_SX} />
          </Grid>
          <Grid item xs={6} lg={1.5}>
            <TextField fullWidth select size="small" label="Ordenar por" value={ord} onChange={(e) => setOrd(e.target.value as typeof ord)} sx={INPUT_SX}>
              <MenuItem value="cred_desc">Maior crédito</MenuItem>
              <MenuItem value="cred_asc">Menor crédito</MenuItem>
              <MenuItem value="pentrada">Menor % entrada</MenuItem>
              <MenuItem value="parcela">Menor parcela</MenuItem>
              <MenuItem value="codigo">Código da cota</MenuItem>
            </TextField>
          </Grid>
        </Grid>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          mt={2.5}
          pt={2}
          sx={{ borderTop: '1px solid #F1F5F9' }}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
            <Button variant="contained" color="primary" size="small" startIcon={<RefreshIcon />} onClick={recarregar} disabled={loading} sx={{ borderRadius: 2 }}>
              Atualizar cotas
            </Button>
            <Button variant="outlined" color="primary" size="small" startIcon={<DownloadIcon />} onClick={() => baixarExcel(filtradas)} disabled={!filtradas.length} sx={{ borderRadius: 2 }}>
              Baixar Excel
            </Button>
            <Button size="small" color="inherit" startIcon={<DeleteOutlineIcon />} onClick={limparFiltros} sx={{ borderRadius: 2, color: 'text.secondary' }}>
              Limpar filtros
            </Button>
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Dica: marque as caixas para <b>somar várias cotas</b> e negociar juntas no WhatsApp.
          </Typography>
        </Stack>
      </Paper>

      {/* Cards de resumo / KPIs modernos com ícones */}
      {!loading && !erro && filtradas.length > 0 && (
        <Grid container spacing={2} mb={3}>
          {[
            ['Cotas disponíveis', filtradas.length.toLocaleString('pt-BR'), <ConfirmationNumberIcon key="1" fontSize="small" />],
            ['Volume total em crédito', brl0(credTotalFiltradas), <AccountBalanceWalletIcon key="2" fontSize="small" />],
            ['Menor entrada', brl0(menorEntrada), <SavingsIcon key="3" fontSize="small" />],
            ['Menor parcela', brl2(menorParcela), <PaymentsIcon key="4" fontSize="small" />],
          ].map(([k, v, icon]) => (
            <Grid item xs={6} lg={3} key={k as string}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 2, md: 2.5 }, borderRadius: 3, bgcolor: '#fff',
                  border: '1px solid #E2E8F0', boxShadow: '0 2px 12px rgba(11,31,58,0.04)',
                  display: 'flex', alignItems: 'center', gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 44, height: 44, borderRadius: 2.5, bgcolor: 'rgba(11,31,58,0.06)',
                    color: GOLD, display: { xs: 'none', sm: 'flex' }, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}
                >
                  {icon}
                </Box>
                <Box minWidth={0}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" noWrap>{k}</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary" sx={{ ...NUM_SX, fontSize: { xs: 16, md: 20 } }} noWrap>{v}</Typography>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Painel da tabela full-width */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3.5, overflow: 'hidden', bgcolor: '#fff',
          border: '1px solid #E2E8F0', boxShadow: '0 8px 30px rgba(11,31,58,0.06)',
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'center' }}
          sx={{ px: { xs: 2, md: 3 }, py: 2, bgcolor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#16A34A' }} />
            <Typography fontWeight={800} color="primary">Cotas disponíveis</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" fontWeight={600} sx={NUM_SX}>
            {loading ? 'Carregando…' : `${filtradas.length.toLocaleString('pt-BR')} cotas · crédito ${brl0(credTotalFiltradas)}`}
          </Typography>
        </Stack>

        {loading ? (
          <Box sx={{ p: 8, textAlign: 'center' }}>
            <CircularProgress color="primary" />
            <Typography color="text.secondary" mt={2}>Carregando cotas do banco em tempo real…</Typography>
          </Box>
        ) : erro ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={recarregar}>Tentar novamente</Button>}>
              {erro}
            </Alert>
          </Box>
        ) : filtradas.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography color="text.secondary">Nenhuma cota com esses filtros. Tente ampliar a faixa de crédito.</Typography>
          </Box>
        ) : (
          <>
            {/* Desktop / Tablet largo: tabela ampla com 12 colunas e tabular-nums */}
            <TableContainer sx={{ display: { xs: 'none', md: 'block' }, maxHeight: modoResumo ? 'none' : 760 }}>
              <Table stickyHeader={!modoResumo} size="small">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" sx={{ bgcolor: NAVY, pl: 2 }}>
                      <Checkbox
                        size="small"
                        checked={mostrar.length > 0 && mostrar.every((c) => sel.has(c.codigo))}
                        indeterminate={mostrar.some((c) => sel.has(c.codigo)) && !mostrar.every((c) => sel.has(c.codigo))}
                        onChange={(e) => toggleTodas(e.target.checked)}
                        sx={{ color: 'rgba(255,255,255,.7)', '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: GOLD } }}
                      />
                    </TableCell>
                    {['Cód. Cota', 'Categoria', 'Crédito', 'Entrada', 'Nº Parcelas', 'Vlr Parcela', 'Saldo devedor', 'Transferência', '% entrada', 'Administradora', ''].map((h, i) => (
                      <TableCell
                        key={h || i}
                        align={i >= 2 && i <= 8 ? 'right' : 'left'}
                        sx={{
                          bgcolor: NAVY, color: 'rgba(255,255,255,0.92)', fontWeight: 700, py: 1.75,
                          fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap',
                        }}
                      >
                        {h}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {mostrar.map((c) => {
                    const checked = sel.has(c.codigo);
                    const saldo = (Number(c.prazo) || 0) * (Number(c.parcela) || 0);
                    const pctNum = c.credito > 0 ? (c.entrada / c.credito) * 100 : 0;
                    const pct = c.credito > 0 ? pctNum.toFixed(1).replace('.', ',') + '%' : '—';
                    return (
                      <TableRow
                        key={c.codigo}
                        hover
                        selected={checked}
                        sx={{
                          '& td': { py: 1.4, borderBottom: '1px solid #F1F5F9' },
                          '&:hover': { bgcolor: '#F8FAFC' },
                          '&.Mui-selected': { bgcolor: 'rgba(201, 162, 75, 0.10)', '&:hover': { bgcolor: 'rgba(201, 162, 75, 0.16)' } },
                        }}
                      >
                        <TableCell padding="checkbox" sx={{ pl: 2 }}>
                          <Checkbox size="small" checked={checked} onChange={() => toggleUma(c.codigo)} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, color: NAVY, whiteSpace: 'nowrap', fontSize: 13 }}>
                          {c.codigo}
                          {c.observacao_publica && (
                            <Typography variant="caption" display="block" color="text.secondary" sx={{ maxWidth: 160, whiteSpace: 'normal', lineHeight: 1.2 }}>
                              {c.observacao_publica}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            {iconeSeg(c.segmento)}
                            <Typography variant="body2" fontWeight={600} fontSize={13}>{c.segmento || '—'}</Typography>
                          </Stack>
                        </TableCell>
                        <TableCell align="right" sx={{ ...NUM_SX, fontWeight: 800, color: NAVY, fontSize: 14 }}>{brl2(c.credito)}</TableCell>
                        <TableCell align="right" sx={{ ...NUM_SX, fontWeight: 700, fontSize: 13 }}>{brl2(c.entrada)}</TableCell>
                        <TableCell align="right" sx={{ ...NUM_SX, fontSize: 13 }}>{c.prazo}</TableCell>
                        <TableCell align="right" sx={{ ...NUM_SX, fontWeight: 600, fontSize: 13 }}>{brl2(c.parcela)}</TableCell>
                        <TableCell align="right" sx={{ ...NUM_SX, color: 'text.secondary', fontSize: 13 }}>{brl2(saldo)}</TableCell>
                        <TableCell align="right" sx={{ ...NUM_SX, color: 'text.secondary', fontSize: 13 }}>{brl2(c.transferencia)}</TableCell>
                        <TableCell align="right" sx={NUM_SX}>
                          <Chip
                            label={pct}
                            size="small"
                            sx={{
                              height: 22, fontSize: 11, fontWeight: 700, ...NUM_SX,
                              bgcolor: pctNum > 0 && pctNum <= 30 ? '#ECFDF5' : '#F1F5F9',
                              color: pctNum > 0 && pctNum <= 30 ? '#15803D' : '#475569',
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Box
                              sx={{
                                width: 28, height: 28, borderRadius: 2, bgcolor: corAdm(c.administradora_nome),
                                color: '#fff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                              }}
                            >
                              {siglaAdm(c.administradora_nome)}
                            </Box>
                            <Typography variant="body2" fontWeight={600} fontSize={13}>{c.administradora_nome || '—'}</Typography>
                          </Stack>
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap', pr: 2 }}>
                          <Button
                            className="btn-whatsapp-contemplada"
                            data-track="whatsapp-contemplada"
                            href={zapLinkCfg(msgWhatsCota(c))}
                            onClick={() => trackWhatsAppClick('Contempladas Cota', { codigo_cota: c.codigo, segment: c.segmento })}
                            target="_blank"
                            size="small"
                            startIcon={<WhatsAppIcon sx={{ fontSize: 16 }} />}
                            sx={{
                              bgcolor: '#ECFDF5', color: '#15803D', fontWeight: 700, fontSize: 12,
                              px: 1.5, py: 0.6, borderRadius: 99, border: '1px solid #BBF7D0',
                              '&:hover': { bgcolor: '#16A34A', color: '#fff', borderColor: '#16A34A' },
                            }}
                          >
                            WhatsApp
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Mobile: cards selecionáveis em grid 1 ou 2 colunas */}
            <Grid container spacing={2} sx={{ p: 2, display: { xs: 'flex', md: 'none' } }}>
              {mostrar.map((c) => {
                const checked = sel.has(c.codigo);
                const saldo = (Number(c.prazo) || 0) * (Number(c.parcela) || 0);
                const pct = c.credito > 0 ? ((c.entrada / c.credito) * 100).toFixed(1).replace('.', ',') + '%' : '—';
                return (
                  <Grid item xs={12} sm={6} key={c.codigo}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2.25, height: '100%', borderRadius: 3, display: 'flex', flexDirection: 'column',
                        borderLeft: `4px solid ${checked ? '#16A34A' : GOLD}`,
                        bgcolor: checked ? 'rgba(201,162,75,0.08)' : '#fff',
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Checkbox size="small" checked={checked} onChange={() => toggleUma(c.codigo)} sx={{ p: 0.5 }} />
                          {iconeSeg(c.segmento)}
                          <Typography fontWeight={800} fontSize={13} color="primary">{c.codigo}</Typography>
                        </Stack>
                        <Chip label={c.segmento} size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700 }} />
                      </Stack>
                      <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                        <Box sx={{ width: 22, height: 22, borderRadius: 1, bgcolor: corAdm(c.administradora_nome), color: '#fff', fontSize: 9, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {siglaAdm(c.administradora_nome)}
                        </Box>
                        <Typography variant="caption" fontWeight={700} color="text.secondary">{c.administradora_nome}</Typography>
                      </Stack>
                      <Typography variant="h6" fontWeight={800} color="primary" sx={NUM_SX}>{brl2(c.credito)}</Typography>
                      <Grid container spacing={1} my={1} sx={{ fontSize: 12 }}>
                        <Grid item xs={6}><Typography variant="caption" color="text.secondary" display="block">Entrada ({pct})</Typography><b style={{ fontVariantNumeric: 'tabular-nums' }}>{brl2(c.entrada)}</b></Grid>
                        <Grid item xs={6}><Typography variant="caption" color="text.secondary" display="block">Parcelas</Typography><b style={{ fontVariantNumeric: 'tabular-nums' }}>{c.prazo}x {brl2(c.parcela)}</b></Grid>
                        <Grid item xs={6}><Typography variant="caption" color="text.secondary" display="block">Saldo devedor</Typography><span style={{ fontVariantNumeric: 'tabular-nums' }}>{brl2(saldo)}</span></Grid>
                        <Grid item xs={6}><Typography variant="caption" color="text.secondary" display="block">Transferência</Typography><span style={{ fontVariantNumeric: 'tabular-nums' }}>{brl2(c.transferencia)}</span></Grid>
                      </Grid>
                      <Button className="btn-whatsapp-contemplada" data-track="whatsapp-contemplada" href={zapLinkCfg(msgWhatsCota(c))} onClick={() => trackWhatsAppClick('Contempladas Cota', { codigo_cota: c.codigo, segment: c.segmento })} target="_blank" fullWidth size="small" variant="contained" color="secondary" startIcon={<WhatsAppIcon />} sx={{ mt: 'auto', borderRadius: 2 }}>
                        Negociar no WhatsApp
                      </Button>
                    </Paper>
                  </Grid>
                );
              })}
            </Grid>

            {/* Rodapé da tabela */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems="center"
              spacing={1.5}
              sx={{ px: { xs: 2, md: 3 }, py: 2, bgcolor: '#F8FAFC', borderTop: '1px solid #E2E8F0' }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={500}>
                Exibindo {mostrar.length} de {filtradas.length.toLocaleString('pt-BR')} cotas · Dados atualizados em tempo real
              </Typography>
              {modoResumo ? (
                <Button href="#/contempladas" variant="contained" color="primary" size="small" sx={{ borderRadius: 2 }}>
                  Ver todas as {filtradas.length.toLocaleString('pt-BR')} cotas →
                </Button>
              ) : (
                filtradas.length > limite && (
                  <Button variant="outlined" color="primary" size="small" onClick={() => setLimite((l) => l + 60)} sx={{ borderRadius: 2 }}>
                    Mostrar mais cotas ({filtradas.length - limite} restantes)
                  </Button>
                )
              )}
            </Stack>
          </>
        )}
      </Paper>

      {/* Barra flutuante de seleção moderna */}
      {selecionadas.length > 0 && (
        <Paper
          elevation={12}
          sx={{
            position: 'fixed', left: '50%', bottom: 20, transform: 'translateX(-50%)', zIndex: 1300,
            width: { xs: 'calc(100% - 24px)', md: 'auto' }, maxWidth: 960,
            bgcolor: 'rgba(11, 31, 58, 0.96)', backdropFilter: 'blur(12px)', color: '#fff',
            px: { xs: 2, md: 3 }, py: 1.5, borderRadius: 3.5,
            border: `1px solid ${GOLD}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2,
          }}
        >
          <Typography variant="body2" sx={NUM_SX}>
            <Box component="span" sx={{ color: GOLD, fontWeight: 800 }}>{selecionadas.length}</Box> cota(s) · crédito{' '}
            <Box component="span" sx={{ color: GOLD, fontWeight: 800 }}>{brl0(selCred)}</Box> · entrada{' '}
            <b>{brl0(selEnt)}</b>
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button size="small" onClick={() => setSel(new Set())} sx={{ color: 'rgba(255,255,255,.8)' }}>Limpar</Button>
            <Button size="small" variant="outlined" startIcon={<FunctionsIcon />} onClick={() => setModalOpen(true)} sx={{ color: '#fff', borderColor: GOLD, borderRadius: 2 }}>
              Somar selecionadas
            </Button>
            <Button
              className="btn-whatsapp-contemplada"
              data-track="whatsapp-contemplada"
              size="small"
              variant="contained"
              color="secondary"
              startIcon={<WhatsAppIcon />}
              href={zapLinkCfg(msgWhatsJuncao(selecionadas))}
              onClick={() => trackWhatsAppClick('Contempladas Junção', { quantidade_cotas: selecionadas.length })}
              target="_blank"
              sx={{ borderRadius: 2 }}
            >
              Negociar no WhatsApp
            </Button>
          </Stack>
        </Paper>
      )}

      <ModalJuncao open={modalOpen} onClose={() => setModalOpen(false)} selecionadas={selecionadas} />
    </Box>
  );
}

/* ---------- Seção na Página Inicial (largura total) ---------- */

export function SecaoContempladas() {
  const { cotas, loading } = useCotas();
  const totalAdms = useMemo(() => new Set(cotas.map((c) => c.administradora_nome).filter(Boolean)).size, [cotas]);

  return (
    <Box sx={{ py: { xs: 7, md: 10 }, bgcolor: '#EEF2F8' }} id="contempladas">
      <Container maxWidth={false} sx={FULL_CONTAINER_SX}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'flex-end' }} spacing={2} mb={4}>
          <Box>
            <Box
              sx={{
                display: 'inline-flex', alignItems: 'center', gap: 1, px: 1.75, py: 0.6, borderRadius: 99,
                bgcolor: NAVY, color: '#fff', fontSize: 12, fontWeight: 700, mb: 1.5,
              }}
            >
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#22C55E', boxShadow: '0 0 0 3px rgba(34,197,94,.25)' }} />
              <span>
                {loading ? 'Carregando cotas…' : `${cotas.length.toLocaleString('pt-BR')} cotas disponíveis · ${totalAdms} administradoras`}
              </span>
            </Box>
            <Typography variant="h3" color="primary" sx={{ fontSize: { xs: 28, md: 42 } }}>
              Cartas Contempladas
            </Typography>
            <Typography color="text.secondary" mt={1} maxWidth={720}>
              Cotas de consórcio já contempladas, prontas para transferência. Escolha o crédito, veja a entrada e as parcelas — e fale com a Vx3 Consórcios pelo WhatsApp.
            </Typography>
          </Box>
          <Button href="#/contempladas" variant="contained" color="primary" size="large" sx={{ borderRadius: 2.5, alignSelf: { xs: 'flex-start', md: 'auto' } }}>
            Abrir painel completo →
          </Button>
        </Stack>

        <PainelContempladas modoResumo />
      </Container>
    </Box>
  );
}

/* ---------- Página Completa #/contempladas (largura total) ---------- */

export function PaginaContempladas() {
  const { config } = useSiteConfig();
  const { cotas, loading } = useCotas();
  const totalAdms = useMemo(() => new Set(cotas.map((c) => c.administradora_nome).filter(Boolean)).size, [cotas]);
  const bgImg = config.imagens.header_contempladas;

  return (
    <>
      <Box
        sx={{
          backgroundImage: bgImg
            ? `linear-gradient(92deg, rgba(6,20,42,0.95) 0%, rgba(11,31,58,0.86) 46%, rgba(11,31,58,0.58) 76%, rgba(6,20,42,0.28) 100%), url(${bgImg})`
            : `radial-gradient(circle at 85% 20%, rgba(201,162,75,0.16), transparent 45%), linear-gradient(135deg, #06142A 0%, ${NAVY} 55%, #16325B 100%)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: '#fff',
          py: { xs: 6, md: 8 },
        }}
      >
        <Container maxWidth={false} sx={FULL_CONTAINER_SX}>
          <Box
            sx={{
              display: 'inline-flex', alignItems: 'center', gap: 1, px: 2, py: 0.6, borderRadius: 99,
              bgcolor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(201,162,75,0.45)', fontSize: 13, fontWeight: 700, mb: 2,
            }}
          >
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#22C55E', boxShadow: '0 0 0 3px rgba(34,197,94,.3)' }} />
            <span>
              {loading ? 'Carregando cotas…' : `${cotas.length.toLocaleString('pt-BR')} cotas disponíveis · ${totalAdms} administradoras`}
            </span>
          </Box>
          <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 48 } }}>Cartas Contempladas</Typography>
          <Typography sx={{ opacity: 0.85, mt: 1.5, maxWidth: 740, fontSize: { xs: 16, md: 18 } }}>
            Cotas de consórcio já contempladas, prontas para transferência. Escolha o crédito, compare entrada e parcelas — e negocie direto com a Vx3 Consórcios pelo WhatsApp.
          </Typography>
        </Container>
      </Box>

      <Box sx={{ bgcolor: '#F6F8FB', py: { xs: 4, md: 5 } }}>
        <Container maxWidth={false} sx={FULL_CONTAINER_SX}>
          <PainelContempladas />
          <Typography variant="caption" color="text.secondary" display="block" mt={2.5}>
            * Disponibilidade e valores sujeitos à confirmação no momento da reserva e às regras de transferência da administradora.
          </Typography>
        </Container>
      </Box>
    </>
  );
}

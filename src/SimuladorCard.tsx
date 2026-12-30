import { useState } from 'react';
import {
  Box, Button, Paper, Typography, ToggleButton, ToggleButtonGroup, Slider, TextField, Stack, Checkbox, FormControlLabel, Grid, Chip,
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import HandymanIcon from '@mui/icons-material/Handyman';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Categoria, REGRAS, brl, calcularParcela } from './simulador';
import { salvarLeadESimulacao } from './supabase';
import { trackSimulationComplete } from './analytics';

const ICONES: Record<Categoria, JSX.Element> = {
  imovel: <HomeIcon fontSize="large" />,
  veiculo: <DirectionsCarIcon fontSize="large" />,
  pesados: <LocalShippingIcon fontSize="large" />,
  servicos: <HandymanIcon fontSize="large" />,
};

const schema = z.object({
  nome: z.string().min(3, 'Informe seu nome'),
  whatsapp: z.string().regex(/^\d{10,11}$/, 'DDD + número, só dígitos'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  cidade: z.string().optional(),
  aceite: z.literal(true, { errorMap: () => ({ message: 'Aceite a Política de Privacidade' }) }),
});
type FormData = z.infer<typeof schema>;

export default function SimuladorCard({ inicial = 'imovel' }: { inicial?: Categoria }) {
  const [cat, setCat] = useState<Categoria>(inicial);
  const regra = REGRAS[cat];
  const meio = (c: Categoria) => Math.round((REGRAS[c].min + REGRAS[c].max) / 2 / REGRAS[c].step) * REGRAS[c].step;
  const [valor, setValor] = useState(meio(inicial));
  const [prazo, setPrazo] = useState(REGRAS[inicial].prazoMax);
  const [enviando, setEnviando] = useState(false);

  const parcela = calcularParcela(valor, prazo, regra);
  const meiaParcela = parcela / 2;

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const trocar = (c: Categoria) => { setCat(c); setValor(meio(c)); setPrazo(REGRAS[c].prazoMax); };

  const onSubmit = async (d: FormData) => {
    setEnviando(true);
    try {
      await salvarLeadESimulacao(
        {
          nome: d.nome,
          whatsapp: d.whatsapp,
          email: d.email || undefined,
          cidade: d.cidade || undefined,
          origem: 'Simulador',
          segmento_interesse: regra.label,
        },
        { categoria: regra.label, valor_carta: valor, prazo_meses: prazo, parcela_estimada: Number(parcela.toFixed(2)) },
      );
      trackSimulationComplete(regra.label, valor, prazo, Number(parcela.toFixed(2)));
    } catch (e) {
      console.error(e);
    }
    const msg = `Olá! Sou ${d.nome}. Simulei no site da Vx3 Consórcios um consórcio de ${regra.label} com carta de ${brl(valor)} em ${prazo} meses. Parcela normal ${brl(parcela)} ou plano especial até a contemplação ${brl(meiaParcela)}. Gostaria de mais informações.`;
    sessionStorage.setItem('vertex_wa_msg', msg);
    sessionStorage.setItem('vertex_resumo', JSON.stringify({ categoria: regra.label, valor, prazo, parcela, meiaParcela }));
    sessionStorage.setItem('vertex_nome', d.nome.split(' ')[0]);
    window.location.hash = '/obrigado';
    setEnviando(false);
  };

  return (
    <Paper sx={{ overflow: 'hidden' }} elevation={8}>
      <Grid container>
        {/* Coluna de configuração */}
        <Grid item xs={12} md={7} sx={{ p: { xs: 2.5, md: 5 } }}>
          <Typography variant="h5" fontWeight={800} mb={0.5}>Monte sua simulação</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>Escolha o que deseja conquistar, o valor da carta e o prazo.</Typography>

          <ToggleButtonGroup
            exclusive fullWidth value={cat} onChange={(_, v) => v && trocar(v)}
            sx={{ mb: 4, gap: 1.5, '& .MuiToggleButtonGroup-grouped': { border: '1px solid', borderColor: 'divider', borderRadius: '14px !important', flex: 1, minWidth: 0 } }}
          >
            {(Object.keys(REGRAS) as Categoria[]).map((k) => (
              <ToggleButton
                key={k} value={k} aria-label={REGRAS[k].label}
                sx={{
                  flexDirection: 'column', gap: 0.5, py: 2, textTransform: 'none', fontWeight: 700,
                  '&.Mui-selected': { bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' }, '& svg': { color: '#C9A24B' } },
                }}
              >
                {ICONES[k]}
                <Typography variant="body2" fontWeight={700} sx={{ fontSize: { xs: 12, sm: 14 } }}>{REGRAS[k].label}</Typography>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Stack direction="row" justifyContent="space-between" alignItems="baseline">
            <Typography variant="body2" color="text.secondary">Valor da carta de crédito</Typography>
            <Typography variant="h5" fontWeight={800} color="primary">{brl(valor)}</Typography>
          </Stack>
          <Slider value={valor} min={regra.min} max={regra.max} step={regra.step} onChange={(_, v) => setValor(v as number)}
            marks={[{ value: regra.min, label: brl(regra.min) }, { value: regra.max, label: brl(regra.max) }]}
            sx={{ mb: 4, '& .MuiSlider-markLabel': { fontSize: 12 }, '& .MuiSlider-markLabel[data-index="1"]': { transform: 'translateX(-100%)' }, '& .MuiSlider-markLabel[data-index="0"]': { transform: 'translateX(0)' } }} />

          <Stack direction="row" justifyContent="space-between" alignItems="baseline">
            <Typography variant="body2" color="text.secondary">Prazo</Typography>
            <Typography variant="h6" fontWeight={800} color="primary">{prazo} meses</Typography>
          </Stack>
          <Slider value={prazo} min={regra.prazoMin} max={regra.prazoMax} step={regra.prazoStep} onChange={(_, v) => setPrazo(v as number)}
            marks={[{ value: regra.prazoMin, label: `${regra.prazoMin}m` }, { value: regra.prazoMax, label: `${regra.prazoMax}m` }]}
            sx={{ mb: 2, '& .MuiSlider-markLabel': { fontSize: 12 }, '& .MuiSlider-markLabel[data-index="1"]': { transform: 'translateX(-100%)' }, '& .MuiSlider-markLabel[data-index="0"]': { transform: 'translateX(0)' } }} />

          <Box sx={{ bgcolor: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: 3, p: { xs: 2, md: 3 }, mt: 4 }}>
            <Typography variant="body2" color="text.secondary" mb={1.5}>Parcela estimada</Typography>
            <Grid container spacing={2} alignItems="stretch">
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Parcela normal</Typography>
                <Typography variant="h5" fontWeight={700} sx={{ textDecoration: 'line-through', color: 'text.disabled' }}>
                  {brl(parcela)}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Chip label="Plano especial até a contemplação" size="small" color="secondary" sx={{ mb: 0.5, fontWeight: 700, maxWidth: '100%' }} />
                <Typography variant="h4" fontWeight={800} color="secondary.main">
                  {brl(meiaParcela)}<Typography component="span" variant="body2" color="text.secondary">/mês</Typography>
                </Typography>
                <Typography variant="caption" color="text.secondary">Meia parcela (50%)</Typography>
              </Grid>
            </Grid>
          </Box>
        </Grid>

        {/* Coluna do formulário */}
        <Grid item xs={12} md={5} sx={{ p: { xs: 2.5, md: 5 }, bgcolor: '#F6F8FB', borderLeft: { md: '1px solid #E5E7EB' }, borderTop: { xs: '1px solid #E5E7EB', md: 0 } }}>
          <Typography variant="h6" fontWeight={800} mb={0.5}>Receba sua proposta</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>Preencha seus dados e fale com um especialista pelo WhatsApp.</Typography>
          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2}>
              <TextField label="Nome" size="small" {...register('nome')} error={!!errors.nome} helperText={errors.nome?.message} />
              <TextField label="WhatsApp (DDD + número)" size="small" {...register('whatsapp')} error={!!errors.whatsapp} helperText={errors.whatsapp?.message} />
              <TextField label="E-mail (opcional)" size="small" {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
              <TextField label="Cidade (opcional)" size="small" {...register('cidade')} />
              <FormControlLabel control={<Checkbox {...register('aceite')} />} label={<Typography variant="caption">Li e aceito a <a href="#/privacidade">Política de Privacidade</a>.</Typography>} />
              {errors.aceite && <Typography variant="caption" color="error">{errors.aceite.message}</Typography>}
              <Button type="submit" size="large" variant="contained" color="secondary" disabled={enviando}>
                {enviando ? 'Enviando...' : 'Solicitar minha proposta'}
              </Button>
              <Typography variant="caption" color="text.secondary">Valores estimados, sujeitos à análise e às regras da administradora.</Typography>
            </Stack>
          </Box>
        </Grid>
      </Grid>
    </Paper>
  );
}

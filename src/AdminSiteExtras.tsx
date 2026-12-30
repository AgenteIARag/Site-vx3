import { useState } from 'react';
import {
  Box, Button, Chip, Divider, FormControlLabel, Grid, IconButton, Paper, Stack, Switch, TextField, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { BannerHomeSlide, MenuSegmentoItem, SiteConfig } from './SiteConfigContext';
import { GOLD, NAVY } from './Layout';

interface PropsBanner {
  form: SiteConfig;
  setForm: React.Dispatch<React.SetStateAction<SiteConfig>>;
  uploadingKey: string | null;
  uploadAsset: (file: File, destino: string) => Promise<string | null>;
}

export function AbaBannersHome({ form, setForm, uploadingKey, uploadAsset }: PropsBanner) {
  const atualizarSlide = (idx: number, patch: Partial<BannerHomeSlide>) => {
    setForm((prev) => ({
      ...prev,
      banners_home: prev.banners_home.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const moverSlide = (idx: number, dir: -1 | 1) => {
    setForm((prev) => {
      const novo = [...prev.banners_home];
      const alvo = idx + dir;
      if (alvo < 0 || alvo >= novo.length) return prev;
      [novo[idx], novo[alvo]] = [novo[alvo], novo[idx]];
      return { ...prev, banners_home: novo };
    });
  };

  const adicionarSlide = () => {
    setForm((prev) => ({
      ...prev,
      banners_home: [
        ...prev.banners_home,
        {
          id: `slide-${Date.now()}`,
          kicker: 'DESTAQUE',
          titulo: 'Novo título do banner',
          destaque: 'com destaque dourado.',
          subtitulo: 'Descreva aqui os benefícios do plano ou oferta.',
          botao_texto: 'Simular agora',
          botao_link: '/simulacao',
          imagem: '/img/banner-home-1.jpg',
          ativo: true,
        },
      ],
    }));
  };

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
        <Box>
          <Typography variant="h6" fontWeight={800} color="primary">
            Banner Rotativo da 1ª Dobra (Home)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Gerencie os slides, textos, botões de ação e imagens do carrossel principal da página inicial.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <TextField
            size="small"
            type="number"
            label="Intervalo (seg)"
            inputProps={{ min: 2, max: 30 }}
            value={form.banner_intervalo_seg}
            onChange={(e) => setForm({ ...form, banner_intervalo_seg: Number(e.target.value) || 6 })}
            sx={{ width: 130 }}
          />
          <Button size="small" variant="contained" color="primary" startIcon={<AddIcon />} onClick={adicionarSlide}>
            Adicionar slide
          </Button>
        </Stack>
      </Stack>

      <Stack spacing={3}>
        {form.banners_home.map((slide, idx) => (
          <Paper key={slide.id || idx} variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, opacity: slide.ativo === false ? 0.65 : 1 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip label={`Slide ${idx + 1}`} size="small" sx={{ bgcolor: NAVY, color: GOLD, fontWeight: 800 }} />
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={slide.ativo !== false}
                      onChange={(e) => atualizarSlide(idx, { ativo: e.target.checked })}
                    />
                  }
                  label={<Typography variant="caption" fontWeight={600}>{slide.ativo !== false ? 'Ativo' : 'Oculto'}</Typography>}
                />
              </Stack>
              <Stack direction="row" spacing={0.5}>
                <Tooltip title="Mover para cima">
                  <span>
                    <IconButton size="small" disabled={idx === 0} onClick={() => moverSlide(idx, -1)}>
                      <ArrowUpwardIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Mover para baixo">
                  <span>
                    <IconButton size="small" disabled={idx === form.banners_home.length - 1} onClick={() => moverSlide(idx, 1)}>
                      <ArrowDownwardIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                {form.banners_home.length > 1 && (
                  <Tooltip title="Remover slide">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => setForm((p) => ({ ...p, banners_home: p.banners_home.filter((_, i) => i !== idx) }))}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>
            </Stack>

            <Grid container spacing={2.5}>
              <Grid item xs={12} md={4}>
                <Box
                  sx={{
                    width: '100%',
                    height: 170,
                    borderRadius: 2,
                    backgroundImage: `linear-gradient(92deg, rgba(6,20,42,0.88) 0%, rgba(11,31,58,0.45) 70%, rgba(6,20,42,0.15) 100%), url(${slide.imagem})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    color: '#fff',
                    mb: 1.5,
                  }}
                >
                  <Typography sx={{ color: GOLD, fontSize: 10, fontWeight: 700, letterSpacing: 1.2 }}>{slide.kicker}</Typography>
                  <Typography sx={{ fontSize: 14, fontWeight: 800, lineHeight: 1.2 }}>
                    {slide.titulo} <Box component="span" sx={{ color: GOLD }}>{slide.destaque}</Box>
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  <TextField
                    fullWidth
                    size="small"
                    label="URL da imagem"
                    value={slide.imagem}
                    onChange={(e) => atualizarSlide(idx, { imagem: e.target.value })}
                  />
                  <Button
                    component="label"
                    variant="outlined"
                    size="small"
                    startIcon={<UploadFileIcon />}
                    disabled={uploadingKey === `banner_${idx}`}
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    {uploadingKey === `banner_${idx}` ? '...' : 'Enviar'}
                    <input
                      hidden
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadAsset(f, `banner_home_${idx + 1}`);
                        if (url) atualizarSlide(idx, { imagem: url });
                      }}
                    />
                  </Button>
                </Stack>
              </Grid>

              <Grid item xs={12} md={8}>
                <Grid container spacing={1.5}>
                  <Grid item xs={12} sm={4}>
                    <TextField fullWidth size="small" label="Etiqueta superior (kicker)" value={slide.kicker} onChange={(e) => atualizarSlide(idx, { kicker: e.target.value })} />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField fullWidth size="small" label="Título (parte branca)" value={slide.titulo} onChange={(e) => atualizarSlide(idx, { titulo: e.target.value })} />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField fullWidth size="small" label="Destaque (parte dourada)" value={slide.destaque} onChange={(e) => atualizarSlide(idx, { destaque: e.target.value })} />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth size="small" multiline minRows={2} label="Subtítulo" value={slide.subtitulo} onChange={(e) => atualizarSlide(idx, { subtitulo: e.target.value })} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth size="small" label="Texto do botão de ação" value={slide.botao_texto} onChange={(e) => atualizarSlide(idx, { botao_texto: e.target.value })} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Link do botão (ex: /simulacao?i=imovel ou https://...)"
                      value={slide.botao_link}
                      onChange={(e) => atualizarSlide(idx, { botao_link: e.target.value })}
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
          </Paper>
        ))}
      </Stack>
    </Stack>
  );
}

interface PropsSegMicro {
  form: SiteConfig;
  setForm: React.Dispatch<React.SetStateAction<SiteConfig>>;
}

export function AbaSegmentosEMicroWhats({ form, setForm }: PropsSegMicro) {
  const [novoSegWhats, setNovoSegWhats] = useState('');

  const atualizarMenuSeg = (idx: number, patch: Partial<MenuSegmentoItem>) => {
    setForm((prev) => ({
      ...prev,
      menu_segmentos: prev.menu_segmentos.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const adicionarSegWhats = () => {
    const limpo = novoSegWhats.trim();
    if (!limpo) return;
    if (form.micro_whats.segmentos.includes(limpo)) {
      setNovoSegWhats('');
      return;
    }
    setForm((prev) => ({
      ...prev,
      micro_whats: {
        ...prev.micro_whats,
        segmentos: [...prev.micro_whats.segmentos, limpo],
      },
    }));
    setNovoSegWhats('');
  };

  return (
    <Stack spacing={4}>
      {/* Menu Dropdown Segmentos */}
      <Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} mb={2}>
          <Box>
            <Typography variant="h6" fontWeight={800} color="primary">
              Menu Dropdown "Segmentos"
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configure os itens que aparecem dentro do menu suspenso "Segmentos" no cabeçalho do site.
            </Typography>
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() =>
              setForm((p) => ({
                ...p,
                menu_segmentos: [...p.menu_segmentos, { label: 'Novo Segmento', rota: '/simulacao', descricao: 'Descrição curta do segmento' }],
              }))
            }
          >
            Adicionar item
          </Button>
        </Stack>

        <Stack spacing={1.5}>
          {form.menu_segmentos.map((item, idx) => (
            <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Grid container spacing={1.5} alignItems="center">
                <Grid item xs={12} sm={3}>
                  <TextField fullWidth size="small" label="Nome no menu" value={item.label} onChange={(e) => atualizarMenuSeg(idx, { label: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <TextField fullWidth size="small" label="Rota (ex: /imoveis)" value={item.rota} onChange={(e) => atualizarMenuSeg(idx, { rota: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={5}>
                  <TextField fullWidth size="small" label="Descrição curta" value={item.descricao} onChange={(e) => atualizarMenuSeg(idx, { descricao: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={1} textAlign="right">
                  {form.menu_segmentos.length > 1 && (
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => setForm((p) => ({ ...p, menu_segmentos: p.menu_segmentos.filter((_, i) => i !== idx) }))}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Grid>
              </Grid>
            </Paper>
          ))}
        </Stack>
      </Box>

      <Divider />

      {/* Micro Formulário do WhatsApp */}
      <Box>
        <Typography variant="h6" fontWeight={800} color="primary" mb={0.5}>
          Micro Formulário do WhatsApp (TAG: MicroWhats)
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2.5}>
          Personalize o formulário rápido que abre ao clicar nos botões de WhatsApp do site. Todo preenchimento é salvo no CRM com a TAG <b>MicroWhats</b>.
        </Typography>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              size="small"
              label="Título do modal"
              value={form.micro_whats.titulo}
              onChange={(e) => setForm({ ...form, micro_whats: { ...form.micro_whats, titulo: e.target.value } })}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              size="small"
              label="Texto do botão de envio"
              value={form.micro_whats.botao_texto}
              onChange={(e) => setForm({ ...form, micro_whats: { ...form.micro_whats, botao_texto: e.target.value } })}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              size="small"
              label="Subtítulo explicativo"
              value={form.micro_whats.subtitulo}
              onChange={(e) => setForm({ ...form, micro_whats: { ...form.micro_whats, subtitulo: e.target.value } })}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="Mensagem padrão enviada ao WhatsApp"
              value={form.micro_whats.mensagem_padrao}
              onChange={(e) => setForm({ ...form, micro_whats: { ...form.micro_whats, mensagem_padrao: e.target.value } })}
              helperText="Você pode usar as variáveis {nome}, {segmento} e {marca}."
            />
          </Grid>
          <Grid item xs={12}>
            <Typography variant="subtitle2" fontWeight={700} mb={1}>
              Opções de Segmento de Interesse no Micro Form
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={1.5}>
              {form.micro_whats.segmentos.map((seg) => (
                <Chip
                  key={seg}
                  label={seg}
                  onDelete={
                    form.micro_whats.segmentos.length > 1
                      ? () =>
                          setForm((p) => ({
                            ...p,
                            micro_whats: {
                              ...p.micro_whats,
                              segmentos: p.micro_whats.segmentos.filter((s) => s !== seg),
                            },
                          }))
                      : undefined
                  }
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={1} maxWidth={420}>
              <TextField
                fullWidth
                size="small"
                placeholder="Ex.: Energia Solar, Pesados..."
                value={novoSegWhats}
                onChange={(e) => setNovoSegWhats(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    adicionarSegWhats();
                  }
                }}
              />
              <Button variant="outlined" size="small" onClick={adicionarSegWhats} startIcon={<AddIcon />} sx={{ whiteSpace: 'nowrap' }}>
                Adicionar
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </Box>
    </Stack>
  );
}

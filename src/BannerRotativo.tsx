import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Container, IconButton, Stack, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { GOLD, NAVY } from './Layout';
import { useSiteConfig } from './SiteConfigContext';

function normalizarHref(link: string): string {
  const l = (link || '').trim();
  if (!l) return '#/simulacao';
  if (l.startsWith('http://') || l.startsWith('https://') || l.startsWith('#')) return l;
  return `#${l.startsWith('/') ? l : `/${l}`}`;
}

export default function BannerRotativo() {
  const { config } = useSiteConfig();
  const slides = useMemo(() => {
    const ativos = (config.banners_home || []).filter((s) => s.ativo !== false);
    return ativos.length ? ativos : config.banners_home || [];
  }, [config.banners_home]);

  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);

  const total = slides.length;
  const indiceSeguro = total > 0 ? atual % total : 0;

  useEffect(() => {
    if (total <= 1 || pausado) return;
    const ms = Math.max(2, Number(config.banner_intervalo_seg) || 6) * 1000;
    const timer = window.setInterval(() => {
      setAtual((prev) => (prev + 1) % total);
    }, ms);
    return () => window.clearInterval(timer);
  }, [total, pausado, config.banner_intervalo_seg]);

  if (!total) return null;

  const slide = slides[indiceSeguro];
  const irAnterior = () => setAtual((prev) => (prev - 1 + total) % total);
  const irProximo = () => setAtual((prev) => (prev + 1) % total);
  const href = normalizarHref(slide.botao_link);
  const externo = href.startsWith('http://') || href.startsWith('https://');

  return (
    <Box
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        bgcolor: '#06142A',
        color: '#fff',
        minHeight: { xs: 470, sm: 520, md: 580 },
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {/* Camadas de imagem com crossfade suave */}
      {slides.map((s, idx) => (
        <Box
          key={s.id || idx}
          aria-hidden={idx !== indiceSeguro}
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(92deg, rgba(6,20,42,0.95) 0%, rgba(11,31,58,0.86) 44%, rgba(11,31,58,0.48) 74%, rgba(6,20,42,0.22) 100%), url(${s.imagem})`,
            backgroundSize: 'cover',
            backgroundPosition: { xs: '72% center', md: 'center' },
            opacity: idx === indiceSeguro ? 1 : 0,
            transform: idx === indiceSeguro ? 'scale(1)' : 'scale(1.03)',
            transition: 'opacity 700ms ease, transform 900ms ease',
            pointerEvents: 'none',
          }}
        />
      ))}

      {/* Conteúdo do slide ativo */}
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2, py: { xs: 7, md: 10 } }}>
        <Box sx={{ maxWidth: { xs: '100%', md: 660 } }}>
          {slide.kicker && (
            <Typography
              sx={{
                color: GOLD,
                fontWeight: 700,
                letterSpacing: 2.2,
                fontSize: { xs: 12, md: 13 },
                textTransform: 'uppercase',
                mb: 1.5,
              }}
            >
              {slide.kicker}
            </Typography>
          )}
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: 34, sm: 44, md: 56 },
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
            }}
          >
            {slide.titulo}{' '}
            {slide.destaque && (
              <Box component="span" sx={{ color: GOLD }}>
                {slide.destaque}
              </Box>
            )}
          </Typography>
          {slide.subtitulo && (
            <Typography
              sx={{
                mt: 2.5,
                color: 'rgba(255,255,255,0.88)',
                fontSize: { xs: 16, md: 19 },
                lineHeight: 1.55,
                maxWidth: 580,
              }}
            >
              {slide.subtitulo}
            </Typography>
          )}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mt={4} alignItems={{ xs: 'stretch', sm: 'center' }}>
            <Button
              href={href}
              target={externo ? '_blank' : undefined}
              rel={externo ? 'noopener noreferrer' : undefined}
              size="large"
              variant="contained"
              color="secondary"
              endIcon={<ArrowForwardIcon />}
              sx={{
                px: 3.5,
                py: 1.5,
                fontSize: 16,
                fontWeight: 700,
                borderRadius: 2.5,
                boxShadow: '0 10px 28px rgba(22, 163, 74, 0.35)',
              }}
            >
              {slide.botao_texto || 'Simule seu consórcio'}
            </Button>
          </Stack>
        </Box>
      </Container>

      {/* Setas de navegação */}
      {total > 1 && (
        <>
          <IconButton
            onClick={irAnterior}
            aria-label="Banner anterior"
            sx={{
              position: 'absolute',
              left: { xs: 10, md: 24 },
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 3,
              bgcolor: 'rgba(11,31,58,0.65)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.22)',
              backdropFilter: 'blur(6px)',
              display: { xs: 'none', sm: 'inline-flex' },
              '&:hover': { bgcolor: NAVY, borderColor: GOLD, color: GOLD },
            }}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            onClick={irProximo}
            aria-label="Próximo banner"
            sx={{
              position: 'absolute',
              right: { xs: 10, md: 24 },
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 3,
              bgcolor: 'rgba(11,31,58,0.65)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.22)',
              backdropFilter: 'blur(6px)',
              display: { xs: 'none', sm: 'inline-flex' },
              '&:hover': { bgcolor: NAVY, borderColor: GOLD, color: GOLD },
            }}
          >
            <ChevronRightIcon />
          </IconButton>

          {/* Indicadores (dots) */}
          <Stack
            direction="row"
            spacing={1}
            sx={{
              position: 'absolute',
              bottom: 22,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 3,
            }}
          >
            {slides.map((s, idx) => {
              const ativo = idx === indiceSeguro;
              return (
                <Box
                  key={s.id || idx}
                  component="button"
                  type="button"
                  aria-label={`Ir para slide ${idx + 1}`}
                  onClick={() => setAtual(idx)}
                  sx={{
                    width: ativo ? 34 : 10,
                    height: 10,
                    borderRadius: 99,
                    border: 0,
                    p: 0,
                    cursor: 'pointer',
                    bgcolor: ativo ? GOLD : 'rgba(255,255,255,0.42)',
                    transition: 'all 250ms ease',
                    '&:hover': { bgcolor: ativo ? GOLD : 'rgba(255,255,255,0.75)' },
                  }}
                />
              );
            })}
          </Stack>
        </>
      )}
    </Box>
  );
}

import {
  AppBar, Toolbar, Box, Button, Typography, Container, Grid, IconButton, Drawer, List,
  ListItemButton, ListItemText, Stack, Menu, MenuItem, Collapse,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useState } from 'react';
import { WHATSAPP } from './simulador';
import { useSiteConfig } from './SiteConfigContext';
import MicroWhatsDialog from './MicroWhatsDialog';

export const NAVY = '#0B1F3A';
export const GOLD = '#C9A24B';

export const zapLink = (msg: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

export const MENU_ANTES_SEGMENTOS: [string, string][] = [
  ['Início', '/'],
  ['Quem somos', '/quem-somos'],
];

export const MENU_DEPOIS_SEGMENTOS: [string, string][] = [
  ['Contempladas', '/contempladas'],
  ['Como funciona', '/como-funciona'],
  ['Simulação', '/simulacao'],
  ['Contato', '/contato'],
  ['Trabalhe conosco', '/trabalhe-conosco'],
];

export function Marca({ light = true }: { light?: boolean }) {
  const { config } = useSiteConfig();
  if (config.imagens.logo) {
    return (
      <Box component="a" href="#/" sx={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
        <Box component="img" src={config.imagens.logo} alt={config.nome_marca} sx={{ height: 36, maxWidth: 180, objectFit: 'contain' }} />
      </Box>
    );
  }
  const partes = config.nome_marca.trim().split(' ');
  const primeira = partes[0] || 'Vx3';
  const resto = partes.slice(1).join(' ');
  return (
    <Typography component="a" href="#/" variant="h6" fontWeight={800} sx={{ color: light ? '#fff' : NAVY, textDecoration: 'none', letterSpacing: 1 }}>
      {primeira} {resto && <Box component="span" sx={{ color: GOLD, fontWeight: 600, fontSize: 14 }}>{resto}</Box>}
    </Typography>
  );
}

export function Header({ rota }: { rota: string }) {
  const { config } = useSiteConfig();
  const [open, setOpen] = useState(false);
  const [segAnchor, setSegAnchor] = useState<null | HTMLElement>(null);
  const [segMobileOpen, setSegMobileOpen] = useState(true);

  const segmentos = config.menu_segmentos;
  const algumSegmentoAtivo = segmentos.some((s) => s.rota === rota);

  return (
    <AppBar position="sticky" sx={{ bgcolor: NAVY }} elevation={0}>
      <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
        <Marca />
        <Stack direction="row" spacing={2.25} alignItems="center" sx={{ display: { xs: 'none', lg: 'flex' } }}>
          {MENU_ANTES_SEGMENTOS.map(([t, h]) => (
            <Box
              key={h}
              component="a"
              href={`#${h}`}
              sx={{ color: rota === h ? GOLD : '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 13.5, '&:hover': { color: GOLD } }}
            >
              {t}
            </Box>
          ))}

          {/* Dropdown Segmentos */}
          <Box
            component="button"
            type="button"
            onClick={(e) => setSegAnchor(e.currentTarget)}
            aria-haspopup="menu"
            aria-expanded={Boolean(segAnchor)}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.25,
              background: 'none',
              border: 0,
              p: 0,
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontWeight: 600,
              fontSize: 13.5,
              color: algumSegmentoAtivo || Boolean(segAnchor) ? GOLD : '#fff',
              '&:hover': { color: GOLD },
            }}
          >
            Segmentos
            <KeyboardArrowDownIcon
              sx={{
                fontSize: 18,
                transition: 'transform 180ms ease',
                transform: segAnchor ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            />
          </Box>
          <Menu
            anchorEl={segAnchor}
            open={Boolean(segAnchor)}
            onClose={() => setSegAnchor(null)}
            PaperProps={{
              elevation: 8,
              sx: {
                mt: 1.5,
                minWidth: 260,
                borderRadius: 2.5,
                border: '1px solid rgba(11,31,58,0.08)',
                py: 0.75,
              },
            }}
          >
            {segmentos.map((seg) => {
              const ativo = rota === seg.rota;
              return (
                <MenuItem
                  key={seg.rota + seg.label}
                  component="a"
                  href={`#${seg.rota}`}
                  onClick={() => setSegAnchor(null)}
                  selected={ativo}
                  sx={{
                    py: 1.25,
                    px: 2,
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    '&.Mui-selected': { bgcolor: 'rgba(201,162,75,0.12)' },
                  }}
                >
                  <Typography variant="body2" fontWeight={700} color={ativo ? 'secondary.main' : 'primary.main'}>
                    {seg.label}
                  </Typography>
                  {seg.descricao && (
                    <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'normal', lineHeight: 1.3 }}>
                      {seg.descricao}
                    </Typography>
                  )}
                </MenuItem>
              );
            })}
          </Menu>

          {MENU_DEPOIS_SEGMENTOS.map(([t, h]) => (
            <Box
              key={h}
              component="a"
              href={`#${h}`}
              sx={{ color: rota === h ? GOLD : '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 13.5, '&:hover': { color: GOLD } }}
            >
              {t}
            </Box>
          ))}
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Button href="#/simulacao" variant="contained" color="secondary" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
            Simule seu consórcio
          </Button>
          <IconButton color="inherit" sx={{ display: { lg: 'none' } }} onClick={() => setOpen(true)} aria-label="Menu">
            <MenuIcon />
          </IconButton>
        </Stack>
      </Toolbar>

      {/* Drawer Mobile */}
      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <List sx={{ width: 265, pt: 1 }}>
          {MENU_ANTES_SEGMENTOS.map(([t, h]) => (
            <ListItemButton key={h} component="a" href={`#${h}`} onClick={() => setOpen(false)} selected={rota === h}>
              <ListItemText primary={t} />
            </ListItemButton>
          ))}

          <ListItemButton onClick={() => setSegMobileOpen((v) => !v)} selected={algumSegmentoAtivo}>
            <ListItemText primary="Segmentos" primaryTypographyProps={{ fontWeight: 700 }} />
            {segMobileOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </ListItemButton>
          <Collapse in={segMobileOpen} timeout="auto" unmountOnExit>
            <List component="div" disablePadding>
              {segmentos.map((seg) => (
                <ListItemButton
                  key={seg.rota + seg.label}
                  component="a"
                  href={`#${seg.rota}`}
                  onClick={() => setOpen(false)}
                  selected={rota === seg.rota}
                  sx={{ pl: 4 }}
                >
                  <ListItemText primary={seg.label} secondary={seg.descricao} secondaryTypographyProps={{ fontSize: 11.5 }} />
                </ListItemButton>
              ))}
            </List>
          </Collapse>

          {MENU_DEPOIS_SEGMENTOS.map(([t, h]) => (
            <ListItemButton key={h} component="a" href={`#${h}`} onClick={() => setOpen(false)} selected={rota === h}>
              <ListItemText primary={t} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </AppBar>
  );
}

export function Footer() {
  const { config, abrirMicroWhats } = useSiteConfig();
  return (
    <Box component="footer" sx={{ bgcolor: '#06142A', color: '#fff', pt: 6, pb: 3 }}>
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <Marca />
            <Typography variant="body2" sx={{ opacity: 0.8, mt: 2 }}><b>{config.nome_marca}</b></Typography>
            <Typography variant="body2" sx={{ opacity: 0.7 }}>CNPJ: {config.cnpj}</Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>{config.endereco}</Typography>
            <Typography variant="body2" sx={{ opacity: 0.8, mt: 1 }}>{config.horario}</Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography
              component="button"
              type="button"
              onClick={() => abrirMicroWhats()}
              variant="body2"
              sx={{
                color: GOLD,
                textDecoration: 'none',
                display: 'block',
                background: 'none',
                border: 0,
                p: 0,
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontWeight: 600,
                '&:hover': { textDecoration: 'underline' },
              }}
            >
              WhatsApp: {config.whatsapp_exibicao}
            </Typography>
            {config.email && (
              <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>E-mail: {config.email}</Typography>
            )}
            {config.instagram && (
              <Typography
                component="a"
                href={`https://instagram.com/${config.instagram.replace(/^@/, '')}`}
                target="_blank"
                variant="body2"
                sx={{ color: '#fff', opacity: 0.75, textDecoration: 'none', display: 'block', mt: 0.5 }}
              >
                Instagram: {config.instagram}
              </Typography>
            )}
          </Grid>
        </Grid>
        <Box sx={{ borderTop: '1px solid rgba(255,255,255,.15)', mt: 4, pt: 2, display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'space-between' }}>
          <Typography variant="caption" sx={{ opacity: 0.6 }}>© {new Date().getFullYear()} {config.nome_marca}. Todos os direitos reservados.</Typography>
          <Stack direction="row" spacing={2}>
            {[['Política de Privacidade', '/privacidade'], ['Termos de uso', '/termos'], ['Trabalhe conosco', '/trabalhe-conosco'], ['Admin', '/admin']].map(([t, h]) => (
              <Box key={h} component="a" href={`#${h}`} sx={{ color: '#fff', opacity: 0.7, fontSize: 12, textDecoration: 'none', '&:hover': { opacity: 1 } }}>{t}</Box>
            ))}
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}

export function ZapFlutuante() {
  const { abrirMicroWhats } = useSiteConfig();
  return (
    <>
      <Button
        type="button"
        onClick={() => abrirMicroWhats()}
        aria-label="Fale pelo WhatsApp"
        sx={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 1200,
          minWidth: 0,
          width: 60,
          height: 60,
          borderRadius: '50%',
          bgcolor: '#25D366',
          color: '#fff',
          boxShadow: 6,
          '&:hover': { bgcolor: '#1EBE5A' },
        }}
      >
        <WhatsAppIcon fontSize="large" />
      </Button>
      <MicroWhatsDialog />
    </>
  );
}

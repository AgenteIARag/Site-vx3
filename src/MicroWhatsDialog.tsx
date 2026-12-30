import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { GOLD, NAVY } from './Layout';
import { useSiteConfig } from './SiteConfigContext';
import { salvarLeadSimples } from './supabase';
import { trackLeadCreated, trackWhatsAppClick } from './analytics';

export default function MicroWhatsDialog() {
  const { config, zapLinkCfg, microWhatsOpen, microWhatsSegmentoInicial, fecharMicroWhats } = useSiteConfig();
  const cfg = config.micro_whats;

  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [segmento, setSegmento] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (microWhatsOpen) {
      setErro('');
      if (microWhatsSegmentoInicial && cfg.segmentos.includes(microWhatsSegmentoInicial)) {
        setSegmento(microWhatsSegmentoInicial);
      } else if (!segmento && cfg.segmentos.length > 0) {
        setSegmento(cfg.segmentos[0]);
      }
    }
  }, [microWhatsOpen, microWhatsSegmentoInicial, cfg.segmentos]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const digitos = whatsapp.replace(/\D/g, '');
    if (nome.trim().length < 2) {
      setErro('Informe seu nome para continuarmos.');
      return;
    }
    if (digitos.length < 10 || digitos.length > 11) {
      setErro('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).');
      return;
    }
    if (!segmento) {
      setErro('Selecione o segmento de interesse.');
      return;
    }

    setErro('');
    setEnviando(true);
    try {
      await salvarLeadSimples({
        nome: nome.trim(),
        whatsapp: digitos,
        origem: 'MicroWhats',
        segmento_interesse: segmento,
      });
      trackLeadCreated('MicroWhats', segmento);
    } catch (err) {
      console.error('Erro ao salvar lead MicroWhats:', err);
    }
    trackWhatsAppClick('MicroWhats', { segment: segmento });

    const template = cfg.mensagem_padrao || 'Olá! Sou {nome}, tenho interesse em {segmento} e gostaria de falar com um especialista da {marca}.';
    const msg = template
      .replace(/\{nome\}/gi, nome.trim())
      .replace(/\{segmento\}/gi, segmento)
      .replace(/\{marca\}/gi, config.nome_marca);

    const url = zapLinkCfg(msg);
    setEnviando(false);
    setNome('');
    setWhatsapp('');
    fecharMicroWhats();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Dialog
      open={microWhatsOpen}
      onClose={fecharMicroWhats}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3.5, overflow: 'hidden' } }}
    >
      <DialogTitle
        sx={{
          bgcolor: NAVY,
          color: '#fff',
          py: 2.25,
          px: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `3px solid ${GOLD}`,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              bgcolor: '#25D366',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <WhatsAppIcon />
          </Box>
          <Box>
            <Typography fontWeight={800} fontSize={16} lineHeight={1.2}>
              {cfg.titulo || 'Fale com um especialista'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)' }}>
              {config.nome_marca} · Atendimento rápido
            </Typography>
          </Box>
        </Stack>
        <IconButton onClick={fecharMicroWhats} size="small" sx={{ color: 'rgba(255,255,255,0.8)' }} aria-label="Fechar">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        <Typography variant="body2" color="text.secondary" mb={2.5} mt={0.5}>
          {cfg.subtitulo || 'Preencha rapidamente seus dados para iniciar o atendimento pelo WhatsApp.'}
        </Typography>

        <Box component="form" onSubmit={enviar} noValidate>
          <Stack spacing={2}>
            <TextField
              fullWidth
              size="small"
              label="Seu nome"
              placeholder="Ex.: Maria Silva"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoFocus
            />
            <TextField
              fullWidth
              size="small"
              label="Seu WhatsApp (DDD + número)"
              placeholder="(75) 99999-9999"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
            <TextField
              fullWidth
              select
              size="small"
              label="Segmento de interesse"
              value={segmento}
              onChange={(e) => setSegmento(e.target.value)}
            >
              {cfg.segmentos.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>

            {erro && <Alert severity="error" sx={{ py: 0.5 }}>{erro}</Alert>}

            <Button
              type="submit"
              fullWidth
              size="large"
              variant="contained"
              startIcon={<WhatsAppIcon />}
              disabled={enviando}
              sx={{
                bgcolor: '#25D366',
                color: '#fff',
                fontWeight: 700,
                py: 1.25,
                borderRadius: 2.5,
                '&:hover': { bgcolor: '#1EBE5A' },
              }}
            >
              {enviando ? 'Abrindo WhatsApp...' : cfg.botao_texto || 'Iniciar conversa no WhatsApp'}
            </Button>

            <Typography variant="caption" color="text.secondary" textAlign="center">
              Ao continuar, você concorda com nossa{' '}
              <Box component="a" href="#/privacidade" onClick={fecharMicroWhats} sx={{ color: NAVY, fontWeight: 600 }}>
                Política de Privacidade
              </Box>
              .
            </Typography>
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

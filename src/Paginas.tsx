import { useState } from 'react';
import {
  Box, Button, Container, Grid, Paper, Typography, Stack, TextField, MenuItem, Checkbox, FormControlLabel, Avatar, Accordion, AccordionSummary, AccordionDetails, Alert,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { NAVY, GOLD } from './Layout';
import { useSiteConfig } from './SiteConfigContext';
import SimuladorCard from './SimuladorCard';
import BannerRotativo from './BannerRotativo';
import { SecaoContempladas } from './Contempladas';
import { Categoria, brl } from './simulador';
import { salvarCandidato, salvarLeadSimples, CURRICULO_MAX, CURRICULO_TIPOS } from './supabase';
import { trackJobApplication, trackLeadCreated, trackWhatsAppClick } from './analytics';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import NorthEastIcon from '@mui/icons-material/NorthEast';
import CheckIcon from '@mui/icons-material/Check';
import GroupsIcon from '@mui/icons-material/Groups';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

/* ---------- blocos reutilizáveis ---------- */

function Banner({ kicker, titulo, texto, imagem }: { kicker?: string; titulo: string; texto?: string; imagem?: string }) {
  return (
    <Box
      sx={{
        position: 'relative',
        color: '#fff',
        minHeight: imagem ? { xs: 250, md: 320 } : undefined,
        display: 'flex',
        alignItems: 'center',
        backgroundImage: imagem
          ? `linear-gradient(92deg, rgba(6,20,42,0.95) 0%, rgba(11,31,58,0.86) 46%, rgba(11,31,58,0.52) 76%, rgba(6,20,42,0.22) 100%), url(${imagem})`
          : `linear-gradient(135deg, ${NAVY}, #1E3A66)`,
        backgroundSize: 'cover',
        backgroundPosition: { xs: '72% center', md: 'center' },
        py: { xs: 6, md: 8 },
      }}
    >
      <Container maxWidth="lg">
        {kicker && <Typography sx={{ color: GOLD, fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>{kicker}</Typography>}
        <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 46 }, mt: 1, maxWidth: 740 }}>{titulo}</Typography>
        {texto && <Typography sx={{ opacity: 0.88, mt: 2, maxWidth: 640, fontSize: 18 }}>{texto}</Typography>}
      </Container>
    </Box>
  );
}

function CTA({ titulo = 'Seu sonho é o nosso propósito.', texto = 'Converse com nossa equipe e conheça as possibilidades para seus projetos.', segmento = '' }: { titulo?: string; texto?: string; segmento?: string }) {
  const { abrirMicroWhats } = useSiteConfig();
  return (
    <Box sx={{ background: `linear-gradient(135deg, ${NAVY}, #1E3A66)`, py: 8 }}>
      <Container maxWidth="lg">
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={7}>
            <Typography sx={{ color: GOLD, fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>SEU PRÓXIMO PASSO</Typography>
            <Typography variant="h3" sx={{ color: '#fff', fontSize: { xs: 28, md: 38 }, mt: 1 }}>{titulo}</Typography>
            <Typography sx={{ color: 'rgba(255,255,255,.8)', mt: 1 }}>{texto}</Typography>
          </Grid>
          <Grid item xs={12} md={5}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent={{ md: 'flex-end' }}>
              <Button href="#/simulacao" size="large" variant="contained" color="secondary" sx={{ whiteSpace: 'nowrap' }}>Solicitar minha simulação →</Button>
              <Button type="button" onClick={() => abrirMicroWhats(segmento)} size="large" variant="outlined" startIcon={<WhatsAppIcon />} sx={{ color: '#fff', borderColor: '#fff', whiteSpace: 'nowrap' }}>Fale pelo WhatsApp</Button>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

const PASSOS = [
  ['01', 'Defina seu objetivo', 'Escolha o bem ou serviço que deseja conquistar.'],
  ['02', 'Encontre seu plano', 'Conheça as opções de crédito e parcelas adequadas ao seu planejamento.'],
  ['03', 'Participe do grupo', 'Contribua mensalmente e concorra à contemplação por sorteio ou lance.'],
  ['04', 'Realize sua conquista', 'Utilize seu crédito após a contemplação e o cumprimento das condições contratuais.'],
];

const NOTA = 'Consórcio não possui juros de financiamento, mas inclui taxa de administração e pode incluir fundo de reserva, seguro e reajustes. Não há garantia de data de contemplação.';

function Passos() {
  return (
    <Box sx={{ py: 9, bgcolor: '#fff' }}>
      <Container maxWidth="lg">
        <Box textAlign="center" mb={6}>
          <Typography sx={{ color: GOLD, fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>PLANEJAMENTO PARA CONQUISTAR</Typography>
          <Typography variant="h3" color="primary" sx={{ fontSize: { xs: 28, md: 38 }, mt: 1 }}>Como funciona o consórcio?</Typography>
          <Typography color="text.secondary" mt={1}>Uma forma planejada de conquistar seus bens e realizar seus projetos.</Typography>
        </Box>
        <Grid container spacing={3}>
          {PASSOS.map(([n, t, d]) => (
            <Grid item xs={12} sm={6} md={3} key={n}>
              <Paper sx={{ p: 3, height: '100%', borderTop: `4px solid ${GOLD}` }}>
                <Avatar sx={{ bgcolor: NAVY, color: GOLD, fontWeight: 800, mb: 2 }}>{n}</Avatar>
                <Typography variant="h6" fontWeight={800}>{t}</Typography>
                <Typography variant="body2" color="text.secondary" mt={1}>{d}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
        <Typography variant="body2" color="text.secondary" textAlign="center" mt={4}>{NOTA}</Typography>
      </Container>
    </Box>
  );
}

/* ---------- Início ---------- */

const INTERESSE_LABEL: Record<string, string> = {
  imovel: 'Imóveis',
  veiculo: 'Veículos',
  servicos: 'Serviços',
};

function FormInicial() {
  const [nome, setNome] = useState('');
  const [tel, setTel] = useState('');
  const [interesse, setInteresse] = useState('');
  const [ok, setOk] = useState(false);
  const [msg, setMsg] = useState('');

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const digitos = tel.replace(/\D/g, '');
    if (nome.trim().length < 3 || digitos.length < 10 || digitos.length > 11 || !interesse || !ok) {
      setMsg('Preencha nome, WhatsApp válido, interesse e aceite a política.');
      return;
    }
    try {
      await salvarLeadSimples({
        nome: nome.trim(),
        whatsapp: digitos,
        origem: 'Formulário',
        segmento_interesse: INTERESSE_LABEL[interesse] || interesse,
      });
      window.oaiq?.('measure', 'lead_created', { type: 'customer_action' });
      trackLeadCreated('Formulário Inicial', INTERESSE_LABEL[interesse] || interesse);
    } catch (err) { console.error(err); }
    window.location.hash = `/simulacao?i=${encodeURIComponent(interesse)}`;
  };

  return (
    <Paper component="form" onSubmit={enviar} sx={{ p: { xs: 3, md: 4 } }} elevation={8}>
      <Typography variant="h5" fontWeight={800}>Encontre seu plano ideal</Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>Preencha seus dados e fale com um especialista.</Typography>
      <Stack spacing={2}>
        <TextField label="Nome completo" size="small" value={nome} onChange={(e) => setNome(e.target.value)} />
        <TextField label="WhatsApp (DDD + número)" size="small" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="(75) 99999-9999" />
        <TextField select label="Tenho interesse em" size="small" value={interesse} onChange={(e) => setInteresse(e.target.value)}>
          <MenuItem value="imovel">Imóveis</MenuItem>
          <MenuItem value="veiculo">Veículos</MenuItem>
          <MenuItem value="servicos">Serviços</MenuItem>
        </TextField>
        <FormControlLabel control={<Checkbox checked={ok} onChange={(e) => setOk(e.target.checked)} />} label={<Typography variant="caption">Li a <a href="#/privacidade">Política de Privacidade</a>.</Typography>} />
        {msg && <Typography variant="caption" color="error">{msg}</Typography>}
        <Button type="submit" size="large" variant="contained" color="secondary">Continuar minha simulação →</Button>
      </Stack>
    </Paper>
  );
}

const VALORES = [
  ['Atendimento personalizado', 'Orientação de acordo com seus objetivos.'],
  ['Transparência', 'Informações claras em todas as etapas.'],
  ['Planejamento responsável', 'Respeito à sua realidade financeira.'],
  ['Compromisso', 'Dedicação às suas próximas conquistas.'],
];

export function Inicio() {
  const { config } = useSiteConfig();
  return (
    <>
      <BannerRotativo />

      {/* Seção do formulário "Encontre seu plano ideal" logo abaixo do Banner Rotativo */}
      <Box sx={{ bgcolor: '#F4F6FA', py: { xs: 6, md: 8 }, borderBottom: '1px solid #E5E7EB' }}>
        <Container maxWidth="lg">
          <Grid container spacing={5} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography sx={{ color: GOLD, fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>
                ATENDIMENTO CONSULTIVO
              </Typography>
              <Typography variant="h3" color="primary" sx={{ fontSize: { xs: 28, md: 40 }, fontWeight: 800, mt: 1, lineHeight: 1.15 }}>
                {config.hero_titulo}{' '}
                <Box component="span" sx={{ color: GOLD }}>{config.hero_destaque}</Box>
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 2, fontSize: 17, lineHeight: 1.6 }}>
                {config.hero_subtitulo}
              </Typography>
              <Button href="#/simulacao" size="large" variant="outlined" color="primary" sx={{ mt: 3.5, fontWeight: 700 }}>
                Ir direto para o simulador completo →
              </Button>
            </Grid>
            <Grid item xs={12} md={6}>
              <FormInicial />
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Grid container spacing={3}>
          {config.cards_produtos.map((p, idx) => (
            <Grid item xs={12} md={4} key={p.titulo + idx}>
              <Paper sx={{ p: 4, minHeight: 300, color: '#fff', backgroundImage: `linear-gradient(to top, rgba(6,20,42,.92) 15%, rgba(6,20,42,.2) 80%), url(${p.imagem})`, backgroundSize: 'cover', backgroundPosition: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                <Typography variant="h4" fontWeight={500}>Consórcio de <b>{p.titulo}</b></Typography>
                <Typography sx={{ opacity: 0.85, my: 1 }}>{p.descricao}</Typography>
                <Button href={`#${p.rota}`} variant="outlined" sx={{ color: '#fff', borderColor: GOLD, alignSelf: 'flex-start' }}>Conheça as opções →</Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      <SecaoContempladas />

      <Passos />
      <Box textAlign="center" pb={6} bgcolor="#fff"><Button href="#/como-funciona">Entenda todos os detalhes →</Button></Box>

      <Container maxWidth="lg" sx={{ py: 9 }}>
        <Grid container spacing={5} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography sx={{ color: GOLD, fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>CONHEÇA A VX3 CONSÓRCIOS</Typography>
            <Typography variant="h3" color="primary" sx={{ fontSize: { xs: 28, md: 38 }, my: 1 }}>
              Mais do que consórcios, <Box component="span" sx={{ color: GOLD }}>construímos possibilidades.</Box>
            </Typography>
            <Typography color="text.secondary" mb={3}>Atendimento personalizado, transparência e responsabilidade para orientar suas decisões.</Typography>
            <Button href="#/quem-somos" variant="contained" color="primary">Conheça nossa empresa →</Button>
          </Grid>
          <Grid item xs={12} md={6}>
            <Grid container spacing={2}>
              {VALORES.map(([t, d]) => (
                <Grid item xs={12} sm={6} key={t}>
                  <Stack direction="row" spacing={1.5}>
                    <CheckCircleIcon color="secondary" />
                    <Box><Typography fontWeight={700}>{t}</Typography><Typography variant="body2" color="text.secondary">{d}</Typography></Box>
                  </Stack>
                </Grid>
              ))}
            </Grid>
          </Grid>
        </Grid>
      </Container>

      <CTA />
    </>
  );
}

/* ---------- Páginas de produto ---------- */

function Produto({ kicker, titulo, texto, itens, cat, imagem, segmentoWhats }: { kicker: string; titulo: string; texto: string; itens: [string, string][]; cat: Categoria; imagem?: string; segmentoWhats?: string }) {
  return (
    <>
      <Banner kicker={kicker} titulo={titulo} texto={texto} imagem={imagem} />
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Grid container spacing={3}>
          {itens.map(([t, d]) => (
            <Grid item xs={12} sm={6} md={4} key={t}>
              <Paper sx={{ p: 3, height: '100%', borderTop: `4px solid ${GOLD}` }}>
                <Typography variant="h6" fontWeight={800}>{t}</Typography>
                <Typography variant="body2" color="text.secondary" mt={1}>{d}</Typography>
                <Button href={`#/simulacao?i=${cat}`} sx={{ mt: 1 }}>Simular →</Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
        <Typography variant="body2" color="text.secondary" mt={4}>{NOTA}</Typography>
      </Container>
      <CTA segmento={segmentoWhats} />
    </>
  );
}

export function Imoveis() {
  const { config } = useSiteConfig();
  return (
    <Produto
      cat="imovel"
      segmentoWhats="Imóveis"
      imagem={config.imagens.header_imoveis}
      kicker="CONSÓRCIO DE IMÓVEIS"
      titulo="Conquiste o imóvel dos seus planos"
      texto="Planejamento para comprar, construir ou investir sem juros de financiamento."
      itens={[['Casa e apartamento', 'Para morar com a sua família.'], ['Terreno', 'Para começar seu projeto do zero.'], ['Imóvel comercial', 'Para o seu negócio crescer.'], ['Construção e reforma', 'Use a carta para construir ou reformar.']]}
    />
  );
}
export function Veiculos() {
  const { config } = useSiteConfig();
  return (
    <Produto
      cat="veiculo"
      segmentoWhats="Veículos"
      imagem={config.imagens.header_veiculos}
      kicker="CONSÓRCIO DE VEÍCULOS"
      titulo="Seu próximo veículo com planejamento"
      texto="Carro, moto, utilitário e veículos de trabalho em parcelas que cabem no seu orçamento."
      itens={[['Carro', 'Novo ou seminovo.'], ['Moto', 'Mobilidade com economia.'], ['Utilitário', 'Para o dia a dia profissional.'], ['Pesados', 'Caminhões, máquinas e implementos.']]}
    />
  );
}
export function Servicos() {
  const { config } = useSiteConfig();
  return (
    <Produto
      cat="servicos"
      segmentoWhats="Serviços"
      imagem={config.imagens.header_servicos}
      kicker="CONSÓRCIO DE SERVIÇOS"
      titulo="Realize projetos pessoais com planejamento"
      texto="Saúde, estética, bem-estar e viagens, sem pagar juros de financiamento."
      itens={[['Saúde', 'Tratamentos e procedimentos.'], ['Estética', 'Cuide da sua autoestima.'], ['Bem-estar', 'Qualidade de vida em primeiro lugar.'], ['Viagens', 'Planeje a viagem dos sonhos.']]}
    />
  );
}

/* ---------- Institucionais ---------- */

export function QuemSomos() {
  const { config } = useSiteConfig();
  return (
    <>
      <Banner kicker="QUEM SOMOS" titulo="Mais do que consórcios, construímos possibilidades." texto={`A ${config.nome_marca} orienta pessoas e empresas a planejar suas conquistas com responsabilidade.`} imagem={config.imagens.header_quem_somos} />
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography color="text.secondary" mb={4} maxWidth={760}>
          {config.quem_somos_texto}
        </Typography>
        <Grid container spacing={3}>
          {VALORES.map(([t, d]) => (
            <Grid item xs={12} sm={6} md={3} key={t}>
              <Paper sx={{ p: 3, height: '100%' }}>
                <CheckCircleIcon color="secondary" />
                <Typography variant="h6" fontWeight={800} mt={1}>{t}</Typography>
                <Typography variant="body2" color="text.secondary" mt={1}>{d}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>
      <CTA />
    </>
  );
}

const FAQ = [
  ['Como sou contemplado?', 'Por sorteio mensal ou por lance, conforme as regras do grupo.'],
  ['Existem juros no consórcio?', 'Não há juros de financiamento. Há taxa de administração e pode haver fundo de reserva, seguro e reajustes, conforme contrato.'],
  ['Posso dar lance?', 'Sim, oferecendo um valor para tentar antecipar sua contemplação.'],
  ['Há garantia de data de contemplação?', 'Não. A contemplação depende de sorteio ou lance.'],
];

export function ComoFunciona() {
  const { config } = useSiteConfig();
  return (
    <>
      <Banner kicker="PLANEJAMENTO PARA CONQUISTAR" titulo="Como funciona o consórcio?" texto="Uma forma planejada de conquistar seus bens e realizar seus projetos." imagem={config.imagens.header_como_funciona} />
      <Passos />
      <Container maxWidth="md" sx={{ pb: 8, pt: 2 }}>
        <Typography variant="h4" color="primary" fontWeight={800} mb={3}>Dúvidas frequentes</Typography>
        {FAQ.map(([q, a]) => (
          <Accordion key={q}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography fontWeight={700}>{q}</Typography></AccordionSummary>
            <AccordionDetails><Typography color="text.secondary">{a}</Typography></AccordionDetails>
          </Accordion>
        ))}
      </Container>
      <CTA />
    </>
  );
}

export function Simulacao({ cat }: { cat?: Categoria }) {
  const { config } = useSiteConfig();
  return (
    <>
      <Banner kicker="SIMULAÇÃO" titulo="Simule seu consórcio" texto="Escolha categoria, valor e prazo e receba uma proposta personalizada pelo WhatsApp." imagem={config.imagens.header_simulacao} />
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <SimuladorCard key={cat ?? 'imovel'} inicial={cat ?? 'imovel'} />
      </Container>
    </>
  );
}

export function Obrigado() {
  const { config, zapLinkCfg } = useSiteConfig();
  const nome = sessionStorage.getItem('vertex_nome');
  const msg = sessionStorage.getItem('vertex_wa_msg') ?? `Olá! Vim pelo site da ${config.nome_marca}.`;
  const bruto = sessionStorage.getItem('vertex_resumo');
  const r: { categoria: string; valor: number; prazo: number; parcela: number; meiaParcela: number } | null = bruto ? JSON.parse(bruto) : null;
  return (
    <Container maxWidth="sm" sx={{ py: { xs: 6, md: 10 }, textAlign: 'center' }}>
      <CheckCircleIcon color="secondary" sx={{ fontSize: 88 }} />
      <Typography variant="h3" color="primary" sx={{ fontSize: { xs: 30, md: 40 }, mt: 2 }}>
        Obrigado{nome ? `, ${nome}` : ''}!
      </Typography>
      <Typography sx={{ mt: 2, fontSize: 18 }} color="text.secondary">
        Recebemos sua solicitação. Nossa equipe logo entrará em contato com você.
      </Typography>

      {r && (
        <Paper sx={{ mt: 4, p: 3, textAlign: 'left', borderTop: `4px solid ${GOLD}` }}>
          <Typography variant="h6" fontWeight={800} mb={2}>Resumo da sua simulação</Typography>
          {([
            ['Categoria', r.categoria],
            ['Valor da carta', brl(r.valor)],
            ['Prazo', `${r.prazo} meses`],
          ] as [string, string][]).map(([k, v]) => (
            <Stack key={k} direction="row" justifyContent="space-between" py={1} sx={{ borderBottom: '1px solid #E5E7EB' }}>
              <Typography color="text.secondary">{k}</Typography>
              <Typography fontWeight={700}>{v}</Typography>
            </Stack>
          ))}
          <Stack direction="row" justifyContent="space-between" py={1} sx={{ borderBottom: '1px solid #E5E7EB' }}>
            <Typography color="text.secondary">Parcela normal</Typography>
            <Typography fontWeight={700} sx={{ textDecoration: 'line-through', color: 'text.disabled' }}>{brl(r.parcela)}</Typography>
          </Stack>
          <Stack direction="row" justifyContent="space-between" alignItems="center" pt={1.5}>
            <Typography color="text.secondary" variant="body2">Plano especial até a contemplação<br />(meia parcela)</Typography>
            <Typography variant="h5" fontWeight={800} color="secondary.main">{brl(r.meiaParcela)}/mês</Typography>
          </Stack>
          <Typography variant="caption" color="text.secondary" display="block" mt={2}>
            Valores estimados, sujeitos à análise e às regras da administradora.
          </Typography>
        </Paper>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center" mt={4}>
        <Button href={zapLinkCfg(msg)} onClick={() => trackWhatsAppClick('Obrigado')} target="_blank" size="large" variant="contained" color="secondary" startIcon={<WhatsAppIcon />}>
          Falar agora com um consultor
        </Button>
        <Button href="#/" size="large" variant="outlined">Voltar ao início</Button>
      </Stack>
    </Container>
  );
}

export function Contato() {
  const { config, abrirMicroWhats } = useSiteConfig();
  return (
    <>
      <Banner kicker="CONTATO" titulo={`Fale com a ${config.nome_marca}`} texto="Nossa equipe está pronta para orientar você." imagem={config.imagens.header_contato} />
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h6" fontWeight={800}>WhatsApp</Typography>
          <Typography color="text.secondary" mb={2}>{config.whatsapp_exibicao}</Typography>
          {config.email && <Typography color="text.secondary" mb={1}>E-mail: {config.email}</Typography>}
          <Typography color="text.secondary" mb={1}>{config.endereco}</Typography>
          <Typography color="text.secondary" mb={3}>{config.horario}</Typography>
          <Button type="button" onClick={() => abrirMicroWhats()} variant="contained" color="secondary" startIcon={<WhatsAppIcon />}>Chamar no WhatsApp</Button>
        </Paper>
      </Container>
    </>
  );
}

const PILARES_EQUIPE = [
  [<NorthEastIcon key="1" fontSize="small" />, 'Desenvolvimento profissional', 'Aprendizado e evolução na carreira.'],
  [<CheckIcon key="2" fontSize="small" />, 'Capacitação contínua', 'Desenvolvimento de competências.'],
  [<GroupsIcon key="3" fontSize="small" />, 'Trabalho em equipe', 'Colaboração e comprometimento.'],
  [<ArrowForwardIcon key="4" fontSize="small" />, 'Cultura de resultados', 'Foco, responsabilidade e excelência.'],
];

const AREAS_INTERESSE = [
  'Consultor de Vendas / Comercial',
  'Atendimento ao Cliente',
  'Administrativo',
  'Financeiro',
  'Marketing',
  'Outra área',
];

export function Trabalhe() {
  const { config } = useSiteConfig();
  const [f, setF] = useState({ nome: '', telefone: '', email: '', cidade: '', area_interesse: '', exp_comercial: '', experiencia: '' });
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ok, setOk] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const escolher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const a = e.target.files?.[0] ?? null;
    setErro('');
    if (a && !CURRICULO_TIPOS.includes(a.type)) { setErro('Envie o currículo em PDF, DOC ou DOCX.'); e.target.value = ''; return; }
    if (a && a.size > CURRICULO_MAX) { setErro('O currículo deve ter no máximo 5 MB.'); e.target.value = ''; return; }
    setArquivo(a);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const tel = f.telefone.replace(/\D/g, '');
    if (f.nome.trim().length < 3) return setErro('Informe seu nome completo.');
    if (tel.length < 10 || tel.length > 11) return setErro('Informe um WhatsApp válido com DDD.');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErro('Informe um e-mail válido.');
    if (!f.area_interesse) return setErro('Selecione uma área de interesse.');
    if (!f.exp_comercial) return setErro('Informe se possui experiência comercial.');
    if (!arquivo) return setErro('Anexe seu currículo.');
    if (!ok) return setErro('Aceite a Política de Privacidade.');
    setErro('');
    setEnviando(true);
    try {
      const experienciaCompleta = [
        `Experiência comercial: ${f.exp_comercial}`,
        f.experiencia.trim(),
      ].filter(Boolean).join('\n');

      await salvarCandidato(
        {
          nome: f.nome.trim(),
          telefone: tel,
          email: f.email.trim(),
          cidade: f.cidade || undefined,
          area_interesse: f.area_interesse || undefined,
          experiencia: experienciaCompleta || undefined,
        },
        arquivo,
      );
      trackJobApplication(f.area_interesse);
      setSucesso(true);
    } catch (err) {
      console.error(err);
      setErro('Não foi possível enviar agora. Tente novamente em instantes.');
    }
    setEnviando(false);
  };

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          color: '#fff',
          minHeight: { xs: 300, md: 360 },
          display: 'flex',
          alignItems: 'center',
          backgroundImage: `linear-gradient(90deg, #06142A 0%, rgba(6, 20, 42, 0.94) 42%, rgba(11, 31, 58, 0.65) 68%, rgba(11, 31, 58, 0.15) 100%), url(${config.imagens.trabalhe_capa || '/img/trabalhe-capa.jpg'})`,
          backgroundSize: 'cover',
          backgroundPosition: { xs: '78% 18%', md: 'right 20%' },
          py: { xs: 6, md: 8 },
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ maxWidth: { xs: '100%', md: 620 } }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>
              TRABALHE CONOSCO
            </Typography>
            <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 48 }, fontWeight: 800, lineHeight: 1.15, mt: 1.5 }}>
              Construa sua carreira.
              <Box component="span" sx={{ display: 'block', color: GOLD }}>
                Faça parte da Vx3 Consórcios.
              </Box>
            </Typography>
            <Typography sx={{ opacity: 0.9, mt: 2.5, maxWidth: 480, fontSize: { xs: 16, md: 18 }, lineHeight: 1.5 }}>
              Buscamos profissionais comprometidos com resultados, desenvolvimento e excelência no atendimento.
            </Typography>
          </Box>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 8 } }}>
        <Grid container spacing={4} alignItems="flex-start">
          {/* Coluna esquerda: pilares */}
          <Grid item xs={12} md={5}>
            <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, bgcolor: '#EEF2F8', borderRadius: 3 }}>
              <Typography sx={{ color: GOLD, fontWeight: 700, letterSpacing: 1.5, fontSize: 12 }}>
                FAÇA PARTE DA NOSSA EQUIPE
              </Typography>
              <Typography variant="h4" fontWeight={800} color="primary" sx={{ mt: 1, lineHeight: 1.2 }}>
                Cresça com a nossa equipe.
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1.5, mb: 3 }}>
                Valorizamos dedicação, responsabilidade e colaboração.
              </Typography>

              <Stack spacing={2}>
                {PILARES_EQUIPE.map(([icon, titulo, desc]) => (
                  <Paper
                    key={titulo as string}
                    elevation={0}
                    sx={{
                      p: 2,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      borderRadius: 2.5,
                      borderLeft: `4px solid ${GOLD}`,
                      boxShadow: '0 2px 8px rgba(11,31,58,0.05)',
                    }}
                  >
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 2,
                        bgcolor: 'rgba(11, 31, 58, 0.08)',
                        color: NAVY,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {icon}
                    </Box>
                    <Box>
                      <Typography fontWeight={700} fontSize={15} color="primary">{titulo}</Typography>
                      <Typography variant="body2" color="text.secondary" fontSize={13}>{desc}</Typography>
                    </Box>
                  </Paper>
                ))}
              </Stack>
            </Paper>
          </Grid>

          {/* Coluna direita: formulário */}
          <Grid item xs={12} md={7}>
            <Paper
              elevation={4}
              sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, border: '1px solid #E5E7EB' }}
              component="form"
              onSubmit={enviar}
              noValidate
            >
              <Box textAlign="center" mb={4}>
                <Typography sx={{ color: GOLD, fontWeight: 700, letterSpacing: 1.5, fontSize: 12 }}>
                  BANCO DE TALENTOS VX3 CONSÓRCIOS
                </Typography>
                <Typography variant="h4" fontWeight={800} color="primary" sx={{ mt: 0.5 }}>
                  Envie seu currículo
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                  Preencha seus dados para participar do banco de talentos.
                </Typography>
              </Box>

              {sucesso ? (
                <Alert severity="success">
                  Candidatura enviada com sucesso! Entraremos em contato se houver uma oportunidade compatível.
                </Alert>
              ) : (
                <Grid container spacing={2.5}>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Nome completo" size="small" value={f.nome} onChange={set('nome')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="WhatsApp" size="small" value={f.telefone} onChange={set('telefone')} placeholder="(75) 99999-9999" />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="E-mail" size="small" type="email" value={f.email} onChange={set('email')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Cidade" size="small" value={f.cidade} onChange={set('cidade')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth select label="Área de interesse" size="small" value={f.area_interesse} onChange={set('area_interesse')}>
                      {AREAS_INTERESSE.map((area) => (
                        <MenuItem key={area} value={area}>{area}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth select label="Possui experiência comercial?" size="small" value={f.exp_comercial} onChange={set('exp_comercial')}>
                      <MenuItem value="Sim">Sim</MenuItem>
                      <MenuItem value="Não">Não</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Experiência profissional"
                      size="small"
                      multiline
                      minRows={4}
                      value={f.experiencia}
                      onChange={set('experiencia')}
                      placeholder="Conte brevemente sobre suas experiências anteriores..."
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body2" fontWeight={600} color="text.primary" mb={1}>
                      Currículo (PDF, DOC ou DOCX — até 5 MB)
                    </Typography>
                    <Button component="label" variant="outlined" startIcon={<UploadFileIcon />} sx={{ textTransform: 'none' }}>
                      {arquivo ? arquivo.name : 'Escolher arquivo'}
                      <input hidden type="file" accept=".pdf,.doc,.docx" onChange={escolher} />
                    </Button>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={<Checkbox checked={ok} onChange={(e) => setOk(e.target.checked)} />}
                      label={
                        <Typography variant="caption" color="text.secondary">
                          Li a <a href="#/privacidade">Política de Privacidade</a> e estou ciente do tratamento dos meus dados para recrutamento e seleção.
                        </Typography>
                      }
                    />
                  </Grid>
                  {erro && (
                    <Grid item xs={12}>
                      <Alert severity="error">{erro}</Alert>
                    </Grid>
                  )}
                  <Grid item xs={12}>
                    <Button type="submit" fullWidth size="large" variant="contained" color="secondary" disabled={enviando}>
                      {enviando ? 'Enviando...' : 'Enviar minha candidatura'}
                    </Button>
                  </Grid>
                </Grid>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}

function Texto({ titulo, children }: { titulo: string; children: string }) {
  return (
    <>
      <Banner titulo={titulo} />
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Typography color="text.secondary">{children}</Typography>
        <Typography variant="caption" color="text.secondary" display="block" mt={3}>
          {/* TODO: substituir por texto jurídico revisado por profissional */}
          Texto provisório. Substitua pelo documento oficial revisado antes de publicar.
        </Typography>
      </Container>
    </>
  );
}
export function Privacidade() {
  const { config } = useSiteConfig();
  const secoes: [string, string][] = [
    ['Responsável', `${config.nome_marca}, CNPJ ${config.cnpj}.`],
    [
      'Atendimento comercial',
      'Coletamos nome, WhatsApp, interesse, e-mail e cidade (quando informados) e dados da simulação (categoria, valor da carta, prazo e parcela estimada) para responder solicitações e elaborar propostas. Os dados enviados são armazenados em banco de dados da plataforma Supabase.',
    ],
    [
      'Recrutamento',
      'O banco de talentos utiliza nome, telefone, e-mail, cidade, área de interesse, experiência e currículo para avaliar candidaturas e contatar candidatos. Os registros são separados dos leads comerciais, e os currículos ficam armazenados em bucket privado do Supabase, com acesso restrito à equipe autorizada. Evite incluir dados sensíveis ou documentos pessoais desnecessários.',
    ],
    [
      'Tratamento e segurança',
      'O tratamento atende às solicitações dos titulares e às medidas preliminares relacionadas a propostas, conforme aplicável. Utilizamos serviços de terceiros para hospedagem, armazenamento e proteção contra abuso, sujeitos às respectivas condições e a possíveis transferências internacionais. O acesso é limitado a pessoas autorizadas. Os dados são mantidos pelo tempo necessário às finalidades informadas e às obrigações legais aplicáveis.',
    ],
    [
      'Direitos e contato',
      `Você pode solicitar acesso, correção, informações sobre compartilhamento, eliminação quando aplicável e exercer os demais direitos previstos na LGPD pelo WhatsApp ${config.whatsapp_exibicao}. ${config.endereco}.`,
    ],
  ];

  return (
    <>
      <Banner titulo="Política de Privacidade" />
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Stack spacing={4}>
          {secoes.map(([t, d]) => (
            <Box key={t}>
              <Typography variant="h5" fontWeight={800} color="primary" mb={1}>{t}</Typography>
              <Typography color="text.secondary">{d}</Typography>
            </Box>
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary" display="block" mt={4}>
          Texto base: revise com um profissional jurídico antes de publicar.
        </Typography>
      </Container>
    </>
  );
}
export const Termos = () => (
  <Texto titulo="Termos de uso">
    As simulações exibidas são estimativas e não constituem proposta ou garantia de contemplação. Valores e condições finais dependem da análise e das regras da administradora do consórcio.
  </Texto>
);

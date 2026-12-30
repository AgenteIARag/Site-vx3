import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { Header, Footer, ZapFlutuante } from './Layout';
import { Inicio, Imoveis, Veiculos, Servicos, QuemSomos, ComoFunciona, Simulacao, Contato, Obrigado, Trabalhe, Privacidade, Termos } from './Paginas';
import { PaginaContempladas } from './Contempladas';
import Admin from './Admin';
import { SiteConfigProvider } from './SiteConfigContext';
import { Categoria } from './simulador';
import { trackPageView } from './analytics';

function lerHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { path, params: new URLSearchParams(qs ?? '') };
}

function ConteudoApp() {
  const [rota, setRota] = useState(lerHash());
  useEffect(() => {
    const on = () => { setRota(lerHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    trackPageView(rota.path);
  }, [rota.path]);

  if (rota.path === '/admin') {
    return <Admin />;
  }

  const i = rota.params.get('i');
  const cat = (['imovel', 'veiculo', 'pesados', 'servicos'] as string[]).includes(i ?? '') ? (i as Categoria) : undefined;

  const paginas: Record<string, JSX.Element> = {
    '/': <Inicio />,
    '/quem-somos': <QuemSomos />,
    '/imoveis': <Imoveis />,
    '/veiculos': <Veiculos />,
    '/servicos': <Servicos />,
    '/contempladas': <PaginaContempladas />,
    '/como-funciona': <ComoFunciona />,
    '/simulacao': <Simulacao cat={cat} />,
    '/contato': <Contato />,
    '/obrigado': <Obrigado />,
    '/trabalhe-conosco': <Trabalhe />,
    '/privacidade': <Privacidade />,
    '/termos': <Termos />,
  };

  return (
    <Box>
      <Header rota={rota.path} />
      <main>{paginas[rota.path] ?? <Inicio />}</main>
      <Footer />
      <ZapFlutuante />
    </Box>
  );
}

export default function App() {
  return (
    <SiteConfigProvider>
      <ConteudoApp />
    </SiteConfigProvider>
  );
}

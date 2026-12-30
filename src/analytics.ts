const BASE_TITLE = 'Vx3 Consórcios';

const ROUTE_TITLES: Record<string, string> = {
  '/': `${BASE_TITLE} | Planeje sua conquista sem juros`,
  '/quem-somos': `Quem Somos | ${BASE_TITLE}`,
  '/imoveis': `Consórcio de Imóveis | ${BASE_TITLE}`,
  '/veiculos': `Consórcio de Veículos | ${BASE_TITLE}`,
  '/servicos': `Consórcio de Serviços | ${BASE_TITLE}`,
  '/contempladas': `Cartas Contempladas | ${BASE_TITLE}`,
  '/como-funciona': `Como Funciona | ${BASE_TITLE}`,
  '/simulacao': `Simule seu Consórcio | ${BASE_TITLE}`,
  '/contato': `Contato | ${BASE_TITLE}`,
  '/obrigado': `Simulação Enviada | ${BASE_TITLE}`,
  '/trabalhe-conosco': `Trabalhe Conosco | ${BASE_TITLE}`,
  '/privacidade': `Política de Privacidade | ${BASE_TITLE}`,
  '/termos': `Termos de Uso | ${BASE_TITLE}`,
};

function pushDataLayer(payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

/** Sends a named event to GTM dataLayer and direct GA4 (gtag) when configured. */
export function trackEvent(eventName: string, params: Record<string, unknown> = {}) {
  pushDataLayer({ event: eventName, ...params });
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

/** Tracks SPA route views while excluding the internal /admin area. */
export function trackPageView(path: string) {
  if (typeof window === 'undefined' || path.startsWith('/admin')) return;
  const pageTitle = ROUTE_TITLES[path] ?? ROUTE_TITLES['/'];
  document.title = pageTitle;
  const params = {
    page_path: path,
    page_location: window.location.href,
    page_title: pageTitle,
  };
  pushDataLayer({ event: 'page_view', ...params });
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', params);
  }
}

export function trackLeadCreated(origem: string, segmento?: string, valorCarta?: number, prazoMeses?: number) {
  trackEvent('generate_lead', {
    lead_source: origem,
    segment: segmento,
    currency: 'BRL',
    value: valorCarta ?? 0,
    term_months: prazoMeses,
  });
}

export function trackSimulationComplete(segmento: string, valorCarta: number, prazoMeses: number, parcelaEstimada: number) {
  trackEvent('simulation_complete', {
    segment: segmento,
    currency: 'BRL',
    value: valorCarta,
    term_months: prazoMeses,
    estimated_installment: parcelaEstimada,
  });
  trackLeadCreated('Simulador', segmento, valorCarta, prazoMeses);
}

export function trackWhatsAppClick(origem: string, extra: Record<string, unknown> = {}) {
  trackEvent('whatsapp_click', { source: origem, ...extra });
}

export function trackJobApplication(area?: string) {
  trackEvent('job_application', { area_interesse: area || 'Não informada' });
}

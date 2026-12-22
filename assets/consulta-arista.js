(() => {
  const panel = document.getElementById('consulta-arista');
  const restore = document.getElementById('volver-consulta-arista');
  if (!panel?.showModal || !restore) return;

  const key = 'arista.consulta.v1';
  const day = 24 * 60 * 60 * 1000;
  const article = document.querySelector('.article-main .article-content');
  const button = panel.querySelector('a');
  const blocked = ['#contacto', '#colaboraciones'].map(id => document.querySelector(id)).filter(Boolean);
  const waiting = new AbortController();
  const options = { signal: waiting.signal };
  let timer;
  let whatsapp = false;

  function track(event) {
    // Solo nombres fijos. No se envían campos del formulario ni el mensaje.
    try { window.clarity?.('event', event); } catch {}
  }

  // Un mismo plazo para la portada y los artículos. Sin cookies de identificación.
  function recent() {
    for (const type of ['localStorage', 'sessionStorage']) {
      try {
        const data = JSON.parse(window[type].getItem(key));
        if (data?.until > Date.now()) return data;
      } catch {}
    }
    return null;
  }

  function remember(allowRestore) {
    const value = JSON.stringify({ until: Date.now() + day, allowRestore });
    for (const type of ['localStorage', 'sessionStorage']) {
      try {
        window[type].setItem(key, value);
        break;
      } catch {}
    }
  }

  function stop() {
    clearTimeout(timer);
    waiting.abort();
  }

  function contactStarted() {
    stop();
    remember(false);
    restore.hidden = true;
  }

  function inView(element) {
    const rect = element.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  }

  function open(manual) {
    if (panel.open || document.querySelector('dialog[open], .mobile-menu[open]')) return;
    whatsapp = false;
    panel.showModal();
    document.documentElement.classList.add('con-consulta-arista');
    remember(true);
    track('popup_visto');
    if (manual) track('popup_reabierto');
  }

  function checkProgress() {
    const rect = article?.getBoundingClientRect();
    if (rect && rect.top + rect.height * .7 > window.innerHeight) return;
    stop();
    if (document.hidden) return;
    const saved = recent();
    if (saved) {
      restore.hidden = !saved.allowRestore;
      return;
    }
    if (document.activeElement?.closest('form, input, textarea, select, [contenteditable="true"]') ||
        blocked.some(inView) || window.getSelection()?.toString().trim()) return;
    open(false);
  }

  function schedule() {
    clearTimeout(timer);
    window.removeEventListener('scroll', checkProgress);
    if (document.hidden) return;
    timer = setTimeout(() => {
      if (article) window.addEventListener('scroll', checkProgress, { ...options, passive: true });
      checkProgress();
    }, 20000);
  }

  // La X, Escape, Seguir leyendo y el fondo pasan por un solo evento de cierre.
  panel.addEventListener('close', () => {
    document.documentElement.classList.remove('con-consulta-arista');
    if (!whatsapp) {
      remember(true);
      restore.hidden = false;
      track('popup_cerrado');
    }
  });
  restore.addEventListener('click', () => open(true));
  panel.querySelectorAll('[data-cerrar]').forEach(control => {
    control.addEventListener('click', () => panel.close());
  });
  let outside = false;
  panel.addEventListener('pointerdown', e => { outside = e.target === panel; });
  panel.addEventListener('click', e => {
    if (outside && e.target === panel && panel.open) panel.close();
    outside = false;
  });

  // En portada el enlace ya está incluido en el seguimiento habitual de Google Ads.
  function goToWhatsApp() {
    if (!panel.open || whatsapp) return;
    whatsapp = true;
    track('popup_whatsapp');
    contactStarted();
    panel.close();
  }
  button.addEventListener('click', goToWhatsApp);
  button.addEventListener('auxclick', e => { if (e.button === 1) goToWhatsApp(); });

  // No interrumpir a quien ya inició contacto o está completando el formulario.
  document.querySelectorAll('a[href^="https://wa.me/"], a[href^="tel:"], a[href^="mailto:"]').forEach(link => {
    if (!panel.contains(link)) link.addEventListener('click', contactStarted);
  });
  const form = document.getElementById('arista-contact-form');
  form?.addEventListener('input', () => { stop(); restore.hidden = true; }, { once: true });
  form?.addEventListener('submit', contactStarted);
  const saved = recent();
  if (saved) {
    restore.hidden = !saved.allowRestore;
  } else {
    document.addEventListener('visibilitychange', schedule, options);
    schedule();
  }
})();

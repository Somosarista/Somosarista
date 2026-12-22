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

  // Una apertura del detalle por vista, aunque se pliegue y despliegue varias veces.
  function setupSheet(dialog, log) {
    const mobile = dialog.ownerDocument.defaultView.matchMedia('(max-width: 760px), (max-height: 540px)');
    const handle = dialog.querySelector('.consulta-tirador');
    const label = handle.querySelector('span');
    const rows = dialog.querySelectorAll('.consulta-foto > div, #consulta-detalle > div');
    let expanded = false;
    let counted = false;
    let drag = null;
    let moved = false;

    function settle(next) {
      expanded = next;
      if (next) dialog.classList.add('con-foto');
      dialog.classList.toggle('ampliado', next);
      dialog.classList.remove('arrastrando');
      dialog.style.removeProperty('--despliegue');
      handle.setAttribute('aria-expanded', String(next));
      label.textContent = next ? 'Ver menos' : 'Ver detalles';
      if (!next) dialog.scrollTop = 0;
      if (next && !counted) {
        counted = true;
        log('popup_desplegado');
      }
    }

    function reset() {
      drag = null;
      moved = counted = false;
      dialog.classList.remove('con-foto');
      settle(false);
    }
    dialog.addEventListener('close', reset);
    mobile.addEventListener('change', reset);

    dialog.addEventListener('pointerdown', event => {
      if (!mobile.matches || !event.isPrimary || event.button !== 0) return;
      moved = false;
      const grip = event.target.closest('.consulta-barra, h2, .consulta-foto, #consulta-detalle');
      if (!grip) return;
      const height = Array.from(rows).reduce((sum, row) => sum + row.scrollHeight, 0);
      drag = { id: event.pointerId, y: event.clientY, height: Math.max(1, height) };
      grip.setPointerCapture(event.pointerId);
    });
    dialog.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dy = drag.y - event.clientY;
      if (!moved && Math.abs(dy) < 6) return;
      moved = true;
      const ratio = Math.max(0, Math.min(1, Number(expanded) + dy / drag.height));
      dialog.classList.add('arrastrando', 'con-foto');
      dialog.style.setProperty('--despliegue', ratio + 'fr');
    });
    dialog.addEventListener('pointerup', event => {
      if (drag?.id !== event.pointerId) return;
      const dy = drag.y - event.clientY;
      drag = null;
      if (Math.abs(dy) >= 6) moved = true;
      if (moved) settle(Math.abs(dy) >= 40 ? dy > 0 : expanded);
    });
    dialog.addEventListener('lostpointercapture', event => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      settle(expanded);
    });
    dialog.addEventListener('click', event => {
      if (!mobile.matches || !event.target.closest('.consulta-barra, h2')) return;
      // Algunos navegadores generan un clic después de soltar el dedo.
      if (event.detail && moved) return;
      settle(!expanded);
    });
  }

  setupSheet(panel, track);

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

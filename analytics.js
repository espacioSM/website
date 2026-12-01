/**
 * espacioSM · Telemetría de Retención, Scroll, Clics y Conversiones
 * Compatible con Google Analytics 4 (GA4) y Microsoft Clarity.
 *
 * INSTRUCCIONES DE ACTIVACIÓN:
 * 1. Crea una propiedad en Google Analytics 4 (analytics.google.com) y pega tu ID en `ga4Id`.
 * 2. Crea un proyecto en Microsoft Clarity (clarity.microsoft.com) y pega tu ID en `clarityId`.
 * 3. Haz commit y push a GitHub; el tracking se activará automáticamente en todas las páginas.
 */
(function () {
  'use strict';

  const ANALYTICS_CONFIG = {
    gtmId: 'GTM-PF8GBFRN',       // Google Tag Manager activo
    ga4Id: 'G-XXXXXXXXXX',       // Opcional si no cargas GA4 desde GTM
    clarityId: 'CLARITY_ID',     // Ejemplo: 'p8x9y2z1ab' (también puedes cargarlo desde GTM)
    debug: false                 // Cambia a true para ver eventos en la consola del navegador
  };

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  const isGtmConfigured =
    ANALYTICS_CONFIG.gtmId && ANALYTICS_CONFIG.gtmId.startsWith('GTM-');
  const isGa4Configured =
    ANALYTICS_CONFIG.ga4Id && !ANALYTICS_CONFIG.ga4Id.includes('XXXX');
  const isClarityConfigured =
    ANALYTICS_CONFIG.clarityId && ANALYTICS_CONFIG.clarityId !== 'CLARITY_ID';

  // --- 0. Cargar Google Tag Manager (GTM) ---
  if (isGtmConfigured) {
    window.dataLayer.push({
      'gtm.start': new Date().getTime(),
      event: 'gtm.js'
    });
    const gtmScript = document.createElement('script');
    gtmScript.async = true;
    gtmScript.src =
      'https://www.googletagmanager.com/gtm.js?id=' +
      encodeURIComponent(ANALYTICS_CONFIG.gtmId);
    document.head.appendChild(gtmScript);
  }

  // --- 1. Cargar Google Analytics 4 (directo, si no viene de GTM) ---
  if (isGa4Configured) {
    const gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src =
      'https://www.googletagmanager.com/gtag/js?id=' +
      encodeURIComponent(ANALYTICS_CONFIG.ga4Id);
    document.head.appendChild(gaScript);

    gtag('js', new Date());
    gtag('config', ANALYTICS_CONFIG.ga4Id, {
      send_page_view: true,
      page_path: window.location.pathname
    });
  }

  // --- 2. Cargar Microsoft Clarity (Mapas de calor y grabaciones de scroll) ---
  if (isClarityConfigured) {
    (function (c, l, a, r, i, t, y) {
      c[a] =
        c[a] ||
        function () {
          (c[a].q = c[a].q || []).push(arguments);
        };
      t = l.createElement(r);
      t.async = 1;
      t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', ANALYTICS_CONFIG.clarityId);
  }

  // --- 3. Helper unificado de eventos ---
  function trackEvent(eventName, params) {
    const payload = Object.assign(
      {
        page_path: window.location.pathname,
        page_title: document.title
      },
      params || {}
    );

    if (ANALYTICS_CONFIG.debug) {
      console.log('[espacioSM Analytics]', eventName, payload);
    }

    if (isGtmConfigured) {
      window.dataLayer.push(Object.assign({ event: eventName }, payload));
    }

    if (isGa4Configured && typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    }

    if (isClarityConfigured && typeof window.clarity === 'function') {
      window.clarity('event', eventName);
    }
  }

  // --- 4. Profundidad de Scroll ("Hasta dónde llegan") ---
  const scrollMilestones = [25, 50, 75, 90, 100];
  const reachedMilestones = new Set();
  let scrollTicking = false;

  function evaluateScroll() {
    scrollTicking = false;
    const doc = document.documentElement;
    const scrollTop = window.scrollY || doc.scrollTop || 0;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) return;

    const percent = Math.min(100, Math.round((scrollTop / maxScroll) * 100));

    scrollMilestones.forEach(function (milestone) {
      if (percent >= milestone && !reachedMilestones.has(milestone)) {
        reachedMilestones.add(milestone);
        trackEvent('scroll_depth', {
          percent_scrolled: milestone
        });
        if (isClarityConfigured && typeof window.clarity === 'function') {
          window.clarity('set', 'max_scroll', String(milestone) + '%');
        }
      }
    });
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(evaluateScroll);
      }
    },
    { passive: true }
  );

  // --- 5. Tiempo de Retención Activo en Página ---
  const timeMilestones = [15, 45, 90, 180];
  const firedTimes = new Set();
  let activeSeconds = 0;

  setInterval(function () {
    if (document.visibilityState !== 'visible') return;
    activeSeconds += 5;

    timeMilestones.forEach(function (sec) {
      if (activeSeconds >= sec && !firedTimes.has(sec)) {
        firedTimes.add(sec);
        trackEvent('time_on_page', {
          seconds_engaged: sec
        });
      }
    });
  }, 5000);

  // --- 6. Visibilidad de Secciones Clave (IntersectionObserver) ---
  function initSectionObserver() {
    if (!('IntersectionObserver' in window)) return;

    const seenSections = new Set();
    const selector =
      'section[id], footer[id], #consultar, #formulario-contacto, #ficha-tecnica, #historia, #galeria, #portfolio, #team, #process';
    const targets = document.querySelectorAll(selector);
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && entry.target.id && !seenSections.has(entry.target.id)) {
            seenSections.add(entry.target.id);
            trackEvent('section_view', {
              section_id: entry.target.id
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  // --- 7. Tracking de Clics en CTAs, WhatsApp, Formularios y Portafolio ---
  function initClickTracking() {
    document.addEventListener('click', function (e) {
      const link = e.target.closest('a, button');
      if (!link) return;

      const href = link.getAttribute('href') || '';
      const label = (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 80);

      if (link.classList.contains('whatsapp-btn') || href.includes('wa.me')) {
        trackEvent('whatsapp_click', { link_text: label, destination: href });
      } else if (href.includes('calendar.app.google')) {
        trackEvent('calendar_booking_click', { link_text: label });
      } else if (href.startsWith('tel:')) {
        trackEvent('direct_contact_click', { method: 'phone', destination: href });
      } else if (href.startsWith('mailto:')) {
        trackEvent('direct_contact_click', { method: 'email', destination: href });
      } else if (link.classList.contains('grid-item')) {
        const projectNameEl = link.querySelector('.project-name');
        const projectName = projectNameEl ? projectNameEl.textContent.trim() : label;
        trackEvent('portfolio_card_click', { project_name: projectName, destination: href });
      } else if (link.closest('.category-links')) {
        trackEvent('category_nav_click', { category: label, destination: href });
      } else if (link.id === 'next-project' || link.closest('footer')) {
        trackEvent('footer_nav_click', { link_text: label, destination: href });
      } else if (link.classList.contains('btn-primary')) {
        trackEvent('cta_click', { link_text: label, destination: href });
      }
    });

    const forms = document.querySelectorAll('form');
    forms.forEach(function (form) {
      form.addEventListener('submit', function () {
        trackEvent('form_submit', {
          form_id: form.id || 'unnamed_form'
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initSectionObserver();
      initClickTracking();
    });
  } else {
    initSectionObserver();
    initClickTracking();
  }
})();

// Aplicar la preferencia antes de la primera pintura, también al cambiar de idioma.
(() => {
  'use strict';
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'coselun.home.theme';
  const color = document.querySelector('meta[name="theme-color"]');
  const labels = {
    es: ['Cambiar a modo oscuro', 'Cambiar a modo claro'],
    en: ['Switch to dark mode', 'Switch to light mode'],
    pt: ['Ativar modo escuro', 'Ativar modo claro']
  };
  const names = labels[root.lang.slice(0, 2)] || labels.es;
  let saved, button;
  try { saved = localStorage.getItem(key); } catch {}

  function render() {
    const dark = saved === 'dark' || (saved !== 'light' && system.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    color.content = dark ? '#0c101a' : '#f6f2ea';
    if (button) {
      button.title = names[Number(dark)];
      button.setAttribute('aria-label', button.title);
    }
  }

  render();
  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('.nav-theme');
    if (!button) return;
    render();
    button.hidden = false;
    button.addEventListener('click', () => {
      saved = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, saved); } catch {}
      if (document.startViewTransition && !reduced.matches) {
        document.startViewTransition(render).ready.catch(() => {});
      } else render();
    });
  }, {once: true});
  if (system.addEventListener) system.addEventListener('change', render);
  else system.addListener(render);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      saved = event.newValue;
      render();
    }
  });
})();

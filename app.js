'use strict';
(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Encabezado: transparente sobre la portada oscura, sólido al desplazar.
  const header = document.querySelector('.header');
  const hero = document.querySelector('.hero');
  const setHeader = () => { const solid = window.scrollY > (hero ? hero.offsetHeight - 90 : 40); header.classList.toggle('is-solid', solid); header.classList.toggle('is-scrolled', !solid && window.scrollY > 8); };
  setHeader();
  window.addEventListener('scroll', setHeader, { passive: true });

  // Menú en pantallas chicas.
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('menu-principal');
  const setMenu = open => {
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  if (toggle && nav) {
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && header.classList.contains('menu-open')) { setMenu(false); toggle.focus(); } });
    window.matchMedia('(min-width:1021px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  }

  // Aparición suave de las secciones.
  const items = document.querySelectorAll('.reveal');
  if (motion.matches || !('IntersectionObserver' in window)) items.forEach(el => el.classList.add('is-in'));
  else {
    document.documentElement.classList.add('motion-ready');
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    items.forEach(el => io.observe(el));
  }

  // Demostración: negocio ficticio, respuestas fijas que se muestran en el navegador.
  const examples = {
    horarios: [
      ['in', '¡Hola! ¿Hasta qué hora están abiertos hoy?'],
      ['out', '¡Hola! Hoy atendemos de 9 a 18 h. Los sábados, de 9 a 13 h. ¿Te ayudo con algo más?']
    ],
    precios: [
      ['in', '¿Cuánto sale el cuaderno A5?'],
      ['out', 'El cuaderno A5 de tapa dura cuesta $8.000. Hacemos envíos a todo el país. ¿Querés que te cuente las opciones de envío?']
    ],
    persona: [
      ['in', 'Necesito hacer un pedido especial para una empresa.'],
      ['out', 'No tengo esa información en este momento. ¿Querés que te derive con una persona del equipo?'],
      ['offer']
    ]
  };
  const box = document.getElementById('demo-msgs');
  const tabs = [...document.querySelectorAll('.demo-tab')];
  const panel = document.getElementById('demo-phone');
  let run = 0;
  const wait = ms => motion.matches ? Promise.resolve() : new Promise(resolve => setTimeout(resolve, ms));
  const bubble = (kind, text) => {
    const p = document.createElement('p');
    p.className = 'bubble ' + kind;
    if (kind === 'out') { const who = document.createElement('span'); who.className = 'who'; who.textContent = '✦ Asistente'; p.append(who); }
    p.append(document.createTextNode(text));
    box.append(p);
  };
  const typing = () => { const t = document.createElement('span'); t.className = 'typing'; t.setAttribute('aria-label', 'El asistente está escribiendo'); t.innerHTML = '<i></i><i></i><i></i>'; box.append(t); return t; };
  async function play(name) {
    const id = ++run;
    box.textContent = '';
    for (const [kind, text] of examples[name]) {
      if (id !== run) return;
      if (kind === 'in') { await wait(250); bubble('in', text); continue; }
      if (kind === 'out') { const t = typing(); await wait(900); t.remove(); if (id !== run) return; bubble('out', text); continue; }
      if (kind === 'offer') {
        await wait(250);
        const wrap = document.createElement('div'); wrap.className = 'offer';
        const yes = document.createElement('button'); yes.type = 'button'; yes.className = 'yes'; yes.textContent = 'Sí, hablar con una persona';
        const no = document.createElement('button'); no.type = 'button'; no.textContent = 'No, sigo preguntando';
        wrap.append(yes, no); box.append(wrap);
        yes.addEventListener('click', () => { wrap.remove(); bubble('in', 'Sí, hablar con una persona'); const s = document.createElement('p'); s.className = 'bubble system'; s.textContent = 'Listo, le avisé al equipo. Una persona sigue la conversación por este chat.'; box.append(s); });
        no.addEventListener('click', async () => { wrap.remove(); bubble('in', 'No, sigo preguntando'); const t = typing(); await wait(700); t.remove(); bubble('out', '¡Perfecto! Contame qué más necesitás saber.'); });
      }
    }
  }
  function select(tab, focus) {
    tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    play(tab.dataset.example);
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });
  if (box) {
    if ('IntersectionObserver' in window) {
      const once = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { once.disconnect(); play('horarios'); } }, { threshold: .3 });
      once.observe(panel);
    } else play('horarios');
  }
})();

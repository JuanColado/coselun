'use strict';

(() => {
  const root = document.documentElement;
  // La misma lógica sirve a las tres páginas: español en /, inglés en /en/ y portugués en /pt/.
  const language = root.lang.slice(0, 2);
  const t = (es, en, pt = es) => language === 'en' ? en : language === 'pt' ? pt : es;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function whenVisible(element, callback, threshold = 0.25) {
    if (!('IntersectionObserver' in window)) {
      callback();
      return;
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        callback();
      }
    }, { threshold });
    observer.observe(element);
  }

  const nav = document.querySelector('.nav');
  const menuToggle = nav.querySelector('.menu-toggle');
  const menu = document.getElementById('menu-principal');
  const compact = window.matchMedia('(max-width: 1080px)');

  function setMenu(open) {
    nav.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? t('Cerrar menú', 'Close menu', 'Fechar menu') : t('Abrir menú', 'Open menu', 'Abrir menu'));
  }

  root.classList.add('menu-ready');
  menuToggle.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !nav.classList.contains('menu-open')) return;

    setMenu(false);
    if (menu.contains(link)) {
      const section = document.getElementById(link.hash.slice(1));
      if (section) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
      }
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('menu-open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  compact.addEventListener('change', event => {
    if (!event.matches) setMenu(false);
  });

  let scrollFrame = 0;

  // El instalador del chat carga después de la portada. Conservamos el mismo
  // botón, nombre accesible y foco, también cuando se abre o se cierra el chat.
  function connectLauncher() {
    const launcher = document.getElementById('jc-web-chat-root')?.shadowRoot?.querySelector('.launch');
    if (!launcher) return;
    launcher.part.add('coselun-launch');
    nav.classList.add('has-launcher');
    updateScroll();
  }
  if (document.readyState === 'complete') connectLauncher();
  else document.addEventListener('DOMContentLoaded', connectLauncher, {once: true});

  function updateScroll() {
    scrollFrame = 0;
    const travel = root.scrollHeight - root.clientHeight;
    const progress = travel > 0 ? Math.min(1, Math.max(0, window.scrollY / travel)) : 0;
    nav.style.setProperty('--reading', String(progress));
    if (!motion.matches) root.style.setProperty('--ambient-y', Math.round(progress * 100) + '%');
    nav.classList.toggle('is-scrolled', window.scrollY > 10);
  }

  function queueScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  }

  updateScroll();
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);
  if ('ResizeObserver' in window) new ResizeObserver(queueScroll).observe(document.body);

  // El contenido permanece visible si el navegador no ofrece observación.
  const path = document.querySelector('.path');
  whenVisible(path, () => path.classList.add('is-in'));
  const signature = document.querySelector('.footer .brand');
  if (signature) whenVisible(signature, () => signature.classList.add('signed'));

  if ('IntersectionObserver' in window) {
    const revealGroups = [
      '.section .head', '.stack', '.day-card', '.demo-tabs', '.phone',
      '.path .stop', '.ledger', '.areas', '.conn-grid li', '.facts li', '.proof', '.control-list > li',
      '.faq-list > details', '.cta-inner'
    ];
    const revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0.1 });

    for (const selector of revealGroups) {
      document.querySelectorAll(selector).forEach((element, index) => {
        element.classList.add('reveal');
        element.style.setProperty('--reveal-delay', (index % 3) * 55 + 'ms');
        revealObserver.observe(element);
      });
    }
    const steps = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle('in-focus', entry.isIntersecting);
    }, {rootMargin: '-35% 0px -45% 0px'});
    path.querySelectorAll('.stop').forEach(step => steps.observe(step));
  }

  const orbit = document.querySelector('.orbit-stage');
  const orbitControl = document.querySelector('.orbit-control');
  const arrival = orbit.querySelector('.orbit-arrival');
  const orbitChannels = [
    { icon: 'gmail.svg', name: 'Gmail', subject: t('Re: Disponibilidad', 'Re: Availability', 'Re: Disponibilidade'), tag: 'mail' },
    { icon: 'web-chat.svg', name: t('Chat web', 'Web chat', 'Chat do site'), subject: t('¿Cómo hago una reserva?', 'How do I book?', 'Como faço uma reserva?'), tag: 'ai' },
    { icon: 'outlook.svg', name: 'Outlook', subject: t('Re: Confirmación de turno', 'Re: Appointment confirmation', 'Re: Confirmação de horário'), tag: 'ol' },
    { icon: 'facebook.png', name: 'Messenger', subject: t('¿Me pasás los horarios?', 'What are your hours?', 'Quais são os horários?'), tag: 'fb' }
  ];
  let orbitVisible = true;
  let orbitPaused = false;
  let orbitTimer;
  let flightAnimation;
  let lastChannel;

  function flyToInbox() {
    const icons = [...orbit.querySelectorAll('.orbit-front img')];
    const source = icons.find(icon =>
      getComputedStyle(icon.parentElement).opacity === '1' &&
      icon.getAttribute('src') !== lastChannel &&
      orbitChannels.some(channel => icon.getAttribute('src').endsWith('assets/' + channel.icon))
    );

    if (source) {
      const channel = orbitChannels.find(item => source.getAttribute('src').endsWith('assets/' + item.icon));
      const flight = document.createElement('span');
      flight.className = 'orbit-flight';
      flight.setAttribute('aria-hidden', 'true');
      flight.append(source.cloneNode());
      orbit.append(flight);

      const stageBox = orbit.getBoundingClientRect();
      const sourceBox = source.parentElement.getBoundingClientRect();
      const targetBox = orbit.querySelector('.thread.on .av').getBoundingClientRect();
      const toTransform = (box, scale) => {
        const x = box.left + (box.width - flight.offsetWidth) / 2 - stageBox.left;
        const y = box.top + (box.height - flight.offsetHeight) / 2 - stageBox.top;
        return 'translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')';
      };
      flightAnimation = flight.animate([
        { transform: toTransform(sourceBox, 1), opacity: 1 },
        { transform: toTransform(targetBox, 0.46), opacity: 0 }
      ], { duration: 680, easing: 'cubic-bezier(.35,.05,.25,1)' });
      flightAnimation.oncancel = () => flight.remove();
      flightAnimation.onfinish = () => {
        flight.remove();
        flightAnimation = null;
        arrival.querySelector('img').src = source.src;
        arrival.querySelector('small').textContent = channel.subject;
        const tag = arrival.querySelector('.tag');
        tag.textContent = channel.name;
        tag.className = 'tag ' + channel.tag;
        arrival.hidden = false;
        orbit.classList.add('has-arrival');
        lastChannel = source.getAttribute('src');
      };
    }

    orbitTimer = setTimeout(flyToInbox, source ? 6800 : 1400);
  }

  function updateOrbit() {
    const running = orbitVisible && !orbitPaused && !motion.matches && !document.hidden;
    orbit.classList.toggle('orbit-live', !motion.matches);
    orbit.classList.toggle('orbit-running', running);
    orbitControl.hidden = motion.matches;
    orbitControl.textContent = orbitPaused ? t('Reanudar órbita', 'Resume orbit', 'Retomar órbita') : t('Pausar órbita', 'Pause orbit', 'Pausar órbita');
    clearTimeout(orbitTimer);
    if (running) {
      orbitTimer = setTimeout(flyToInbox, 2300);
    } else {
      flightAnimation?.cancel();
      flightAnimation = null;
    }
  }

  orbitControl.addEventListener('click', () => {
    orbitPaused = !orbitPaused;
    updateOrbit();
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      orbitVisible = entry.isIntersecting;
      updateOrbit();
    });
    observer.observe(orbit);
  }
  document.addEventListener('visibilitychange', updateOrbit);
  motion.addEventListener('change', updateOrbit);
  updateOrbit();

  const order = document.getElementById('orden');
  const stack = document.getElementById('stack');
  const modeSwitch = order.querySelector('.switch');
  const modeButtons = modeSwitch.querySelectorAll('[data-mode]');
  const stackLabel = stack.querySelector('[data-stack-label]');
  let orderTimer = 0;
  let choseMode = false;

  function setMode(mode) {
    const ordered = mode === 'orden';
    stack.classList.toggle('is-orden', ordered);
    stack.classList.toggle('is-caos', !ordered);
    modeSwitch.classList.toggle('is-orden', ordered);
    for (const button of modeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    stackLabel.textContent = ordered
      ? t('Los mismos mensajes, ordenados en la bandeja de COSELUN.', 'The same messages, organized in the COSELUN inbox.', 'As mesmas mensagens, organizadas na caixa de entrada do COSELUN.')
      : t('Mensajes de varios canales, mezclados.', 'Messages from several channels, all mixed up.', 'Mensagens de vários canais, misturadas.');
  }

  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      choseMode = true;
      clearTimeout(orderTimer);
      setMode(button.dataset.mode);
    });
  }

  function orderWithoutMotion() {
    if (!motion.matches) return;
    clearTimeout(orderTimer);
    setMode('orden');
  }

  orderWithoutMotion();
  motion.addEventListener('change', orderWithoutMotion);
  whenVisible(order, () => {
    if (!choseMode && !motion.matches) {
      orderTimer = setTimeout(() => setMode('orden'), 1000);
    }
  });

  // Pestañas y radios con foco itinerante y selección directa por teclado.
  function bindChoices(choices, stateAttribute, onSelect) {
    function select(choice) {
      for (const item of choices) {
        item.setAttribute(stateAttribute, String(item === choice));
        item.tabIndex = item === choice ? 0 : -1;
      }
      onSelect(choice);
    }

    choices.forEach((choice, index) => {
      choice.addEventListener('click', () => select(choice));
      choice.addEventListener('keydown', event => {
        let next;
        switch (event.key) {
          case 'ArrowRight':
          case 'ArrowDown':
            next = (index + 1) % choices.length;
            break;
          case 'ArrowLeft':
          case 'ArrowUp':
            next = (index - 1 + choices.length) % choices.length;
            break;
          case 'Home':
            next = 0;
            break;
          case 'End':
            next = choices.length - 1;
            break;
          default:
            return;
        }

        event.preventDefault();
        select(choices[next]);
        choices[next].focus();
      });
    });
  }

  const examples = {
    horarios: {
      question: t('¡Hola! ¿Hasta qué hora están abiertos hoy?', 'Hi! How late are you open today?', 'Oi! Até que horas vocês ficam abertos hoje?'),
      answer: t('¡Hola! Hoy atendemos de 9 a 18. Los sábados, de 9 a 13. ¿Te ayudo con algo más?', 'Hi! Today we are open from 9 to 6. On Saturdays, from 9 to 1. Can I help you with anything else?', 'Oi! Hoje atendemos das 9h às 18h. Aos sábados, das 9h às 13h. Posso ajudar com mais alguma coisa?')
    },
    precios: {
      question: t('¿Cuánto sale el cuaderno A5?', 'How much is the A5 notebook?', 'Quanto custa o caderno A5?'),
      answer: t('El cuaderno A5 de tapa dura cuesta $8.000. Hacemos envíos a todo el país.', 'The hardcover A5 notebook is $8. We ship nationwide.', 'O caderno A5 de capa dura custa R$ 45. Enviamos para todo o país.')
    },
    persona: {
      question: t('¿Puedo hacer un pedido especial para mi empresa?', 'Can I place a custom order for my company?', 'Posso fazer um pedido especial para a minha empresa?'),
      answer: t('No tengo información sobre pedidos especiales. ¿Querés hablar con una persona del equipo?', "I don't have information about custom orders. Would you like to talk to someone on our team?", 'Não tenho informações sobre pedidos especiais. Quer falar com uma pessoa da equipe?')
    }
  };
  // Áreas de funciones: una por vez. Sin JavaScript quedan todas a la vista.
  const areas = document.getElementById('areas');
  const areaTabs = [...areas.querySelectorAll('.area-tab')];
  let areasSeen = false;

  // Cuenta desde cero hasta el número escrito en la página, con su mismo formato.
  function countUp(element, delay = 0) {
    const final = element.dataset.final || (element.dataset.final = element.textContent);
    const digits = final.match(/\d[\d.,]*/);
    if (!digits || motion.matches) return;
    const goal = Number(digits[0].replace(/\D/g, ''));
    const mark = digits[0].match(/[.,]/)?.[0] || '';
    const run = element.countRun = (element.countRun || 0) + 1;
    const start = performance.now() + delay;
    element.textContent = final.replace(digits[0], '0');
    const step = now => {
      if (element.countRun !== run) return;
      const progress = Math.min(1, Math.max(0, (now - start) / 1100));
      const value = Math.round(goal * (1 - (1 - progress) ** 3));
      element.textContent = progress === 1 ? final : final.replace(digits[0], String(value).replace(/\B(?=(\d{3})+$)/g, mark));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function playArea(panel) {
    if (motion.matches) return;
    panel.classList.remove('play', 'is-waiting');
    void panel.offsetWidth;
    panel.classList.add('play');
    panel.querySelectorAll('[data-count]').forEach((element, index) => countUp(element, 200 + index * 180));
  }

  function showArea(tab) {
    for (const item of areaTabs) {
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      panel.classList.toggle('is-on', item === tab);
      if (item !== tab) panel.classList.remove('play');
      else if (areasSeen) playArea(panel);
    }
  }
  for (const tab of areaTabs) {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
  }
  bindChoices(areaTabs, 'aria-selected', tab => {
    areas.classList.add('is-moving');
    showArea(tab);
  });
  showArea(areaTabs[0]);
  areas.classList.add('is-ready');
  if (!motion.matches) areas.querySelector('.area.is-on').classList.add('is-waiting');
  for (const mini of areas.querySelectorAll('.area-mini')) {
    whenVisible(mini, () => {
      const panel = mini.closest('.area');
      if (areasSeen || !panel.classList.contains('is-on')) return;
      areasSeen = true;
      playArea(panel);
    }, 0.45);
  }
  for (const element of document.querySelectorAll('.facts [data-count]')) whenVisible(element, () => countUp(element), 1);
  areas.querySelector('.area-tabs').hidden = false;

  const demoTabs = [...document.querySelectorAll('.demo-tab')];
  const phone = document.getElementById('demo-phone');
  const messages = document.getElementById('demo-msgs');
  // Ejemplos locales. Cambiar de rubro no inicia una conversación ni llama a la IA.
  const sectors = [
    {label: t('Librería', 'Bookstore', 'Livraria'), examples},
    {label: t('Indumentaria', 'Clothing', 'Moda'), examples: {
      horarios: {question: t('¿Abren el sábado?', 'Open on Saturday?', 'Abrem no sábado?'),
        answer: t('Sí, de 10 a 18. Podés probarte las prendas en el local.', 'Yes, from 10 to 6. You can try clothes on in the store.', 'Sim, das 10h às 18h. Pode experimentar as roupas na loja.')},
      precios: {question: t('¿Precio del jean? ¿Hay talle 42?', 'How much are the jeans? Size 42?', 'Quanto custa o jeans? Tem 42?'),
        answer: t('El jean cuesta $48.000. ¿Querés que consulte el talle 42 con el equipo?', 'The jeans cost $48. Should I ask the team about size 42?', 'O jeans custa R$ 180. Quer que eu consulte o tamanho 42 com a equipe?'), handoff:true},
      persona: {question: t('¿Me lo pueden acortar?', 'Can you shorten it?', 'Vocês fazem a barra?'),
        answer: t('No tengo confirmado el servicio de arreglos. ¿Querés que consulte?', 'I can check with the team about alterations. Would you like that?', 'Posso consultar a equipe sobre ajustes. Quer que eu pergunte?'), handoff:true}
    }},
    {label: t('Peluquería', 'Hair salon', 'Salão de beleza'), examples: {
      horarios: {question: t('¿A qué hora abren?', 'When do you open?', 'Que horas abrem?'),
        answer: t('Abrimos de martes a sábado a las 9. Atendemos con turno.', 'We open at 9 from Tuesday to Saturday, by appointment.', 'Abrimos às 9h de terça a sábado, com agendamento.')},
      precios: {question: t('¿Cuánto cuesta el corte?', 'How much is a haircut?', 'Quanto custa o corte?'),
        answer: t('El corte con lavado cuesta $18.000.', 'A haircut with shampoo costs $18.', 'O corte com lavagem custa R$ 90.')},
      persona: {question: t('¿Tienen lugar hoy a las 17?', 'Can I book today at 5?', 'Tem horário hoje às 17h?'),
        answer: t('Necesito confirmar el horario con el salón. ¿Te paso con el equipo?', 'I need to check availability with the salon. Shall I connect you?', 'Preciso confirmar com o salão. Quer falar com a equipe?'), handoff:true}
    }}
  ];
  const sectorLabel = document.createElement('label');
  sectorLabel.className = 'demo-sector';
  sectorLabel.textContent = t('Negocio de ejemplo', 'Example business', 'Negócio de exemplo');
  const sector = document.createElement('select');
  sectors.forEach(({label}, index) => sector.add(new Option(label, String(index))));
  sectorLabel.append(sector);
  document.querySelector('.demo-tabs').before(sectorLabel);
  const shopName = phone.querySelector('.phone-head strong');
  function selectShop() {
    shopName.textContent = sectors[sector.selectedIndex].label;
    phone.querySelector('.av').textContent = shopName.textContent[0];
  }
  selectShop();
  sector.addEventListener('change', () => {
    selectShop();
    playDemo(demoTabs.find(tab => tab.getAttribute('aria-selected') === 'true').dataset.example);
  });
  let demoStarted = false;
  let demoTimer = 0;
  let pendingStep = null;

  document.querySelector('.demo-tabs').setAttribute('aria-orientation', 'vertical');
  phone.tabIndex = 0;

  function addMessage(element) {
    messages.append(element);
    messages.scrollTop = messages.scrollHeight;
  }

  function bubble(kind, text) {
    const message = document.createElement('p');
    message.className = kind === 'out' ? 'b out ai' : 'b ' + kind;
    if (kind === 'out') {
      const author = document.createElement('span');
      author.className = 'who';
      author.textContent = t('Asistente IA', 'AI assistant', 'Assistente IA');
      message.append(author);
    }
    message.append(text);
    addMessage(message);
  }

  function finishDemoStep() {
    clearTimeout(demoTimer);
    const step = pendingStep;
    pendingStep = null;
    if (step) step();
  }

  function reply(text, afterReply) {
    if (motion.matches) {
      bubble('out', text);
      if (afterReply) afterReply();
      return;
    }

    const typing = document.createElement('p');
    typing.className = 'typing';
    typing.textContent = t('Escribiendo…', 'Typing…', 'Digitando…');
    for (let index = 0; index < 3; index += 1) {
      const dot = document.createElement('i');
      dot.setAttribute('aria-hidden', 'true');
      typing.append(dot);
    }
    addMessage(typing);
    pendingStep = () => {
      typing.remove();
      bubble('out', text);
      if (afterReply) afterReply();
    };
    demoTimer = setTimeout(finishDemoStep, 870);
  }

  function offerHandoff() {
    const offer = document.createElement('div');
    offer.className = 'offer';
    const yes = document.createElement('button');
    const no = document.createElement('button');
    yes.type = no.type = 'button';
    yes.className = 'yes';
    no.className = 'no';
    yes.textContent = t('Sí, hablar con una persona', 'Yes, talk to a person', 'Sim, falar com uma pessoa');
    no.textContent = t('No, gracias', 'No, thanks', 'Não, obrigado');

    function choose(button) {
      if (offer.contains(document.activeElement)) phone.focus({ preventScroll: true });
      offer.remove();
      bubble('in', button.textContent);
    }

    yes.addEventListener('click', () => {
      choose(yes);
      bubble('system', t('Listo, le avisé al equipo. Una persona sigue la conversación por este chat.', 'Done, I let the team know. A person will continue this chat.', 'Pronto, avisei a equipe. Uma pessoa continua a conversa por este chat.'));
    });
    no.addEventListener('click', () => {
      choose(no);
      reply(t('Perfecto. Si necesitás algo más, escribime por acá.', 'Great. If you need anything else, just write to me here.', 'Perfeito. Se precisar de mais alguma coisa, escreva por aqui.'));
    });
    offer.append(yes, no);
    addMessage(offer);
  }

  function playDemo(name) {
    demoStarted = true;
    clearTimeout(demoTimer);
    pendingStep = null;
    messages.replaceChildren();
    const { question, answer, handoff } = sectors[sector.selectedIndex].examples[name];
    bubble('in', question);
    reply(answer, name === 'persona' || handoff ? offerHandoff : undefined);
  }

  bindChoices(demoTabs, 'aria-selected', tab => {
    phone.setAttribute('aria-labelledby', tab.id);
    playDemo(tab.dataset.example);
  });
  motion.addEventListener('change', event => {
    if (event.matches) finishDemoStep();
  });
  whenVisible(phone, () => {
    if (!demoStarted) playDemo('horarios');
  });

  // Los importes internos se calculan en centavos.
  const number = new Intl.NumberFormat(t('es-AR', 'en-US', 'pt-BR'), { useGrouping: 'always' });
  const decimal = new Intl.NumberFormat(t('es-AR', 'en-US', 'pt-BR'), {
    useGrouping: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const money = cents => (cents % 100 === 0 ? number : decimal).format(cents / 100);
  const periods = [...document.querySelectorAll('.period')];
  const planChoices = [...document.querySelectorAll('.cplan')];
  const planCards = planChoices.map(button => button.closest('.pcard'));
  const comparisonRows = [...document.querySelectorAll('#plan-comparison tbody tr')];
  const range = document.getElementById('calc-range');
  const quickChoices = [...document.querySelectorAll('.calc-quick [data-n]')];
  const calcResult = document.querySelector('.calc-result');
  const countInput = document.getElementById('calc-num');
  const countDetail = document.getElementById('calc-n');
  const planName = document.getElementById('calc-plan-name');
  const aiAmount = document.getElementById('calc-ai');
  const totalAmount = document.getElementById('calc-total');
  const planAmount = document.getElementById('calc-plan');
  const advice = document.getElementById('calc-advice');
  // Precio de cada conversación del cupo mensual, en centavos de dólar: hasta esa cantidad, ese precio.
  const TIERS = [[1000, 10], [5000, 8], [Infinity, 6]];
  const tierButtons = [...document.querySelectorAll('.calc-tiers [data-tier]')];
  const eachAmount = document.getElementById('calc-each');
  const savedNote = document.getElementById('calc-saved');
  const unitPrice = new Intl.NumberFormat(t('es-AR', 'en-US', 'pt-BR'), { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const monthsByPeriod = [1, 3, 6, 12];

  // Pesos al dólar del día: el mismo valor que usa el panel para cobrar. Si no se puede leer, quedan solo los dólares.
  let pesosPerDollar = 0;
  const wholePesos = new Intl.NumberFormat(t('es-AR', 'en-US', 'pt-BR'), { maximumFractionDigits: 0 });

  function showPesos(target, cents, suffix = '') {
    target.hidden = !pesosPerDollar;
    if (pesosPerDollar) target.textContent = t('$ ', 'ARS ', 'ARS ') + wholePesos.format(cents * pesosPerDollar / 100) + t(' en pesos', '', '') + suffix;
  }

  // Precio sin descuento, tachado al lado del que se paga.
  function showWas(id, full, current) {
    const target = document.getElementById(id);
    target.hidden = full <= current;
    target.textContent = target.hidden ? '' : 'USD ' + money(full);
  }

  function loadDollar() {
    fetch('https://app.coselun.com.ar/api/dollar').then(response => response.ok ? response.json() : {}).then(rate => {
      if (!(rate.usd_ars > 0)) return;
      pesosPerDollar = rate.usd_ars;
      document.querySelectorAll('[data-pesos-cents]').forEach(item => showPesos(item, Number(item.dataset.pesosCents)));
      updatePlans();
      updateCalculator(false);
    }).catch(() => {});
  }

  let activePeriod = periods.find(button => button.getAttribute('aria-checked') === 'true');
  let activePlan = planChoices.find(button => button.getAttribute('aria-checked') === 'true');
  let displayedUsage = 0;
  let targetUsage = 0;
  let countFrame = 0;
  let settleTimer = 0;
  let count = range.valueAsNumber;
  const periodThumb = document.querySelector('.period-thumb');
  const shownPrices = new Map();

  function planLabel(plan) {
    return plan.closest('.pcard').querySelector('h4').textContent;
  }

  function setCount(value, source) {
    const clean = Math.max(0, Math.min(100000, Math.round((Number(value) || 0) / 50) * 50));
    count = clean;
    if (source !== 'range') range.value = String(Math.min(clean, Number(range.max)));
    if (source !== 'input') countInput.value = String(clean);
    updateCalculator();
  }

  function fillRange(bar, value) {
    bar.style.setProperty('--range-fill', Math.min(value, Number(bar.max)) / Number(bar.max) * 100 + '%');
  }

  function discountedCents(price) {
    return Math.round(Number(price) * (100 - Number(activePeriod.dataset.off)) / 100);
  }

  function usageCents(amount) {
    let total = 0, start = 0;
    for (const [upTo, cents] of TIERS) {
      total += Math.max(0, Math.min(amount, upTo) - start) * cents;
      start = upTo;
    }
    return total;
  }

  function volumeAdvice(tier) {
    if (count === 0) return t('Sin conversaciones con IA pagás solo el plan.', 'Without AI conversations you only pay for the plan.', 'Sem conversas com IA você paga só o plano.');
    if (tier > 0) {
      return TIERS.slice(0, tier + 1).map(([limit, cents], i) => {
        const units = Math.min(count, limit) - (i ? TIERS[i - 1][0] : 0);
        return number.format(units) + '\u00a0×\u00a0USD\u00a0' + unitPrice.format(cents / 100);
      }).join(' + ');
    }
    const first = number.format(TIERS[tier][0] + 1);
    const next = 'USD ' + unitPrice.format(TIERS[tier + 1][1] / 100);
    return t('El próximo tramo empieza en la conversación ' + first + '. Cada una de ese tramo cuesta ' + next + '.',
      'The next tier starts at conversation ' + first + '. Each conversation in that tier costs ' + next + '.',
      'A próxima faixa começa na conversa ' + first + '. Cada conversa dessa faixa custa ' + next + '.');
  }

  function finishUsage() {
    cancelAnimationFrame(countFrame);
    countFrame = 0;
    displayedUsage = targetUsage;
    aiAmount.textContent = money(displayedUsage);
    calcResult.removeAttribute('aria-busy');
  }

  // La pastilla oscura se desliza hasta la forma de pago elegida, también cuando los botones ocupan dos filas.
  function movePeriodThumb() {
    const box = activePeriod;
    periodThumb.style.width = box.offsetWidth + 'px';
    periodThumb.style.height = box.offsetHeight + 'px';
    periodThumb.style.transform = 'translate(' + box.offsetLeft + 'px, ' + box.offsetTop + 'px)';
    periodThumb.parentElement.classList.add('has-thumb');
  }

  function rollPrice(target, cents) {
    const from = shownPrices.get(target);
    shownPrices.set(target, cents);
    const run = (target.dataset.run = String(Number(target.dataset.run || 0) + 1));
    if (from === undefined || from === cents || motion.matches) {
      target.textContent = money(cents);
      return;
    }
    const startedAt = performance.now();
    const step = now => {
      if (target.dataset.run !== run) return;
      const progress = Math.min(1, (now - startedAt) / 420);
      const eased = 1 - (1 - progress) ** 3;
      target.textContent = progress === 1 ? money(cents) : number.format(Math.round((from + (cents - from) * eased) / 100));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { if (target.dataset.run === run) target.textContent = money(cents); }, 600);
  }

  function replay(element, name) {
    element.classList.remove(name);
    void element.offsetWidth;
    element.classList.add(name);
  }

  function updatePlans(changedPeriod = false) {
    const months = monthsByPeriod[periods.indexOf(activePeriod)];
    planChoices.forEach((button, index) => {
      const card = planCards[index];
      const monthly = discountedCents(button.dataset.price);
      const saved = (Number(button.dataset.price) - monthly) * months;
      const save = card.querySelector('[data-save]');
      rollPrice(card.querySelector('[data-amount]'), monthly);
      showPesos(card.querySelector('[data-pesos]'), monthly, t(' por mes', ' a month', ' por mês'));
      save.hidden = saved === 0;
      if (saved) {
        save.replaceChildren();
        const before = document.createElement('s');
        const amount = document.createElement('b');
        before.textContent = 'USD ' + money(Number(button.dataset.price));
        before.setAttribute('aria-label', t('Precio mensual sin descuento: USD ', 'Monthly price without the discount: USD ', 'Preço mensal sem desconto: USD ') + money(Number(button.dataset.price)));
        amount.textContent = t('Ahorrás USD ', 'You save USD ', 'Você economiza USD ') + money(saved) + (months === 12 ? t(' al año', ' a year', ' por ano') : t(' cada ', ' every ', ' a cada ') + months + t(' meses', ' months', ' meses'));
        save.append(amount, before);
      }
      if (changedPeriod) {
        card.style.setProperty('--turn', index * 60 + 'ms');
        replay(card, 'is-turning');
      }
      card.querySelector('[data-billed]').textContent = months === 1
        ? t('Facturado por mes', 'Billed monthly', 'Cobrado por mês')
        : 'USD ' + money(monthly * months) + t(' cada ', ' every ', ' a cada ') + months + t(' meses', ' months', ' meses');
      card.classList.toggle('is-selected', button === activePlan);
      const selected = button === activePlan;
      const column = index + 1;
      for (const row of comparisonRows) {
        const cell = row.cells[column];
        const differs = comparisonCell => comparisonCell.textContent.trim() !== cell.textContent.trim();
        const different = [...row.cells].slice(1).some(differs);
        cell.classList.toggle('compare-choice', selected);
        cell.classList.toggle('compare-difference', selected && different);
      }
      document.querySelector('#plan-comparison thead tr').cells[column].classList.toggle('compare-choice', selected);
    });
  }

  function updateCalculator(animate = true) {
    const subscription = discountedCents(activePlan.dataset.price);
    // Las conversaciones por mes se suman al plan, al mismo precio en cualquiera.
    const usage = usageCents(count);
    const tier = TIERS.findIndex(([upTo]) => count <= upTo);
    const saved = count * TIERS[0][1] - usage;
    targetUsage = usage;
    const start = displayedUsage;
    cancelAnimationFrame(countFrame);

    calcResult.setAttribute('aria-busy', 'true');
    countDetail.textContent = number.format(count);
    planAmount.textContent = money(subscription);
    advice.textContent = volumeAdvice(tier);
    eachAmount.parentElement.hidden = count === 0;
    eachAmount.textContent = unitPrice.format(count ? usage / count / 100 : TIERS[0][1] / 100);
    const wasSaving = !savedNote.hidden;
    savedNote.hidden = saved === 0;
    savedNote.textContent = saved ? t('Ahorrás USD ', 'You save USD ', 'Você economiza USD ') + money(saved) + t(' por comprar en cantidad', ' by buying in volume', ' por comprar em quantidade') : '';
    if (saved && !wasSaving && animate) replay(savedNote, 'is-new');
    tierButtons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === tier));
      button.classList.toggle('is-reached', index < tier);
    });
    planName.textContent = planLabel(activePlan);
    totalAmount.textContent = money(subscription + usage);
    const fullPlan = Number(activePlan.dataset.price), fullUsage = count * TIERS[0][1];
    showWas('calc-plan-was', fullPlan, subscription);
    showWas('calc-ai-was', fullUsage, usage);
    showWas('calc-total-was', fullPlan + fullUsage, subscription + usage);
    showPesos(document.getElementById('calc-plan-pesos'), subscription);
    showPesos(document.getElementById('calc-ai-pesos'), usage);
    showPesos(document.getElementById('calc-total-pesos'), subscription + usage, t(' por mes', ' a month', ' por mês'));
    fillRange(range, count);

    for (const button of quickChoices) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.n) === count));
    }
    if (!animate || motion.matches || start === targetUsage) {
      finishUsage();
      return;
    }

    const startedAt = performance.now();
    function animateUsage(now) {
      const progress = Math.min(1, (now - startedAt) / 270);
      if (progress >= 1) {
        finishUsage();
        return;
      }
      const eased = 1 - (1 - progress) ** 3;
      displayedUsage = Math.round(start + (targetUsage - start) * eased);
      aiAmount.textContent = money(displayedUsage);
      countFrame = requestAnimationFrame(animateUsage);
    }
    countFrame = requestAnimationFrame(animateUsage);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { if (countFrame) finishUsage(); }, 400);
  }

  function fillFeatures() {
    planCards.forEach((card, index) => {
      const column = index + 1;
      // Cada plan muestra solo lo que agrega sobre el anterior; la tabla de abajo compara todo.
      const items = comparisonRows.filter(row => {
        const cell = row.cells[column];
        return !cell.hasAttribute('data-unavailable') && (index === 0 || cell.textContent !== row.cells[column - 1].textContent);
      }).map(row => {
        const [label, status] = row.cells[0].children;
        const item = document.createElement('li');
        item.append(row.cells[column].dataset.feat || label.textContent);
        if (status) item.append(' ', status.cloneNode(true));
        return item;
      });
      card.querySelector('[data-feats]').replaceChildren(...items);
    });
  }

  bindChoices(periods, 'aria-checked', period => {
    activePeriod = period;
    movePeriodThumb();
    updatePlans(true);
    updateCalculator();
  });
  bindChoices(planChoices, 'aria-checked', plan => {
    activePlan = plan;
    updatePlans();
    updateCalculator();
  });
  range.addEventListener('input', () => setCount(range.valueAsNumber, 'range'));
  countInput.addEventListener('input', () => {
    if (countInput.value !== '') setCount(countInput.value, 'input');
  });
  countInput.addEventListener('change', () => setCount(countInput.value, 'change'));
  for (const button of quickChoices) {
    button.addEventListener('click', () => setCount(button.dataset.n, 'quick'));
  }
  for (const button of tierButtons) {
    button.addEventListener('click', () => setCount(button.dataset.n, 'tier'));
  }
  motion.addEventListener('change', event => {
    if (event.matches && countFrame) finishUsage();
  });

  fillFeatures();
  updatePlans();
  updateCalculator(false);
  loadDollar();
  movePeriodThumb();
  new ResizeObserver(movePeriodThumb).observe(periodThumb.parentElement);
  // El menú marca la sección que se está leyendo.
  if ('IntersectionObserver' in window) {
    const links = new Map([...menu.querySelectorAll('a[href^="#"]')].map(link => [link.hash.slice(1), link]));
    const spy = new IntersectionObserver(entries => {
      for (const entry of entries) links.get(entry.target.id).classList.toggle('is-here', entry.isIntersecting);
    }, { rootMargin: '-45% 0px -54% 0px' });
    for (const id of links.keys()) spy.observe(document.getElementById(id));
  }

  // Con mouse: luz sobre las tarjetas, pantallas que se inclinan y botones que se acercan.
  if (!motion.matches && matchMedia('(hover: hover)').matches) {
    const cards = '.area, .conn-grid li, .day-card, .proof, .pcard, .control-list li, .faq-list details, .facts li';
    const tilts = '.area-mini, .phone';
    const magnets = '.btn-ink, .btn-gold';
    let pointer = null;
    let tilted = null;
    let pulled = null;
    const follow = () => {
      const { target, clientX: x, clientY: y } = pointer;
      pointer = null;
      if (motion.matches || !(target instanceof Element)) return;
      const card = target.closest(cards);
      if (card) {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--mx', x - box.left + 'px');
        card.style.setProperty('--my', y - box.top + 'px');
      }
      const mini = target.closest(tilts);
      if (tilted && tilted !== mini) tilted.style.transform = '';
      if (mini) {
        const box = mini.getBoundingClientRect();
        const turn = (x - box.left) / box.width - 0.5;
        const lean = (y - box.top) / box.height - 0.5;
        mini.style.transform = `perspective(900px) rotateX(${(-lean * 5).toFixed(2)}deg) rotateY(${(turn * 6).toFixed(2)}deg)`;
      }
      tilted = mini;
      const button = target.closest(magnets);
      if (pulled && pulled !== button) pulled.style.translate = '';
      if (button) {
        const box = button.getBoundingClientRect();
        button.style.translate = `${((x - box.left - box.width / 2) * 0.1).toFixed(1)}px ${((y - box.top - box.height / 2) * 0.16).toFixed(1)}px`;
      }
      pulled = button;
    };
    document.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      if (!pointer) requestAnimationFrame(follow);
      pointer = event;
    }, { passive: true });
  }

  root.classList.add('motion-ready', 'hero-live');
})();

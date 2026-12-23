'use strict';

(() => {
  const root = document.documentElement;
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
    menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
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

  function updateScroll() {
    scrollFrame = 0;
    nav.classList.toggle('is-scrolled', window.scrollY > 10);
  }

  function queueScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  }

  updateScroll();
  window.addEventListener('scroll', queueScroll, { passive: true });

  // El contenido permanece visible si el navegador no ofrece observación.
  const path = document.querySelector('.path');
  whenVisible(path, () => path.classList.add('is-in'));

  if ('IntersectionObserver' in window) {
    const revealGroups = [
      '.section .head', '.stack', '.day-card', '.demo-tabs', '.phone',
      '.path .stop', '.ledger', '.control-list > li',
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
  }

  const orbit = document.querySelector('.orbit-stage');
  const orbitControl = document.querySelector('.orbit-control');
  const arrival = orbit.querySelector('.orbit-arrival');
  const orbitChannels = [
    { icon: 'gmail.svg', name: 'Gmail', subject: 'Re: Disponibilidad', tag: 'mail' },
    { icon: 'web-chat.svg', name: 'Chat web', subject: '¿Cómo hago una reserva?', tag: 'ai' },
    { icon: 'outlook.svg', name: 'Outlook', subject: 'Re: Confirmación de turno', tag: 'ol' },
    { icon: 'facebook.png', name: 'Messenger', subject: '¿Me pasás los horarios?', tag: 'fb' }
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
      orbitChannels.some(channel => 'assets/' + channel.icon === icon.getAttribute('src'))
    );

    if (source) {
      const channel = orbitChannels.find(item => 'assets/' + item.icon === source.getAttribute('src'));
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
    orbitControl.textContent = orbitPaused ? 'Reanudar órbita' : 'Pausar órbita';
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
      ? 'Los mismos mensajes, ordenados en la bandeja de COSELUN.'
      : 'Mensajes de varios canales, mezclados.';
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
      question: '¡Hola! ¿Hasta qué hora están abiertos hoy?',
      answer: '¡Hola! Hoy atendemos de 9 a 18. Los sábados, de 9 a 13. ¿Te ayudo con algo más?'
    },
    precios: {
      question: '¿Cuánto sale el cuaderno A5?',
      answer: 'El cuaderno A5 de tapa dura cuesta $8.000. Hacemos envíos a todo el país.'
    },
    persona: {
      question: '¿Puedo hacer un pedido especial para mi empresa?',
      answer: 'No tengo información sobre pedidos especiales. ¿Querés hablar con una persona del equipo?'
    }
  };
  const demoTabs = [...document.querySelectorAll('.demo-tab')];
  const phone = document.getElementById('demo-phone');
  const messages = document.getElementById('demo-msgs');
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
      author.textContent = 'Asistente IA';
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
    typing.textContent = 'Escribiendo…';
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
    yes.textContent = 'Sí, hablar con una persona';
    no.textContent = 'No, gracias';

    function choose(button) {
      if (offer.contains(document.activeElement)) phone.focus({ preventScroll: true });
      offer.remove();
      bubble('in', button.textContent);
    }

    yes.addEventListener('click', () => {
      choose(yes);
      bubble('system', 'Listo, le avisé al equipo. Una persona sigue la conversación por este chat.');
    });
    no.addEventListener('click', () => {
      choose(no);
      reply('Perfecto. Si necesitás algo más, escribime por acá.');
    });
    offer.append(yes, no);
    addMessage(offer);
  }

  function playDemo(name) {
    demoStarted = true;
    clearTimeout(demoTimer);
    pendingStep = null;
    messages.replaceChildren();
    const { question, answer } = examples[name];
    bubble('in', question);
    reply(answer, name === 'persona' ? offerHandoff : undefined);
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
  const number = new Intl.NumberFormat('es-AR', { useGrouping: 'always' });
  const decimal = new Intl.NumberFormat('es-AR', {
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
  const EXTRA_CENTS = 10;   // USD 0,10 por conversación, descontada del saldo prepago
  const monthsByPeriod = [1, 3, 6, 12];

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

  function discountedCents(price) {
    return Math.round(Number(price) * (100 - Number(activePeriod.dataset.off)) / 100);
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
      save.hidden = saved === 0;
      if (saved) {
        save.replaceChildren();
        const before = document.createElement('s');
        const amount = document.createElement('b');
        before.textContent = 'USD ' + money(Number(button.dataset.price));
        before.setAttribute('aria-label', 'Precio mensual sin descuento: USD ' + money(Number(button.dataset.price)));
        amount.textContent = 'Ahorrás USD ' + money(saved) + (months === 12 ? ' al año' : ' cada ' + months + ' meses');
        save.append(amount, before);
      }
      if (changedPeriod) {
        card.style.setProperty('--turn', index * 60 + 'ms');
        replay(card, 'is-turning');
      }
      card.querySelector('[data-billed]').textContent = months === 1
        ? 'Facturado por mes'
        : 'USD ' + money(monthly * months) + ' cada ' + months + ' meses';
      card.classList.toggle('is-selected', button === activePlan);
    });
  }

  function updateCalculator(animate = true) {
    const subscription = discountedCents(activePlan.dataset.price);
    // Los planes no incluyen conversaciones: todas salen del saldo prepago, al mismo precio en cualquier plan.
    const usage = count * EXTRA_CENTS;
    targetUsage = usage;
    const start = displayedUsage;
    cancelAnimationFrame(countFrame);

    calcResult.setAttribute('aria-busy', 'true');
    countDetail.textContent = number.format(count);
    planAmount.textContent = money(subscription);
    advice.textContent = count === 0
      ? 'Sin conversaciones con IA pagás solo el plan.'
      : 'Las conversaciones cuestan lo mismo en cualquier plan: elegilo por las funciones que necesitás.';
    planName.textContent = planLabel(activePlan);
    totalAmount.textContent = money(subscription + usage);
    range.style.setProperty('--range-fill', (Math.min(count, Number(range.max)) - Number(range.min)) / (Number(range.max) - Number(range.min)) * 100 + '%');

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
  motion.addEventListener('change', event => {
    if (event.matches && countFrame) finishUsage();
  });

  fillFeatures();
  updatePlans();
  updateCalculator(false);
  movePeriodThumb();
  new ResizeObserver(movePeriodThumb).observe(periodThumb.parentElement);
  root.classList.add('motion-ready');
})();

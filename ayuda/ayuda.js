'use strict';

(() => {
  const page = document.body;
  const main = document.querySelector('#contenido');
  const search = document.querySelector('.help-search');
  const query = document.querySelector('#help-query');
  const clear = document.querySelector('.help-clear');
  const status = document.querySelector('#help-status');
  const content = document.querySelector('.help-content');
  const index = document.querySelector('.help-index');
  const toggle = document.querySelector('.help-index-toggle');
  const results = document.querySelector('#help-results');
  const resultList = document.querySelector('.help-result-list');
  const resultCount = document.querySelector('.help-result-count');
  const empty = document.querySelector('.help-empty');
  const homeTitle = document.querySelector('#help-title');
  const notice = document.querySelector('#help-whatsapp-note');

  if (!main || !search || !query || !clear || !status ||
      !content || !index || !toggle || !results ||
      !resultList || !resultCount || !empty || !homeTitle) {
    return;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 900px)');
  const siteTitle = document.title;

  const articles = [];
  const groups = [];
  const articleById = new Map();
  const groupById = new Map();

  function make(tag, className, ...children) {
    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    node.append(...children.filter(
      child => child !== null && child !== undefined
    ));

    return node;
  }

  function link(id, className, ...children) {
    const node = make('a', className, ...children);
    node.href = id ? '#' + id : './';
    return node;
  }

  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');

    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'help-ico');
    use.setAttribute('href', '#i-' + name);

    svg.append(use);
    return svg;
  }

  function normalize(text) {
    return text.toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '');
  }

  function words(text) {
    return normalize(text).match(/[\p{L}\p{N}]+/gu) || [];
  }

  function articleName(summary) {
    const copy = summary.cloneNode(true);

    copy.querySelectorAll('.help-ico, .help-badge')
      .forEach(node => node.remove());

    return copy.textContent.replace(/\s+/g, ' ').trim();
  }

  function badgeCopy(article) {
    return article.badge
      ? article.badge.cloneNode(true)
      : null;
  }

  function articleIcon(article) {
    if (article.picture) {
      return article.picture.cloneNode(true);
    }

    return icon('knowledge');
  }

  function articleRow(article, showGroup = false) {
    const text = make(
      'span',
      'help-card-text',
      make('strong', '', article.name)
    );

    if (showGroup) {
      text.append(make('small', '', article.group.title));
    }

    const badge = badgeCopy(article);

    if (badge) {
      text.append(badge);
    }

    const anchor = link(
      article.id,
      'help-card',
      articleIcon(article),
      text,
      icon('arrow')
    );

    const row = make('li', '', anchor);
    row.dataset.tint = article.group.tint;

    return row;
  }

  /* Leer la fuente original antes de transformar la interfaz. */

  for (const section of document.querySelectorAll('.help-group')) {
    const heading = section.querySelector('h2');
    const entryLink = index.querySelector(
      `a[href="#${section.id}"]`
    );

    if (!heading || !entryLink) {
      return;
    }

    const group = {
      id: section.id,
      title: heading.textContent.trim(),
      tint: section.dataset.tint,
      section,
      heading,
      entry: entryLink.parentElement,
      entryLink,
      articles: []
    };

    groups.push(group);
    groupById.set(group.id, group);

    for (const details of section.querySelectorAll('details[id]')) {
      const summary = details.querySelector('summary');
      const answer = details.querySelector('.help-answer');

      if (!summary || !answer || articleById.has(details.id)) {
        return;
      }

      const article = {
        id: details.id,
        name: articleName(summary),
        group,
        details,
        answer,
        picture: summary.querySelector('.help-ico'),
        badge: summary.querySelector('.help-badge'),
        aliases: details.dataset.aliases || ''
      };

      article.titleWords = words(article.name);

      article.aliasWords = words(
        article.aliases + ' ' + group.title
      );

      article.bodyWords = words(
        [...answer.querySelectorAll('p, li')]
          .map(node => node.textContent)
          .join(' ')
      );

      group.articles.push(article);
      articles.push(article);
      articleById.set(article.id, article);
    }
  }

  if (!articles.length || !groups.length) {
    return;
  }

  /* Capturas completas y ampliación mediante enlaces nativos. */

  function preparePictures(answer) {
    for (const figure of answer.querySelectorAll('.help-shot')) {
      const images = [...figure.querySelectorAll('img')];

      for (const image of images) {
        if (image.parentElement.matches('a')) {
          continue;
        }

        const anchor = document.createElement('a');

        anchor.className = 'help-shot-link';

        if (image.classList.contains('de-dia')) {
          anchor.classList.add('de-dia');
        }

        if (image.classList.contains('de-noche')) {
          anchor.classList.add('de-noche');
        }

        anchor.href = image.getAttribute('src');
        anchor.setAttribute(
          'aria-label',
          'Ampliar captura. ' + image.alt
        );

        image.replaceWith(anchor);
        anchor.append(image);
      }
    }
  }

  /* Navegación por temas y artículos. */

  function createArticle(article) {
    const heading = make('h1', '', article.name);
    heading.tabIndex = -1;

    const home = link('', 'help-home-link', 'Guía');

    const trail = make(
      'nav',
      'help-trail',
      home,
      link(article.group.id, '', article.group.title)
    );

    trail.setAttribute('aria-label', 'Estás en');

    const headingBox = make(
      'div',
      '',
      heading,
      badgeCopy(article)
    );

    const header = make(
      'header',
      'help-article-head',
      articleIcon(article),
      headingBox
    );

    const articlePage = make(
      'article',
      'help-article',
      trail,
      header
    );

    articlePage.dataset.tint = article.group.tint;
    articlePage.hidden = true;

    if (article.id === 'vender-en-el-chat' && notice) {
      articlePage.append(notice);
    }

    preparePictures(article.answer);

    articlePage.append(article.answer);

    article.page = articlePage;
    article.heading = heading;

    return articlePage;
  }

  for (const group of groups) {
    const cards = make('ul', 'help-list');
    const menu = make('ul', 'help-index-articles');

    group.heading.tabIndex = -1;

    const trail = make(
      'nav',
      'help-trail',
      link('', 'help-home-link', 'Guía'),
      make('span', '', group.title)
    );

    trail.setAttribute('aria-label', 'Estás en');

    group.section.prepend(trail);

    for (const article of group.articles) {
      cards.append(articleRow(article));

      const entryText = make('span', '', article.name);
      const badge = badgeCopy(article);

      if (badge) {
        entryText.append(' ', badge);
      }

      article.entry = link(
        article.id,
        '',
        articleIcon(article),
        entryText
      );

      menu.append(make('li', '', article.entry));
    }

    group.section.append(cards);
    group.entry.append(menu);

    const category = document.querySelector(
      `.help-cards a[href="#${group.id}"]`
    );

    if (category) {
      const total = group.articles.length;

      category.append(
        make(
          'small',
          '',
          total === 1 ? '1 artículo' : `${total} artículos`,
          icon('arrow')
        )
      );
    }
  }

  for (const article of articles) {
    article.details.remove();
    content.append(createArticle(article));
  }

  articles.forEach((article, position) => {
    const around = make('nav', 'help-around');
    around.setAttribute('aria-label', 'Más artículos');

    const previous = articles[position - 1];
    const next = articles[position + 1];

    if (previous) {
      around.append(
        link(
          previous.id,
          'previous',
          make('span', '', 'Anterior'),
          make('strong', '', previous.name)
        )
      );
    }

    if (next) {
      around.append(
        link(
          next.id,
          'next',
          make('span', '', 'Siguiente'),
          make('strong', '', next.name)
        )
      );
    }

    article.page.append(around);
  });

  /* Buscador. */

  const ignored = new Set((
    'a al algo ante como con cual cuando de del desde donde ' +
    'el ella en es esta este esto hacer hago hacen hay la las ' +
    'le lo los mas me mi mis no o para pero por porque puede ' +
    'puedo que quiero quien se si sin sobre su sus te tengo ' +
    'tiene tu tus un una uno y ya necesito ayuda coselun poder ver'
  ).split(' '));

  const synonyms = {
    clave: 'contrasena',
    password: 'contrasena',
    olvide: 'recuperar',
    wsp: 'whatsapp',
    wpp: 'whatsapp',
    ig: 'instagram',
    mail: 'correo',
    email: 'correo',
    telefono: 'celular',
    local: 'sucursal',
    factura: 'plan',
    token: 'conversaciones',
    tokens: 'conversaciones',
    robot: 'asistente',
    bot: 'asistente',
    empleado: 'personas',
    usuario: 'personas',
    reserva: 'turno',
    cita: 'turno',
    campana: 'anuncio',
    boton: 'chat',
    web: 'sitio',
    pagina: 'sitio'
  };

  function stem(word) {
    if (word.length > 5) {
      return word.slice(0, Math.max(5, word.length - 3));
    }

    if (word.length > 4) {
      return word.replace(/e?s$/, '');
    }

    return word;
  }

  function matches(list, terms) {
    return list.some(word =>
      terms.some(term => word.startsWith(term))
    );
  }

  function searchArticles(value) {
    const requested = [...new Set(
      words(value).filter(
        word => word.length > 1 && !ignored.has(word)
      )
    )];

    if (!requested.length) {
      return [];
    }

    const terms = requested.map(word => {
      const alternatives = [word];

      if (Object.hasOwn(synonyms, word)) {
        alternatives.push(synonyms[word]);
      }

      return [...new Set(alternatives.map(stem))];
    });

    const weights = terms.map(term => {
      const amount = articles.filter(article =>
        matches(article.titleWords, term) ||
        matches(article.aliasWords, term) ||
        matches(article.bodyWords, term)
      ).length;

      return Math.log(1 + articles.length / (1 + amount));
    });

    const total = weights.reduce(
      (sum, weight) => sum + weight,
      0
    );

    const scored = articles.map(article => {
      let score = 0;
      let found = 0;

      terms.forEach((term, position) => {
        const value =
          matches(article.titleWords, term) ? 5 :
          matches(article.aliasWords, term) ? 4 :
          matches(article.bodyWords, term) ? 1 : 0;

        if (value) {
          found += weights[position];
          score += value * weights[position];
        }
      });

      return {
        article,
        score: found * 2 >= total
          ? score * found / total
          : 0
      };
    });

    const sorted = scored
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score);

    if (!sorted.length) {
      return [];
    }

    return sorted
      .filter(item => item.score >= sorted[0].score * .3)
      .map(item => item.article);
  }

  function find(hash) {
    let id;

    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return {};
    }

    const article = articleById.get(id);
    const group = article?.group || groupById.get(id);

    return {article, group};
  }

  function closeMenu() {
    toggle.setAttribute('aria-expanded', 'false');
  }

  function updateMenu(article, group) {
    for (const item of groups) {
      item.entry.classList.toggle('open', item === group);

      if (item === group && !article) {
        item.entryLink.setAttribute('aria-current', 'page');
      } else {
        item.entryLink.removeAttribute('aria-current');
      }
    }

    for (const item of articles) {
      if (item === article) {
        item.entry.setAttribute('aria-current', 'page');
      } else {
        item.entry.removeAttribute('aria-current');
      }
    }
  }

  function revealCurrentMenuItem() {
    if (mobile.matches) {
      return;
    }

    const current = index.querySelector('[aria-current="page"]');

    if (!current) {
      index.scrollTop = 0;
      return;
    }

    const box = index.getBoundingClientRect();
    const item = current.getBoundingClientRect();

    if (item.top < box.top + 12) {
      index.scrollTop -= box.top + 12 - item.top;
    } else if (item.bottom > box.bottom - 12) {
      index.scrollTop += item.bottom - box.bottom + 12;
    }
  }

  let announcementTimer;

  function announce(message) {
    clearTimeout(announcementTimer);

    announcementTimer = setTimeout(() => {
      status.textContent = message;
    }, 180);
  }

  function render() {
    const value = query.value.trim();
    const searching = value.length > 0;

    const {article, group} = searching
      ? {}
      : find(location.hash);

    const view = searching
      ? 'search'
      : article
        ? 'article'
        : group
          ? 'group'
          : 'home';

    page.dataset.view = view;

    for (const item of groups) {
      item.section.hidden = view !== 'group' || item !== group;

      if (!item.section.hidden) {
        item.heading.setAttribute('role', 'heading');
        item.heading.setAttribute('aria-level', '1');
      }
    }

    for (const item of articles) {
      item.page.hidden = item !== article;
    }

    results.hidden = !searching;
    clear.hidden = !query.value;

    homeTitle.hidden = view === 'article' || view === 'group';

    if (homeTitle.hidden) {
      document.querySelector('.help-hero')
        .removeAttribute('aria-labelledby');
    } else {
      document.querySelector('.help-hero')
        .setAttribute('aria-labelledby', 'help-title');
    }

    updateMenu(article, group);

    resultList.replaceChildren();

    if (searching) {
      const found = searchArticles(value);
      const fragment = document.createDocumentFragment();

      for (const item of found) {
        fragment.append(articleRow(item, true));
      }

      resultList.append(fragment);

      empty.hidden = found.length > 0;
      resultList.hidden = found.length === 0;

      const message = found.length === 0
        ? 'No encontramos artículos.'
        : found.length === 1
          ? '1 artículo encontrado.'
          : `${found.length} artículos encontrados.`;

      resultCount.textContent = found.length ? message : '';
      announce(message);

      document.title = 'Resultados | Guía de COSELUN';
    } else {
      clearTimeout(announcementTimer);
      status.textContent = '';
      resultCount.textContent = '';
      empty.hidden = true;

      const title = article?.name || group?.title;

      document.title = title
        ? `${title} | Guía de COSELUN`
        : siteTitle;
    }

    return {
      view,
      article,
      group,
      heading:
        article?.heading ||
        group?.heading ||
        (searching
          ? document.querySelector('#help-results-title')
          : homeTitle)
    };
  }

  /* Animaciones finitas. */

  let observer;

  function prepareEffects() {
    observer?.disconnect();

    if (reduced.matches || !('IntersectionObserver' in window)) {
      return;
    }

    observer = new IntersectionObserver(entries => {
      let turn = 0;

      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }

        // What arrives together comes in one after the other.
        entry.target.style.setProperty('--turn', Math.min(turn++, 8));
        entry.target.classList.add('guide-arrived');
        observer.unobserve(entry.target);
      }
    }, {
      threshold: .08,
      rootMargin: '0px 0px -3% 0px'
    });

    const sections = document.querySelectorAll(
      '.help-home h2, .help-home li, .help-contact'
    );

    for (const section of sections) {
      if (section.classList.contains('guide-arrived')) {
        continue;
      }

      section.classList.add('guide-waits');
      observer.observe(section);
    }
  }

  function animatePage(node) {
    if (!node || reduced.matches) {
      return;
    }

    node.classList.remove('guide-page-in');

    requestAnimationFrame(() => {
      if (!node.hidden) {
        node.classList.add('guide-page-in');
      }
    });
  }

  /* Historia y navegación. */

  let currentState = {
    value: '',
    scroll: 0
  };

  function saveState() {
    currentState = {
      value: query.value,
      scroll: window.scrollY
    };

    history.replaceState(
      {
        ...history.state,
        coselunGuide: currentState
      },
      '',
      location.href
    );
  }

  function showPage({
    focus = true,
    animate = true,
    scroll = 0
  } = {}) {
    closeMenu();

    const state = render();

    if (animate) {
      animatePage(
        state.article?.page ||
        state.group?.section
      );
    }

    if (focus && state.heading) {
      state.heading.focus({preventScroll: true});
    }

    window.scrollTo({
      top: scroll,
      behavior: 'instant'
    });

    revealCurrentMenuItem();

    if (state.view === 'home') {
      prepareEffects();
    }
  }

  function navigate(id, picture) {
    saveState();

    const next = id
      ? '#' + id
      : location.pathname + location.search;

    const sameAddress = id
      ? location.hash === '#' + id
      : !location.hash;

    if (!sameAddress || query.value) {
      history.pushState({
        coselunGuide: {
          value: '',
          scroll: 0
        }
      }, '', next);
    }

    query.value = '';

    if (reduced.matches || !document.startViewTransition) {
      showPage();
      return;
    }

    // The icon of the row travels to the title of its article.
    if (picture) {
      picture.style.viewTransitionName = 'guide-icon';
    }

    const change = document.startViewTransition(() => {
      if (picture) {
        picture.style.viewTransitionName = '';
      }

      showPage({animate: false});

      const arrived = picture && document.querySelector(
        '.help-article:not([hidden]) .help-article-head > .help-ico'
      );

      if (arrived) {
        arrived.style.viewTransitionName = 'guide-icon';
        change.finished.finally(() => {
          arrived.style.viewTransitionName = '';
        });
      }
    });

    change.ready.catch(() => {});
  }

  let previousSearchView = '';

  query.addEventListener('input', () => {
    const wasSearching = page.dataset.view === 'search';

    if (!wasSearching && query.value.trim()) {
      previousSearchView = page.dataset.view;
    }

    const state = render();

    if (state.view === 'search' && !wasSearching) {
      closeMenu();

      if (previousSearchView === 'home') {
        query.focus({preventScroll: true});
      }
    }

    if (!query.value.trim()) {
      revealCurrentMenuItem();
    }
  });

  function clearSearch() {
    query.value = '';
    render();
    query.focus({preventScroll: true});
    query.scrollIntoView({
      block: 'nearest',
      behavior: 'instant'
    });
  }

  clear.addEventListener('click', clearSearch);

  query.addEventListener('keydown', event => {
    if (event.key === 'Escape' && query.value) {
      event.preventDefault();
      clearSearch();
    }
  });

  search.addEventListener('submit', event => {
    event.preventDefault();

    const first = resultList.querySelector('a');

    if (first && query.value.trim()) {
      navigate(first.hash.slice(1));
    }
  });

  toggle.addEventListener('click', () => {
    const expanded =
      toggle.getAttribute('aria-expanded') === 'true';

    toggle.setAttribute('aria-expanded', String(!expanded));
  });

  index.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.matches) {
      event.preventDefault();
      closeMenu();
      toggle.focus();
    }
  });

  main.addEventListener('click', event => {
    const target = event.target.closest('a');

    if (!target ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        target.hasAttribute('download') ||
        target.target === '_blank') {
      return;
    }

    if (target.matches('.help-back, .help-home-link')) {
      event.preventDefault();
      navigate('');
      return;
    }

    const href = target.getAttribute('href');

    if (!href || !href.startsWith('#')) {
      return;
    }

    const destination = find(href);

    if (!destination.article && !destination.group) {
      return;
    }

    event.preventDefault();

    navigate(
      destination.article?.id ||
      destination.group.id,
      target.matches('.help-card') && target.querySelector('.help-ico')
    );
  });

  // Without this, «Saltar al contenido» would change the address and leave the article.
  document.querySelector('.skip')?.addEventListener('click', event => {
    event.preventDefault();
    main.focus();
  });

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  let renderedAddress = location.href;

  window.addEventListener('popstate', event => {
    renderedAddress = location.href;

    const state = event.state?.coselunGuide || {
      value: '',
      scroll: 0
    };

    query.value = state.value || '';

    showPage({
      focus: false,
      animate: false,
      scroll: Number.isFinite(state.scroll)
        ? state.scroll
        : 0
    });

    const active = page.dataset.view === 'search'
      ? query
      : document.querySelector(
          '.help-article:not([hidden]) h1, ' +
          '.help-group:not([hidden]) h2'
        ) || homeTitle;

    active?.focus({preventScroll: true});
  });

  window.addEventListener('hashchange', () => {
    if (location.href === renderedAddress) {
      return;
    }

    renderedAddress = location.href;

    if (location.hash === '#contenido') {
      main.focus({preventScroll: true});
      return;
    }

    query.value = '';

    showPage({
      focus: true,
      animate: false
    });
  });

  function handleMotionChange() {
    if (reduced.matches) {
      observer?.disconnect();

      document.querySelectorAll(
        '.guide-waits, .guide-arrived, .guide-page-in'
      ).forEach(node => {
        node.classList.remove(
          'guide-waits',
          'guide-arrived',
          'guide-page-in'
        );
      });
    } else {
      prepareEffects();
    }
  }

  function handleWidthChange() {
    closeMenu();
    revealCurrentMenuItem();
  }

  if (reduced.addEventListener) {
    reduced.addEventListener('change', handleMotionChange);
    mobile.addEventListener('change', handleWidthChange);
  } else {
    reduced.addListener(handleMotionChange);
    mobile.addListener(handleWidthChange);
  }

  /* Activar la interfaz mejorada. */

  search.hidden = false;
  toggle.hidden = false;

  page.classList.add('ready');

  query.value = '';

  showPage({
    focus: false,
    animate: false
  });

  prepareEffects();
})();

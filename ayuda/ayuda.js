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

  // Cada tarjeta toma la captura y la versión oscura del mismo artículo.
  const previews = [
    ['documentacion-del-asistente', 'Prepará tu asistente', 'Cargá precios, horarios y respuestas frecuentes.'],
    ['bandeja-asignacion-notas', 'Atendé tus chats', 'Leé, asigná y respondé desde una sola bandeja.'],
    ['calendario-de-turnos', 'Organizá tu agenda', 'Consultá los turnos del día y revisá la semana.'],
    ['facebook-instagram', 'Conectá tus canales', 'Vinculá Facebook e Instagram desde el panel.'],
    ['avance-del-embudo', 'Seguí tus ventas', 'Mové cada oportunidad a su próxima etapa.'],
    ['invitar-y-roles', 'Sumá a tu equipo', 'Invitá a tus colaboradores y elegí sus permisos.']
  ];
  const gallery = document.querySelector('#guide-gallery');
  const more = document.querySelector('.show-gallery');
  const galleryItems = new Set();
  function addPreview(article, title, subtitle) {
    const figure = article?.answer.querySelector('.help-shot');
    if (!figure || galleryItems.has(article.id)) return;
    const cover = make('span', 'visual-cover');
    for (const image of figure.querySelectorAll('img')) {
      const copy = image.cloneNode(false);
      copy.alt = '';
      copy.loading = 'lazy';
      cover.append(copy);
    }
    const text = make('span', 'visual-caption',
      make('strong', '', title || article.name, icon('arrow')),
      make('span', '', subtitle || figure.querySelector('figcaption')?.textContent || article.group.title));
    const item = make('li', '', link(article.id, 'visual-card', cover, text));
    item.dataset.tint = article.group.tint;
    item.hidden = galleryItems.size >= previews.length;
    galleryItems.add(article.id);
    gallery.append(item);
  }
  for (const [id, title, subtitle] of previews) addPreview(articleById.get(id), title, subtitle);
  for (const article of articles) addPreview(article);
  gallery.closest('section').hidden = !galleryItems.size;
  more.hidden = galleryItems.size <= previews.length;
  more.addEventListener('click', () => {
    const expanded = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Ver menos' : 'Ver todas';
    for (const item of [...gallery.children].slice(previews.length)) item.hidden = !expanded;
    if (expanded) {
      const first = gallery.children[previews.length];
      first?.querySelector('a').focus({preventScroll: true});
      first?.scrollIntoView({block: 'start', behavior: reduced.matches ? 'instant' : 'smooth'});
    }
  });

  const tour = [
    ['fijar-accesos', 'Ubicate en el panel', 'En Resumen ves las consultas y la actividad de tu negocio. Fijá en la barra lateral los apartados que usás todos los días.'],
    ['documentacion-del-asistente', 'Enseñale a tu asistente', 'Abrí Aprendizaje y sumá horarios, precios o preguntas frecuentes. Después probá una consulta con esos datos.'],
    ['facebook-instagram', 'Elegí dónde atender', 'En Conexiones elegí el canal que usás y seguí los pasos para autorizar tu cuenta. Podés volver más tarde para sumar otro.'],
    ['bandeja-asignacion-notas', 'Respondé desde Chats', 'Abrí una conversación para ver el historial. Desde ahí podés responder, asignar la atención y dejar una nota para el equipo.'],
    ['calendario-de-turnos', 'Revisá tus turnos', 'Si trabajás con turnos, abrí Agenda y elegí el día y el profesional. Revisá los espacios libres antes de confirmar.']
  ].filter(([id]) => articleById.get(id)?.page.querySelector('.help-shot'));

  function prepareViewer() {
    const dialog = make('dialog', 'guide-viewer');
    if (typeof dialog.showModal !== 'function') return;
    const start = document.querySelector('.tour-start');
    const close = make('button', 'viewer-close', '×');
    close.setAttribute('aria-label', 'Cerrar');
    const position = make('span', 'viewer-position');
    const title = make('h2');
    title.id = 'viewer-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const description = make('p');
    const zoom = make('button', 'viewer-image');
    const zoomHint = make('button', 'zoom-hint');
    zoomHint.addEventListener('click', () => zoom.click());
    const previous = make('button', 'tour-prev', 'Anterior');
    const next = make('button', 'tour-next');
    const read = link('', 'viewer-read', 'Abrir guía', icon('arrow'));
    const info = make('div', 'viewer-note', title, description);
    info.setAttribute('aria-live', 'polite');
    dialog.append(make('div', 'viewer-top', position, close), zoom, zoomHint, info,
      make('div', 'viewer-controls', read, previous, next));
    page.append(dialog);
    let step = -1;
    let opener;
    function resetZoom() {
      zoom.setAttribute('aria-pressed', 'false');
      zoom.setAttribute('aria-label', 'Ampliar imagen');
      zoomHint.textContent = 'Ampliar imagen';
      zoom.scrollTo(0, 0);
    }
    function show(i, figure) {
      step = i;
      const guided = i >= 0;
      if (guided) {
        const [id, name, text] = tour[i];
        figure = articleById.get(id).page.querySelector('.help-shot');
        position.textContent = 'Recorrido · ' + (i + 1) + ' de ' + tour.length;
        title.textContent = name;
        description.textContent = text;
        read.href = '#' + id;
        previous.disabled = !i;
        next.textContent = i === tour.length - 1 ? 'Finalizar' : 'Siguiente';
      } else {
        position.textContent = 'Vista del panel';
        title.textContent = figure.querySelector('figcaption')?.textContent || figure.querySelector('img').alt;
      }
      for (const el of [read, previous, next, description]) el.hidden = !guided;
      const images = [...figure.querySelectorAll('img')].map(image => {
        const copy = image.cloneNode(false);
        copy.loading = 'eager';
        return copy;
      });
      zoom.replaceChildren(...images);
      resetZoom();
      if (!dialog.open) {
        opener = document.activeElement;
        dialog.showModal();
        close.focus({preventScroll: true});
      }
      dialog.scrollTop = 0;
    }
    if (tour.length) {
      start.hidden = false;
      start.addEventListener('click', () => show(0));
    }
    previous.addEventListener('click', () => {
      if (step > 0) show(step - 1);
      if (!step) next.focus({preventScroll: true});
    });
    next.addEventListener('click', () => {
      if (step + 1 === tour.length) dialog.close();
      else show(step + 1);
    });
    dialog.addEventListener('keydown', event => {
      if (step < 0 || zoom.getAttribute('aria-pressed') === 'true') return;
      if (event.key === 'ArrowLeft' && step) show(step - 1);
      if (event.key === 'ArrowRight' && step < tour.length - 1) show(step + 1);
    });
    zoom.addEventListener('click', event => {
      if (zoom.getAttribute('aria-pressed') === 'true') return resetZoom();
      const rect = zoom.getBoundingClientRect();
      const x = event.detail ? (event.clientX - rect.left) / rect.width : .5;
      const y = event.detail ? (event.clientY - rect.top) / rect.height : .5;
      zoom.setAttribute('aria-pressed', 'true');
      zoom.setAttribute('aria-label', 'Reducir imagen');
      zoomHint.textContent = 'Deslizá para explorar · Tocá para reducir';
      zoom.scrollTo(x * zoom.scrollWidth - rect.width / 2, y * zoom.scrollHeight - rect.height / 2);
    });
    read.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      opener = null;
      dialog.close();
      navigate(tour[step][0]);
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      const r = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom)) dialog.close();
    });
    dialog.addEventListener('close', () => {
      zoom.replaceChildren();
      opener?.focus({preventScroll: true});
    });
    main.addEventListener('click', event => {
      const shot = event.target.closest('.help-shot-link');
      if (!shot || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(-1, shot.closest('figure'));
    });
    window.addEventListener('popstate', () => { if (dialog.open) dialog.close(); });
  }
  prepareViewer();

  // El enlace abre la categoría. La flecha permite desplegarla sin perder el artículo actual.
  const homeLink = index.querySelector('.help-back');
  const folds = new Map();
  function expand(group, expanded) {
    group.entry.classList.toggle('open', expanded);
    folds.get(group).setAttribute('aria-expanded', String(expanded));
  }
  for (const group of groups) {
    const fold = make('button', 'index-expand');
    fold.setAttribute('aria-label', 'Artículos de ' + group.title);
    const list = group.entry.querySelector('ul');
    list.id = 'topics-' + group.id;
    fold.setAttribute('aria-controls', list.id);
    fold.addEventListener('click', () => expand(group, !group.entry.classList.contains('open')));
    group.entryLink.after(fold);
    folds.set(group, fold);
  }

  const key = search.querySelector('kbd');
  if (/Mac|iPhone|iPad/.test(navigator.platform)) key.textContent = '⌘ K';
  document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]')) return;
    if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      closeMenu();
      query.focus();
      query.select();
    }
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!index.contains(event.target) && !toggle.contains(event.target)) closeMenu();
  });

  const relatedPicture = new Map();
  for (const [sampleId, ids] of [
    ['fijar-accesos', ['crear-cuenta', 'ingresar']],
    ['bandeja-asignacion-notas', ['primer-chat', 'derivar-a-una-persona', 'mensaje-no-enviado', 'fotos-y-audios', 'recordatorio-por-chat']],
    ['limite-de-ia', ['aviso-de-consumo']],
    ['etiquetas-inteligentes', ['grupos-de-etiquetas']],
    ['avance-del-embudo', ['etapas-propias']],
    ['calendario-de-turnos', ['gestionar-turno', 'reservar-desde-el-chat', 'asistencia-a-turnos', 'recordatorio-de-turno']],
    ['servicios-y-disponibilidad', ['turnos-grupales', 'pagina-de-turnos']],
    ['publicidad-y-alertas', ['crear-anuncios', 'presupuesto-de-publicidad', 'informe-mensual']],
    ['invitar-y-roles', ['pantallas-por-persona', 'solo-sus-clientes', 'repartir-chats']]
  ]) {
    const sample = articleById.get(sampleId);
    if (sample?.page.querySelector('.help-shot')) {
      for (const id of ids) relatedPicture.set(id, sample);
    }
  }

  // El enlace directo lleva al mismo artículo aunque se abra desde fuera de la guía.
  for (const article of articles) {
    const trail = article.page.querySelector('.help-trail');
    const copy = make('button', 'guide-copy', icon('link'), make('span', '', 'Copiar enlace'));
    const label = copy.lastElementChild;
    label.setAttribute('aria-live', 'polite');
    let timer;
    copy.addEventListener('click', async () => {
      const url = new URL('#' + article.id, location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        label.textContent = 'Enlace copiado';
        clearTimeout(timer);
        timer = setTimeout(() => { label.textContent = 'Copiar enlace'; }, 2300);
      } catch { window.prompt('Copiá el enlace', url); }
    });
    trail.append(copy);
    const figures = article.answer.querySelectorAll('.help-shot');
    if (figures.length) {
      for (const figure of figures) {
        const caption = figure.querySelector('figcaption');
        const action = make('button', 'open-shot', icon('image'), 'Ampliar captura');
        action.addEventListener('click', () => {
          const target = [...figure.querySelectorAll('.help-shot-link')].find(a => a.getClientRects().length);
          target?.click();
        });
        caption?.append(action);
      }
      if (figures.length === 1 && figures[0] === article.answer.firstElementChild) {
        article.page.classList.add('with-visual');
        article.answer.after(make('div', 'article-sample', figures[0]));
      }
      continue;
    }
    // Solo sugerir una vista cuando ilustra la tarea de este artículo.
    const sample = relatedPicture.get(article.id);
    if (sample) {
      const note = make('aside', 'guide-example', link(sample.id, '', icon('image'),
        make('span', '', make('small', '', 'Ejemplo en la app'), sample.name), icon('arrow')));
      article.answer.after(note);
    }
  }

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
    page.classList.remove('topics-visible');
  }

  function updateMenu(article, group) {
    for (const item of groups) {
      expand(item, item === group);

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

    homeLink.removeAttribute('aria-current');
    if (view === 'home') homeLink.setAttribute('aria-current', 'page');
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
      '.help-home h2, .help-home li:not([hidden]), .help-contact'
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
  let scrollBeforeSearch = 0;

  query.addEventListener('input', () => {
    const wasSearching = page.dataset.view === 'search';
    if (!wasSearching) scrollBeforeSearch = window.scrollY;

    if (!wasSearching && query.value.trim()) {
      previousSearchView = page.dataset.view;
    }

    const state = render();
    window.scrollTo({top: state.view === 'search' ? 0 : scrollBeforeSearch, behavior:'instant'});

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
    window.scrollTo({top: scrollBeforeSearch, behavior:'instant'});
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
    page.classList.toggle('topics-visible', !expanded);
    if (!expanded && mobile.matches) homeLink.focus({preventScroll:true});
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

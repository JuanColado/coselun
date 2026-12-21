'use strict';

(() => {
  const search = document.querySelector('.help-search');
  const query = document.querySelector('#help-query');
  const clear = document.querySelector('.help-clear');
  const empty = document.querySelector('.help-empty');
  const status = document.querySelector('#help-status');
  const categoryLinks = [...document.querySelectorAll('.help-index a')];

  function normalize(text) {
    return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  }

  const groups = [...document.querySelectorAll('.help-group')].map(section => ({
    section,
    articles: [...section.querySelectorAll('details')].map(article => ({
      article,
      text: normalize([
        section.querySelector('h2').textContent,
        article.textContent,
        article.dataset.aliases
      ].join(' '))
    }))
  }));

  function filter() {
    const words = normalize(query.value).match(/[\p{L}\p{N}]+/gu) || [];
    let count = 0;

    for (const { section, articles } of groups) {
      let matches = 0;
      for (const { article, text } of articles) {
        const visible = words.every(word => text.includes(word));
        article.hidden = !visible;
        if (visible) matches++;
      }
      section.hidden = matches === 0;
      count += matches;
    }

    empty.hidden = count > 0;
    clear.hidden = !query.value;
    status.textContent = count === 0 ? 'No encontramos artículos.' :
      count === 1 ? '1 artículo disponible.' : `${count} artículos disponibles.`;
  }

  function resetSearch() {
    query.value = '';
    filter();
  }

  function showTarget(hash, focus = false) {
    const target = document.getElementById(hash.slice(1));
    const section = target?.closest('.help-group');
    if (!section) return;

    if (target.hidden || section.hidden) resetSearch();
    const article = target.closest('details');
    if (article) article.open = true;

    for (const link of categoryLinks) {
      if (link.hash === '#' + section.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }

    const heading = article ? article.querySelector('summary') : section.querySelector('h2');
    if (!article) heading.tabIndex = -1;
    if (focus) heading.focus({ preventScroll: true });
    target.scrollIntoView();
  }

  query.addEventListener('input', filter);
  clear.addEventListener('click', () => {
    resetSearch();
    query.focus();
  });
  search.addEventListener('submit', event => event.preventDefault());
  document.querySelector('.help-layout').addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    showTarget(link.hash, true);
  });
  window.addEventListener('hashchange', () => showTarget(location.hash));
  search.hidden = false;
  showTarget(location.hash);
})();

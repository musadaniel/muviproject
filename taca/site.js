const menu = document.querySelector('.mobile-nav');
const menuSummary = menu.querySelector('summary');
const language = document.querySelector('.language');

language.addEventListener('click', () => {
  const section = location.hash.slice(1);
  if (!section || !document.getElementById(section)) return;
  const equivalent = new URL(language.href);
  equivalent.hash = {board:'junta', junta:'board'}[section] || section;
  language.href = equivalent;
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menuSummary.focus();
  }
});

const form = document.querySelector('[data-filters]');
if (form) {
  const controls = document.querySelector('[data-controls]');
  const clear = form.querySelector('[type="reset"]');
  const more = document.querySelector('[data-more]');
  const empty = document.querySelector('[data-empty]');
  const count = document.querySelector('[data-count]');
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const entries = [...document.querySelectorAll('[data-entry]')].map(node => ({
    node, type: node.dataset.type, year: node.dataset.year, text: normalize(node.textContent),
  }));
  const fields = ['q','type','year'].map(name => form.elements.namedItem(name));
  const baseLanguageUrl = new URL(language.href);
  const pageSize = 12;
  let limit = pageSize;

  function readUrl() {
    const params = new URLSearchParams(location.search);
    for (const field of fields) field.value = params.get(field.name) || '';
  }

  function render(updateUrl = false) {
    const [search, format, year] = fields.map(field => field.value.trim());
    const terms = normalize(search).split(/\s+/).filter(Boolean);
    let matched = 0;
    for (const entry of entries) {
      const qualifies = (!format || entry.type === format) &&
        (!year || entry.year === year) && terms.every(term => entry.text.includes(term));
      if (qualifies) matched += 1;
      entry.node.hidden = !qualifies || matched > limit;
    }

    empty.hidden = matched !== 0;
    more.hidden = matched <= limit;
    count.textContent = matched + ' ' + (matched === 1 ? count.dataset.singular : count.dataset.plural);
    clear.disabled = !(search || format || year);

    const url = new URL(location.href);
    const equivalent = new URL(baseLanguageUrl);
    for (const field of fields) {
      const value = field.value.trim();
      if (value) {
        url.searchParams.set(field.name, value);
        equivalent.searchParams.set(field.name, value);
      } else {
        url.searchParams.delete(field.name);
      }
    }
    if (updateUrl) history.replaceState(null, '', url);
    language.href = equivalent;
  }

  function refilter() {
    limit = pageSize;
    render(true);
  }

  form.addEventListener('input', refilter);
  form.addEventListener('submit', event => {
    event.preventDefault();
    refilter();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    for (const field of fields) field.value = '';
    refilter();
  });
  more.addEventListener('click', () => {
    const firstNew = entries.filter(entry => !entry.node.hidden).length;
    limit += pageSize;
    render();
    entries.filter(entry => !entry.node.hidden)[firstNew]?.node.querySelector('a').focus();
  });
  document.querySelector('[data-past-events]')?.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    fields[0].value = '';
    fields[1].value = 'event';
    fields[2].value = '';
    refilter();
    document.querySelector('#archive-results article:not([hidden]) a')?.focus();
  });
  window.addEventListener('popstate', () => {
    readUrl();
    limit = pageSize;
    render();
  });

  readUrl();
  render();
  controls.hidden = false;
}

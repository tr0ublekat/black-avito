(() => {
  const selector = '[data-marker="catalog-serp"] > [data-marker="item"][data-item-id]';
  const initialized = new WeakMap();
  const rules = new Set();
  const storage = chrome.storage.local;
  const actions = new WeakMap();
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) {
    window.addEventListener(type, event => {
      if (actions.has(event.target)) event.stopPropagation();
    }, true);
  }

  // Handle our own buttons before the page intercepts clicks on catalog cards.
  window.addEventListener('click', event => {
    const action = actions.get(event.target);
    if (!action) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    action();
  }, true);

  function button(label, key, title) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    actions.set(el, async () => {
      // One key per rule keeps independent writes from different tabs separate.
      try {
        await storage.set({ [key]: { title, createdAt: Date.now() } });
      } catch {
        el.textContent = 'Ошибка сохранения. Повторить';
      }
    });
    return el;
  }

  function render(card) {
    const previous = initialized.get(card);
    const links = [...card.querySelectorAll('a[href]')];
    const keys = BlackAvito.identify(card.dataset.itemId, links.map(a => a.href));
    if (!keys || !card.matches(selector)) {
      previous?.bar.remove();
      initialized.delete(card);
      card.classList.remove('ba-hidden');
      return;
    }
    card.classList.toggle('ba-hidden', BlackAvito.blocked(keys, rules));
    if (previous?.bar.parentNode === card && previous.offer === keys.offer &&
        previous.seller === keys.seller) return;

    previous?.bar.remove();
    const bar = document.createElement('div');
    bar.className = 'ba-actions';
    const title = card.querySelector('[data-marker="item-title"]')?.textContent.trim();
    bar.append(button('Скрыть объявление', keys.offer, title || card.dataset.itemId));
    if (keys.seller) {
      bar.append(button('Скрыть продавца', keys.seller, keys.seller.slice('v1:seller:'.length)));
    }
    initialized.set(card, { ...keys, bar });
    card.append(bar);
  }

  const observer = new MutationObserver(records => {
    const pending = new Set();
    for (const record of records) {
      const target = record.target;
      const card = target.closest(selector);
      if (card) pending.add(card);
      if (initialized.has(target)) pending.add(target);
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(selector)) pending.add(node);
        node.querySelectorAll(selector).forEach(item => pending.add(item));
      }
    }
    pending.forEach(render);
  });

  async function start() {
    const saved = await storage.get(null);
    for (const key of Object.keys(saved)) rules.add(key);
    storage.onChanged.addListener(changes => {
      for (const [key, change] of Object.entries(changes)) {
        if (change.newValue === undefined) rules.delete(key);
        else rules.add(key);
      }
      document.querySelectorAll(selector).forEach(render);
    });
    document.querySelectorAll(selector).forEach(render);
    observer.observe(document.body, {
      subtree: true, childList: true, attributeFilter: ['href', 'data-marker', 'data-item-id']
    });
  }

  const init = () => start().catch(error => console.error('Black Avito', error));
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else init();
})();

const storage = chrome.storage.local;
const error = document.querySelector('[role="alert"]');

async function refresh() {
  try {
    const rules = await storage.get(null);
    for (const section of document.querySelectorAll('section')) {
      section.replaceChildren();
      for (const [key, rule] of Object.entries(rules)) {
        if (!key.startsWith('v1:' + section.id + ':')) continue;
        const row = document.createElement('div');
        row.textContent = rule?.title || key;
        const restore = document.createElement('button');
        restore.textContent = 'Вернуть';
        restore.onclick = () => storage.remove(key).catch(() => {
          error.textContent = 'Не удалось снять блокировку.';
        });
        row.append(restore);
        section.append(row);
      }
    }
  } catch {
    error.textContent = 'Не удалось прочитать список.';
  }
}

storage.onChanged.addListener(refresh);
refresh();

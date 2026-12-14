const BlackAvito = (() => {
  function profileKey(href) {
    try {
      const url = new URL(href, 'https://www.avito.ru/');
      if (!['https://www.avito.ru', 'https://avito.ru'].includes(url.origin)) return null;
      const match = url.pathname.match(/^\/brands\/([a-zA-Z0-9_-]+)\/?$/);
      return match ? 'brands/' + match[1] : null;
    } catch {
      return null;
    }
  }

  function identify(id, hrefs) {
    if (!/^[0-9]+$/.test(id)) return null;
    const profiles = new Set(hrefs.map(profileKey).filter(Boolean));
    return {
      offer: 'v1:offer:' + id,
      seller: profiles.size === 1 ? 'v1:seller:' + [...profiles][0] : null
    };
  }

  function blocked(keys, rules) {
    return rules.has(keys.offer) || (keys.seller !== null && rules.has(keys.seller));
  }

  return { identify, blocked };
})();

if (typeof module !== 'undefined') module.exports = BlackAvito;

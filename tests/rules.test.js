const test = require('node:test');
const assert = require('node:assert/strict');
const { identify, blocked } = require('../extension/rules.js');

test('profile keys preserve case and ignore query strings and fragments', () => {
  const keys = identify('001', ['/brands/AbC/?from=search', 'https://avito.ru/brands/AbC#info']);
  assert.deepEqual(keys, { offer: 'v1:offer:001', seller: 'v1:seller:brands/AbC' });
  assert.equal(identify('0x01', []), null);
});

test('missing, untrusted or ambiguous profiles only allow offer blocking', () => {
  for (const links of [
    [], ['/brands/a', '/brands/b'], ['https://avito.ru.example.org/brands/a'],
    ['http://avito.ru/brands/a'], ['/brands/a/other'], ['/user/a']
  ]) {
    assert.equal(identify('1', links).seller, null);
  }
});

test('seller and offer blocks are independent', () => {
  const a = identify('1', ['/brands/Shop']);
  const b = identify('2', ['/brands/Shop']);
  const rules = new Set([a.offer, b.seller]);
  assert.ok(blocked(a, rules));
  assert.ok(blocked(b, rules));
  assert.ok(!blocked(identify('3', ['/brands/shop']), rules));
  assert.ok(!blocked(identify('4', []), rules));
  rules.delete(b.seller);
  assert.ok(blocked(a, rules));
  assert.ok(!blocked(b, rules));
});

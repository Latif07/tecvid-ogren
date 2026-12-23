import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCheckoutUrl, saveCheckoutUrl, readCheckoutUrl, clearCheckoutUrl } from '../js/checkout-url.js';

const URL1 = 'https://checkout.stripe.com/c/cs_1';
function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}

test('isCheckoutUrl accepts only the Stripe Checkout origin', () => {
  assert.ok(isCheckoutUrl(URL1));
  for (const bad of ['https://checkout.stripe.com.evil.org/x', 'javascript:alert(1)', 'http://checkout.stripe.com/x', null, undefined, 5]) {
    assert.ok(!isCheckoutUrl(bad), String(bad));
  }
});

test('save, read, clear', () => {
  const s = fakeStorage();
  const get = () => s;
  assert.equal(readCheckoutUrl(get), null);
  saveCheckoutUrl(URL1, get);
  assert.equal(readCheckoutUrl(get), URL1);
  clearCheckoutUrl(get);
  assert.equal(readCheckoutUrl(get), null);
});

test('a tampered stored value is not returned', () => {
  const s = fakeStorage();
  saveCheckoutUrl('https://evil.example/', () => s);
  assert.equal(readCheckoutUrl(() => s), null);
});

test('unavailable storage never throws', () => {
  const get = () => { throw new Error('SecurityError'); };
  saveCheckoutUrl(URL1, get);
  clearCheckoutUrl(get);
  assert.equal(readCheckoutUrl(get), null);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resultView } from '../js/result-view.js';

const view = (q, url = null) => resultView(new URLSearchParams(q), url);
const URL1 = 'https://checkout.stripe.com/c/cs_1';

test('card success never claims the money was received', () => {
  const v = view('ok=1');
  assert.equal(v.text, 'Ödemeniz işleniyor; tamamlandığında etkinlik yöneticisi kaydınızı onaylı görecektir.');
  assert.doesNotMatch(`${v.heading} ${v.text}`, /ödemeniz? alındı/i);
});

test('free success has no payment wording', () => {
  const v = view('ok=1&free=1');
  assert.equal(v.text, 'Kaydınız alındı.');
  assert.doesNotMatch(`${v.heading} ${v.text}`, /ödeme|nakit|ücret/i);
});

test('cash success mentions paying at the event', () => {
  assert.match(view('ok=1&cash=1').text, /etkinlikte nakit/);
});

test('cancelled with a stored checkout URL offers to resume and explains the held seats', () => {
  const v = view('cancelled=1', URL1);
  assert.equal(v.resumeUrl, URL1);
  assert.match(v.text, /kısa bir süre/);
  assert.match(v.linkText, /tekrar dene/);
});

test('cancelled without a stored URL has no resume link', () => {
  const v = view('cancelled=1');
  assert.equal(v.resumeUrl, null);
  assert.match(v.linkText, /tekrar dene/);
});

test('only the cancelled page offers a resume link; unknown query is an error page', () => {
  assert.equal(view('ok=1', URL1).resumeUrl, null);
  assert.equal(view('', URL1).resumeUrl, null);
  assert.equal(view('').heading, 'Sayfa bulunamadı');
});

// Remembers the Stripe Checkout address for this tab so a parent who comes back can resume paying.
// Storage may be unavailable (private mode, blocked cookies); every access is best-effort.
const KEY = 'checkoutUrl';
const CHECKOUT_PREFIX = 'https://checkout.stripe.com/';
const tabStorage = () => sessionStorage;

export const isCheckoutUrl = (url) => typeof url === 'string' && url.startsWith(CHECKOUT_PREFIX);

export function saveCheckoutUrl(url, getStorage = tabStorage) {
  try { getStorage().setItem(KEY, url); } catch { /* best-effort */ }
}

export function readCheckoutUrl(getStorage = tabStorage) {
  try {
    const url = getStorage().getItem(KEY);
    return isCheckoutUrl(url) ? url : null;
  } catch { return null; }
}

export function clearCheckoutUrl(getStorage = tabStorage) {
  try { getStorage().removeItem(KEY); } catch { /* best-effort */ }
}

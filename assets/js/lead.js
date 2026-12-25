/* Lead forms (audit G1, decision D3). Every request form and the footer newsletter post through here.
   ACCESS_KEY is the Web3Forms key for the sales inbox (info@tajdevelopment.net). A Web3Forms key is meant to sit
   in page code: it can only email that one inbox. Until it is set nothing is sent, and the visitor is asked to
   call or WhatsApp instead of seeing a "we will call you" that never happens. */
window.tLead = (() => {
  const ACCESS_KEY = '';
  const ENDPOINT = 'https://api.web3forms.com/submit';
  const fields = form => {
    const out = {};
    new FormData(form).forEach((v, k) => { v = String(v).trim(); if (v) out[k] = v; });
    return out;
  };
  return {
    // resolves when the inbox accepted it; rejects with Error('off') while no key is set
    send(form, subject, extra) {
      if (!ACCESS_KEY) return Promise.reject(new Error('off'));
      const body = Object.assign({ access_key: ACCESS_KEY, subject, from_name: 'T Developments website', page: location.href }, fields(form), extra || {});
      if (body.botcheck) return Promise.resolve({ success: true });   // honeypot filled: a bot, drop it quietly
      return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
        .then(r => r.json().catch(() => ({})).then(j => { if (!r.ok || !j.success) throw new Error(j.message || String(r.status)); return j; }));
    },
    // the message shown where the form's note sits when a request could not go out
    fail(el, err) {
      if (!el) return;
      el.innerHTML = err && err.message === 'off'
        ? 'Online requests are not switched on yet. Please call <a href="tel:16702">16702</a> or <a href="https://wa.me/201148006052" target="_blank" rel="noopener">WhatsApp us</a>.'
        : 'That did not go through. Please call <a href="tel:16702">16702</a> or <a href="https://wa.me/201148006052" target="_blank" rel="noopener">WhatsApp us</a>.';
      el.classList.add('lead-fail');
    }
  };
})();

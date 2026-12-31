// Served in place of auth-firebase.js by the practice copy (scripts/practice.mjs) only.
// Same window.estAuth shape, no Firebase: you pick who you are from the bar at the bottom.
(() => {
  const KEY = 'est-practice-who', PEOPLE = __PEOPLE__;
  let cb = null;
  const who = () => { const w = localStorage.getItem(KEY); return w === null ? 'lead' : w; };
  async function apply() {
    if (!cb) return;
    if (!who()) return cb.onSignedOut();
    const r = await fetch(`/__practice/token?who=${encodeURIComponent(who())}`);
    if (r.ok) cb.onToken(await r.text()); else cb.onSignedOut();
  }
  const become = (w) => { localStorage.setItem(KEY, w); location.reload(); };
  window.estAuth = {
    init(callbacks) { cb = callbacks; apply(); },
    async signInWithGoogle() { become('lead'); },
    async sendEmailLink() { become('lead'); },
    async completeEmailLinkIfPresent() { return false; },
    async signOut() { become(''); },
  };
  const bar = document.createElement('div');
  bar.id = 'practiceBar';
  bar.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;display:flex;gap:8px;align-items:center;padding:6px 10px;border-radius:8px;background:#1f2937;color:#fff;font:13px/1.3 system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.35)';
  bar.innerHTML = `<button type="button" data-fold title="Fold this bar" style="font:inherit;font-weight:700;color:#fff;background:none;border:0;padding:0;cursor:pointer">Practice copy</button><span data-more>made-up data</span><label data-more>I am <select style="font:inherit;color:#111;background:#fff;border-radius:4px">${
    Object.entries(PEOPLE).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('')}<option value="">signed out</option></select></label><button type="button" data-more data-reset style="font:inherit;color:#111;background:#fff;border:0;border-radius:4px;padding:2px 8px">Start over</button>`;
  const sel = bar.querySelector('select');
  sel.value = who();
  sel.addEventListener('change', () => become(sel.value));
  // Folded to its name, so it doesn't cover the apps' own bottom bar on a phone.
  const fold = (on) => { for (const el of bar.querySelectorAll('[data-more]')) el.hidden = on; };
  fold(innerWidth < 600);
  bar.querySelector('[data-fold]').addEventListener('click', () => fold(!bar.querySelector('[data-more]').hidden));
  bar.querySelector('[data-reset]').addEventListener('click', async () => {
    await fetch('/__practice/reset', { method: 'POST' });
    for (const k of Object.keys(localStorage)) if (k.startsWith('est-cache-')) localStorage.removeItem(k);
    location.href = location.pathname;
  });
  document.body.append(bar);
  window.dispatchEvent(new Event('estauth:ready'));
})();

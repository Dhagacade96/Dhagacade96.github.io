/* Visitor counter (GoatCounter): how many people came, from which country and page, and what they opened.
   It sets no cookies and keeps no names. Without an account name below it does nothing. */
(function () {
  'use strict';
  const ACCOUNT = 'dhagacade';
  if (!ACCOUNT || !/(^|\.)github\.io$/.test(location.hostname)) return;
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = 'https://' + ACCOUNT + '.goatcounter.com/count';
  document.head.appendChild(s);

  const count = (name) => { const g = window.goatcounter; if (g && g.count) g.count({ path: name, title: name, event: true }); };
  // people who scanned the QR code land on #videos
  if (location.hash === '#videos' && !document.referrer) s.addEventListener('load', () => count('QR code'));
  // what they open: a video, a page or a way to get in touch
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[target="_blank"], [data-qr-download]');
    if (!a) return;
    const box = a.closest('.card, .spotlight, .rail-card'), title = box && box.querySelector('h3');
    if (title) return count('Video: ' + title.textContent.trim());
    if (a.matches('[data-qr-download]')) return count('QR download');
    const where = a.href.includes('wa.me') ? 'WhatsApp' : a.getAttribute('aria-label') || a.innerText.trim().split('\n')[0].slice(0, 60);
    count('Link: ' + where);
  }, true);
})();

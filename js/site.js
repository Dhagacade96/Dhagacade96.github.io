/* Public portfolio — renders content from /api/site */
(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u) || /^[\w\-./]+$/.test(u) ? u : '#');
  const icon = (n) => (window.ICONS[n] || window.ICONS.other);
  const paintIcons = (root = document) => $$('[data-icon]', root).forEach((el) => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); });

  const state = { data: null, category: 'all', platform: 'all', q: '' };

  /* ---------- load ---------- */
  async function load() {
    try {
      const r = await fetch(`data/site.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      return window.PortfolioData.join(await r.json());
    } catch (e) {
      return window.DEMO_DATA || demoData();
    }
  }

  /* ---------- hero ---------- */
  function renderHero(s, d) {
    $$('[data-bind="name"]').forEach((el) => (el.textContent = s.name));
    $$('[data-bind="tagline"]').forEach((el) => (el.textContent = s.tagline || ''));
    document.title = `${s.name} — ${(s.titles || []).slice(0, 3).join(' · ')}`;
    const words = String(s.name).trim().split(/\s+/);
    const split = words.length > 2 ? 2 : Math.max(1, words.length - 1);
    $('#heroName').innerHTML = `<span class="line">${esc(words.slice(0, split).join(' '))}</span>` +
      (words.length > 1 ? `<span class="line outline">${esc(words.slice(split).join(' '))}</span>` : '');
    const img = $('#portrait');
    if (s.portrait) img.src = s.portrait;
    img.alt = `Portrait of ${s.name}`;

    const titles = s.titles && s.titles.length ? s.titles : ['Videographer'];
    $('#titleList').innerHTML = titles.map((t) => `<span>${esc(t)}</span>`).join('');
    rotate(titles);

    const pubPages = new Set(d.projects.map((p) => p.page_id).filter(Boolean));
    const cats = new Set(d.projects.map((p) => p.category_id).filter(Boolean));
    $('#heroStats').innerHTML = [
      [d.projects.length, 'Projects'],
      [Math.max(pubPages.size, d.pages.length), 'Pages & channels'],
      [cats.size, 'Categories'],
    ].map(([n, l]) => `<div><dt>${l}</dt><dd>${String(n).padStart(2, '0')}</dd></div>`).join('');
  }

  function rotate(titles) {
    const el = $('#roleRotator');
    let i = 0;
    el.textContent = titles[0];
    if (titles.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setInterval(() => {
      el.classList.add('out');
      setTimeout(() => { i = (i + 1) % titles.length; el.textContent = titles[i]; el.classList.remove('out'); }, 350);
    }, 2600);
  }

  function startTimecode() {
    const el = $('#timecode');
    const t0 = performance.now();
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      const f = Math.floor((t % 1) * 25), s = Math.floor(t) % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600);
      el.textContent = [h, m, s, f].map((n) => String(n).padStart(2, '0')).join(':');
      requestAnimationFrame(tick);
    };
    tick();
  }

  /* ---------- cards ---------- */
  function hashHue(n) { let x = Number(n) * 2654435761 % 4294967296; return x / 4294967296; }
  function thumbHtml(p, big) {
    const plat = p.platform in window.PLATFORM_LABEL ? p.platform : 'other';
    const badges = `<div class="badges"><span class="pill ${plat}"><span data-icon="${plat}"></span>${window.PLATFORM_LABEL[plat]}</span>` +
      `<span>${p.is_sample ? '<span class="pill sample">Sample</span>' : p.page_owner_type === 'official' ? '<span class="pill official">Official page</span>' : ''}</span></div>`;
    const h = hashHue(p.id || 1);
    const ph = `<div class="placeholder" style="--px:${Math.round(h * 80 + 10)}%;--py:${Math.round((1 - h) * 60 + 10)}%;--pc:rgba(${40 + Math.round(h * 30)},${100 + Math.round(h * 40)},255,.45)"><strong>${esc(p.category_name || 'Video')}</strong></div>`;
    const img = p.thumbnail ? `<img src="${esc(safeUrl(p.thumbnail))}" alt="" loading="${big ? 'eager' : 'lazy'}" referrerpolicy="no-referrer">` : ph;
    return `<a class="thumb" href="${esc(safeUrl(p.video_url))}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(p.title)} on ${window.PLATFORM_LABEL[plat]}">${img}${badges}<span class="play"><span data-icon="play"></span></span></a>`;
  }
  function sourceHtml(p) {
    const plat = p.platform in window.PLATFORM_LABEL ? p.platform : 'other';
    const page = p.page_name || window.PLATFORM_LABEL[plat];
    const owner = p.page_owner_type ? window.OWNER_LABEL[p.page_owner_type] : 'Published on';
    return `<div class="source"><span class="src-icon" data-icon="${plat}"></span><span><small>${esc(owner)} · ${window.PLATFORM_LABEL[plat]}</small><b>${esc(page)}</b></span></div>`;
  }
  function cardHtml(p) {
    const plat = window.PLATFORM_LABEL[p.platform] || 'its platform';
    return `<article class="card reveal">
      ${thumbHtml(p)}
      <div class="card-body">
        <span class="card-cat">${esc(p.category_name || 'Project')}${p.featured ? ' · Featured' : ''}</span>
        <h3>${esc(p.title)}</h3>
        ${p.description ? `<p>${esc(p.description)}</p>` : ''}
        ${sourceHtml(p)}
      </div>
      <div class="card-foot"><a class="watch" href="${esc(safeUrl(p.video_url))}" target="_blank" rel="noopener noreferrer">Watch Video <span data-icon="external"></span><span class="sr-only" hidden>on ${esc(plat)}</span></a></div>
    </article>`;
  }

  function renderFeatured(d) {
    const feat = d.projects.filter((p) => p.featured);
    if (!feat.length) return;
    $('#featured').hidden = false;
    const [top, ...rest] = feat;
    $('#spotlight').innerHTML = `${thumbHtml(top, true)}
      <div class="spotlight-body">
        <span class="card-cat">${esc(top.category_name || 'Featured')}</span>
        <h3>${esc(top.title)}</h3>
        ${top.description ? `<p>${esc(top.description)}</p>` : ''}
        ${sourceHtml(top)}
        <a class="btn btn-primary" href="${esc(safeUrl(top.video_url))}" target="_blank" rel="noopener noreferrer"><span data-icon="play"></span> Watch Video</a>
      </div>`;
    $('#featuredRail').innerHTML = rest.slice(0, 6).map(cardHtml).join('');
  }

  /* ---------- work grid ---------- */
  function renderChips(d) {
    const counts = {};
    d.projects.forEach((p) => { if (p.category_slug) counts[p.category_slug] = (counts[p.category_slug] || 0) + 1; });
    const featuredN = d.projects.filter((p) => p.featured).length;
    const chips = [['all', 'All work', d.projects.length]];
    if (featuredN) chips.push(['featured', 'Featured Projects', featuredN]);
    d.categories.forEach((c) => { if (counts[c.slug]) chips.push([c.slug, c.name, counts[c.slug]]); });
    $('#categoryChips').innerHTML = chips.map(([slug, name, n]) =>
      `<button class="chip${state.category === slug ? ' active' : ''}" role="tab" aria-selected="${state.category === slug}" data-cat="${esc(slug)}">${esc(name)} <small>${n}</small></button>`).join('');
  }

  function renderGrid() {
    const d = state.data;
    const q = state.q.trim().toLowerCase();
    const list = d.projects.filter((p) =>
      (state.category === 'all' || (state.category === 'featured' ? p.featured : p.category_slug === state.category)) &&
      (state.platform === 'all' || p.platform === state.platform) &&
      (!q || [p.title, p.description, p.page_name, p.category_name].join(' ').toLowerCase().includes(q)));
    $('#projectGrid').innerHTML = list.map(cardHtml).join('');
    $('#emptyState').hidden = list.length > 0;
    $('#resultCount').textContent = `${list.length} project${list.length === 1 ? '' : 's'}`;
    paintIcons($('#projectGrid'));
    observeReveals();
  }

  /* ---------- channels / about / contact ---------- */
  function renderChannels(d) {
    const counts = {};
    d.projects.forEach((p) => { if (p.page_id) counts[p.page_id] = (counts[p.page_id] || 0) + 1; });
    const html = d.pages.map((pg) => {
      const plat = pg.platform in window.PLATFORM_LABEL ? pg.platform : 'other';
      const n = counts[pg.id] || 0;
      const inner = `<span class="ch-icon" data-icon="${plat}"></span>
        <span><b>${esc(pg.name)}</b><small>${window.PLATFORM_LABEL[plat]} · ${esc(window.OWNER_LABEL[pg.owner_type] || '')}${n ? ` · ${n} video${n > 1 ? 's' : ''}` : ''}</small></span>
        ${pg.url ? '<span class="ch-arrow" data-icon="external"></span>' : ''}`;
      return pg.url
        ? `<a class="channel ${plat} reveal" href="${esc(safeUrl(pg.url))}" target="_blank" rel="noopener noreferrer">${inner}</a>`
        : `<div class="channel ${plat} reveal">${inner}</div>`;
    }).join('');
    $('#channelList').innerHTML = html;
    if (!d.pages.length) $('#channels').hidden = true;
  }

  function renderAbout(s) {
    $('#aboutBio').innerHTML = String(s.bio || '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
    $('#aboutTitles').innerHTML = (s.titles || []).map((t) => `<li>${esc(t)}</li>`).join('');
    $('#servicesList').innerHTML = (s.services || []).map((t) => `<li>${esc(t)}</li>`).join('');
  }

  function renderContact(s) {
    const items = [];
    if (s.email) items.push(`<li><a href="mailto:${esc(s.email)}"><span class="ci" data-icon="mail"></span>${esc(s.email)}</a></li>`);
    if (s.whatsapp) items.push(`<li><a href="https://wa.me/${esc(s.whatsapp.replace(/\D/g, ''))}" target="_blank" rel="noopener"><span class="ci" data-icon="whatsapp"></span>WhatsApp ${esc(s.whatsapp)}</a></li>`);
    if (s.phone) items.push(`<li><a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}"><span class="ci" data-icon="phone"></span>${esc(s.phone)}</a></li>`);
    if (s.location) items.push(`<li><span class="item"><span class="ci" data-icon="pin"></span>${esc(s.location)}</span></li>`);
    $('#contactList').innerHTML = items.join('');
    const soc = s.socials || {};
    $('#socialLinks').innerHTML = ['facebook', 'tiktok', 'instagram', 'youtube', 'linkedin']
      .filter((k) => soc[k]).map((k) => `<a href="${esc(safeUrl(soc[k]))}" target="_blank" rel="noopener noreferrer" aria-label="${k}" data-icon="${k}"></a>`).join('');
  }

  /* ---------- QR ---------- */
  function qrTarget(s) { return s.site_url || location.origin + location.pathname.replace(/index\.html$/, ''); }
  function renderQR(s) {
    const url = qrTarget(s);
    const svg = window.QR.toSVG(url, { ecc: 'Q', border: 2, dark: '#05070d' });
    $('#qrInline').innerHTML = svg;
    $('#qrModalBox').innerHTML = svg;
    $('#qrUrl').textContent = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function downloadQR(kind) {
    const url = qrTarget(state.data.settings);
    const base = (state.data.settings.name || 'portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (kind === 'svg') return download(new Blob([window.QR.toSVG(url, { ecc: 'Q' })], { type: 'image/svg+xml' }), `${base}-qr.svg`);
    const c = document.createElement('canvas'); c.width = c.height = 1200;
    window.QR.drawToContext(c.getContext('2d'), url, 0, 0, 1200, { ecc: 'Q' });
    c.toBlob((b) => download(b, `${base}-qr.png`), 'image/png');
  }

  /* ---------- interactions ---------- */
  let io;
  function observeReveals() {
    if (!('IntersectionObserver' in window)) { $$('.reveal').forEach((el) => el.classList.add('in')); return; }
    io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal:not(.in)').forEach((el) => io.observe(el));
  }

  function bind() {
    const nav = $('#nav');
    const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    $('#navToggle').addEventListener('click', () => {
      const open = $('#navLinks').classList.toggle('open');
      nav.classList.toggle('menu-open', open);
      $('#navToggle').setAttribute('aria-expanded', open);
    });
    $$('#navLinks a').forEach((a) => a.addEventListener('click', () => { $('#navLinks').classList.remove('open'); nav.classList.remove('menu-open'); }));

    $('#categoryChips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      state.category = b.dataset.cat;
      $$('.chip').forEach((c) => { c.classList.toggle('active', c === b); c.setAttribute('aria-selected', c === b); });
      renderGrid();
    });
    $('#platformFilter').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      state.platform = b.dataset.platform;
      $$('#platformFilter button').forEach((x) => x.classList.toggle('active', x === b));
      renderGrid();
    });
    let t;
    $('#searchInput').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; renderGrid(); }, 120); });

    const modal = $('#qrModal');
    $('#qrOpen').addEventListener('click', () => { modal.hidden = false; $('.modal-close', modal).focus(); });
    $$('[data-close]', modal).forEach((el) => el.addEventListener('click', () => (modal.hidden = true)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.hidden = true; });
    $$('[data-qr-download]').forEach((b) => b.addEventListener('click', () => downloadQR(b.dataset.qrDownload)));

    $('#year').textContent = new Date().getFullYear();
  }

  /* ---------- boot ---------- */
  async function init() {
    paintIcons();
    bind();
    startTimecode();
    const d = await load();
    state.data = d;
    renderHero(d.settings, d);
    renderFeatured(d);
    renderChips(d);
    renderGrid();
    renderChannels(d);
    renderAbout(d.settings);
    renderContact(d.settings);
    renderQR(d.settings);
    paintIcons();
    requestAnimationFrame(() => { $$('.hero .reveal').forEach((el) => el.classList.add('in')); observeReveals(); });
  }

  // Offline/demo content shown only when the server API isn't reachable (e.g. a static preview).
  function demoData() {
    const pages = [
      { id: 1, name: 'Mohamed Yasiin Dhagacade', platform: 'facebook', url: '', owner_type: 'personal' },
      { id: 2, name: 'Puntland State University (PSU)', platform: 'facebook', url: '', owner_type: 'official' },
      { id: 3, name: 'Mohamed Yasiin (TikTok)', platform: 'tiktok', url: '', owner_type: 'personal' },
    ];
    const categories = [
      ['documentaries', 'Documentaries'], ['university-productions', 'University Productions'], ['interviews', 'Interviews'],
      ['events-coverage', 'Events Coverage'], ['educational-videos', 'Educational Videos'], ['social-media-productions', 'Social Media Productions'],
    ].map(([slug, name], i) => ({ id: i + 1, slug, name }));
    const mk = (id, title, description, platform, pid, cslug, featured) => {
      const pg = pages.find((x) => x.id === pid), c = categories.find((x) => x.slug === cslug);
      return { id, title, description, platform, video_url: platform === 'tiktok' ? 'https://www.tiktok.com/' : 'https://www.facebook.com/',
        page_id: pid, page_name: pg.name, page_owner_type: pg.owner_type, category_id: c.id, category_slug: c.slug, category_name: c.name,
        thumbnail: '', featured, is_sample: 1 };
    };
    return {
      settings: {
        name: 'Mohamed Yasiin Dhagacade',
        titles: ['Videographer', 'Video Editor', 'Documentary Filmmaker', 'Video Production Specialist'],
        tagline: 'I tell real stories through the lens — documentaries, university media and productions for the screens people watch every day.',
        bio: 'I am a videographer, video editor and documentary filmmaker based in Puntland, Somalia. I produce documentaries, interviews, event coverage and educational content, including official productions for Puntland State University.\n\nFrom planning and filming to editing, colour and sound, I handle the full production process and shape every piece for the platform where it will be watched — Facebook, TikTok and beyond.',
        services: ['Documentary production', 'Video editing & colour grading', 'Interviews & talking-head production', 'Event & ceremony coverage', 'University & institutional media', 'Short-form social media content'],
        location: 'Garowe, Puntland, Somalia', email: 'you@example.com', phone: '', whatsapp: '', site_url: '',
        portrait: 'img/portrait.jpg', socials: { facebook: 'https://www.facebook.com/', tiktok: 'https://www.tiktok.com/' },
      },
      pages, categories,
      projects: [
        mk(1, 'Sample documentary — replace me', 'A long-form documentary. Open the admin dashboard to replace this with your real project and link.', 'facebook', 1, 'documentaries', 1),
        mk(2, 'Sample PSU graduation coverage', 'Event coverage published on the official university page.', 'facebook', 2, 'events-coverage', 1),
        mk(4, 'Sample TikTok short', 'A short-form vertical video made for TikTok.', 'tiktok', 3, 'social-media-productions', 1),
        mk(3, 'Sample interview', 'An interview production. Replace with your own.', 'facebook', 2, 'interviews', 0),
        mk(5, 'Sample university promo', 'An official university production.', 'facebook', 2, 'university-productions', 0),
        mk(6, 'Sample explainer', 'An educational video.', 'tiktok', 3, 'educational-videos', 0),
      ],
    };
  }

  init();
})();

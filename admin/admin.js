/* Portfolio admin dashboard */
(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = (n) => `<span data-icon="${n}"></span>`;
  const PL = window.PLATFORM_LABEL, OL = window.OWNER_LABEL;
  const paintIcons = (root = document) => $$('[data-icon]', root).forEach((el) => { if (!el.firstChild) el.innerHTML = window.ICONS[el.dataset.icon] || ''; });

  const state = { data: null, view: 'projects', filter: { q: '', cat: '', platform: '' } };

  /* ---------- api ---------- */
  async function api(method, url, body) {
    try { return await window.LocalApi(method, url, body); }
    catch (e) {
      if (e.status === 401 && !url.endsWith('/login')) { showLogin(); }
      throw e;
    }
  }
  // Image paths are relative to the site root; the admin lives one folder down.
  const src = (u) => (!u ? '' : /^(https?:|data:|blob:)/.test(u) ? u : (window.IMG_CACHE[u] || '../' + u));
  async function refresh() { state.data = await api('GET', '/api/admin/data'); }

  let toastT;
  function toast(msg, isError) {
    const t = $('#toast');
    if (!isError && window.__lastCommit && Date.now() - window.__lastCommit < 4000) msg += ' — live on your website in about a minute';
    t.textContent = msg; t.className = 'toast' + (isError ? ' error' : ''); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), isError ? 6000 : 3600);
  }
  async function busy(btn, fn) {
    const old = btn && btn.innerHTML;
    if (btn) { btn.disabled = true; }
    try { return await fn(); }
    catch (e) { toast(e.message, true); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = old; paintIcons(btn); } }
  }

  /* ---------- auth ---------- */
  function showLogin() {
    $('#appView').hidden = true; $('#loginView').hidden = false;
    const c = window.GITHUB_CONFIG(), f = $('#loginForm');
    f.owner.value = c.owner; f.repo.value = c.repo; f.branch.value = c.branch || 'main';
    if (!c.owner || !c.repo) $('#advRepo').open = true;
    setTimeout(() => f.token.focus(), 50);
  }
  async function showApp() {
    $('#loginView').hidden = true; $('#appView').hidden = false;
    await refresh();
    render();
  }
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#loginError'); err.hidden = true;
    try {
      const f = e.target;
      await api('POST', '/api/login', { token: f.token.value, owner: f.owner.value, repo: f.repo.value, branch: f.branch.value });
      e.target.reset();
      await showApp();
    } catch (x) { err.textContent = x.message; err.hidden = false; }
  });
  $('#logoutBtn').addEventListener('click', async () => { await api('POST', '/api/logout').catch(() => {}); showLogin(); });

  /* ---------- navigation ---------- */
  const TITLES = { projects: 'Videos & projects', pages: 'Pages & accounts', categories: 'Categories', profile: 'Profile & contact', qr: 'QR code & wallpaper', settings: 'Backup & storage', help: 'How to use' };
  $('#sideNav').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    state.view = b.dataset.view;
    $('#sidebar').classList.remove('open');
    render();
  });
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

  function render() {
    $$('#sideNav button').forEach((b) => b.classList.toggle('active', b.dataset.view === state.view));
    $('#viewTitle').textContent = TITLES[state.view];
    $('#topbarActions').innerHTML = '';
    const v = $('#view');
    ({ projects: viewProjects, pages: viewPages, categories: viewCategories, profile: viewProfile, qr: viewQR, settings: viewSettings, help: viewHelp })[state.view](v);
    paintIcons();
  }

  /* ---------- modal ---------- */
  function openModal(title, html) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    $('#modal').hidden = false;
    paintIcons($('#modal'));
    return $('#modalBody');
  }
  function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }
  $$('#modal [data-close]').forEach((el) => el.addEventListener('click', closeModal));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  /* ---------- image upload (client-side resize) ---------- */
  function pickImage() {
    return new Promise((resolve) => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp';
      inp.onchange = () => resolve(inp.files[0] || null);
      inp.click();
    });
  }
  async function uploadImage(file, maxW = 1280) {
    if (!file) return null;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Please choose a JPG, PNG or WebP image.');
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read that image.')); i.src = url; });
    const scale = Math.min(1, maxW / img.naturalWidth);
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const dataUrl = c.toDataURL('image/jpeg', 0.86);
    return (await api('POST', '/api/admin/upload', { dataUrl })).url;
  }

  function detectPlatform(url) {
    try {
      const h = new URL(url).hostname.replace(/^www\.|^m\.|^web\./, '');
      if (/(^|\.)tiktok\.com$/.test(h)) return 'tiktok';
      if (/(^|\.)(facebook\.com|fb\.com|fb\.watch)$/.test(h)) return 'facebook';
      if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube';
      if (/(^|\.)instagram\.com$/.test(h)) return 'instagram';
      return 'other';
    } catch { return ''; }
  }

  /* =========================================================
     PROJECTS
     ========================================================= */
  function viewProjects(v) {
    const d = state.data, f = state.filter;
    $('#topbarActions').innerHTML = `<button class="btn btn-primary" id="addProject">${I('plus')}<span class="label">Add video</span></button>`;
    $('#addProject').onclick = () => projectForm();

    const samples = d.projects.filter((p) => p.is_sample).length;
    const list = d.projects.filter((p) =>
      (!f.cat || String(p.category_id) === f.cat || (f.cat === 'featured' && p.featured)) &&
      (!f.platform || p.platform === f.platform) &&
      (!f.q || [p.title, p.description, p.page_name].join(' ').toLowerCase().includes(f.q.toLowerCase())));

    v.innerHTML = `
      ${samples ? `<div class="notice"><span><b>${samples} sample project${samples > 1 ? 's' : ''}</b> are showing on your website. Edit them with real videos, or remove them all.</span>
        <button class="btn btn-sm" id="delSamples">${I('trash')} Delete all samples</button></div>` : ''}
      ${!d.settings.site_url ? `<div class="notice info"><span>Set your website address in <b>Profile &amp; contact</b> so your QR code always points to the right place.</span><button class="btn btn-sm" data-goto="profile">Set address</button></div>` : ''}
      <div class="stats">
        <div class="stat"><b>${d.projects.length}</b><span>Projects</span></div>
        <div class="stat"><b>${d.projects.filter((p) => p.featured).length}</b><span>Featured</span></div>
        <div class="stat"><b>${d.projects.filter((p) => p.platform === 'facebook').length}</b><span>Facebook</span></div>
        <div class="stat"><b>${d.projects.filter((p) => p.platform === 'tiktok').length}</b><span>TikTok</span></div>
      </div>
      <div class="toolbar">
        <input type="search" id="fq" placeholder="Search titles, pages…" value="${esc(f.q)}">
        <select id="fcat"><option value="">All categories</option><option value="featured"${f.cat === 'featured' ? ' selected' : ''}>★ Featured projects</option>
          ${d.categories.map((c) => `<option value="${c.id}"${String(c.id) === f.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select id="fplat"><option value="">All platforms</option>${Object.keys(PL).map((k) => `<option value="${k}"${f.platform === k ? ' selected' : ''}>${PL[k]}</option>`).join('')}</select>
      </div>
      <div class="list" id="plist">
        ${list.length ? list.map(projectRow).join('') : `<div class="empty-box">${d.projects.length ? 'No projects match these filters.' : 'No projects yet. Click <b>Add video</b> to add your first one.'}</div>`}
      </div>`;

    const go = $('[data-goto]', v); if (go) go.onclick = () => { state.view = go.dataset.goto; render(); };
    const ds = $('#delSamples'); if (ds) ds.onclick = () => {
      if (!confirm('Delete all sample projects? Your own projects are not affected.')) return;
      busy(ds, async () => { await api('POST', '/api/admin/projects/delete-samples', {}); await refresh(); render(); toast('Samples removed'); });
    };
    let t;
    $('#fq').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { f.q = e.target.value; viewProjects(v); paintIcons(); const q = $('#fq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250); };
    $('#fcat').onchange = (e) => { f.cat = e.target.value; render(); };
    $('#fplat').onchange = (e) => { f.platform = e.target.value; render(); };

    $('#plist').onclick = async (e) => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const p = d.projects.find((x) => x.id === Number(b.dataset.id));
      if (b.dataset.act === 'edit') return projectForm(p);
      if (b.dataset.act === 'delete') {
        if (!confirm(`Delete “${p.title}”? This removes it from your portfolio (the original video on ${PL[p.platform]} is not affected).`)) return;
        return busy(b, async () => { await api('DELETE', `/api/admin/projects/${p.id}`); await refresh(); render(); toast('Project deleted'); });
      }
      if (b.dataset.act === 'feature' || b.dataset.act === 'publish') {
        const body = { ...p, featured: b.dataset.act === 'feature' ? !p.featured : !!p.featured, published: b.dataset.act === 'publish' ? !p.published : !!p.published };
        return busy(b, async () => { await api('PUT', `/api/admin/projects/${p.id}`, body); await refresh(); render(); });
      }
    };
  }

  function projectRow(p) {
    const plat = PL[p.platform] ? p.platform : 'other';
    return `<div class="item${p.published ? '' : ' unpublished'}">
      <div class="item-thumb">${p.thumbnail ? `<img src="${esc(src(p.thumbnail))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : I('film')}</div>
      <div class="item-main">
        <b>${esc(p.title)}</b>
        <div class="item-meta">
          <span class="platform-tag ${plat}">${I(plat)} ${PL[plat]}</span>
          ${p.page_name ? `<span>${esc(p.page_name)}</span><span class="owner-tag ${esc(p.page_owner_type)}">${esc(OL[p.page_owner_type] || '')}</span>` : '<span class="owner-tag">No page selected</span>'}
          <span>· ${esc(p.category_name || 'No category')}</span>
          ${p.is_sample ? '<span class="owner-tag" style="background:rgba(255,192,77,.2);color:#ffe2a8">Sample</span>' : ''}
          ${p.published ? '' : '<span class="owner-tag">Hidden</span>'}
        </div>
        <div class="item-meta"><a href="${esc(p.video_url)}" target="_blank" rel="noopener noreferrer">${esc(p.video_url)}</a></div>
      </div>
      <div class="item-actions">
        <button class="icon-btn${p.featured ? ' on' : ''}" data-act="feature" data-id="${p.id}" title="${p.featured ? 'Remove from featured' : 'Mark as featured'}">${I('star')}</button>
        <button class="icon-btn" data-act="publish" data-id="${p.id}" title="${p.published ? 'Hide from website' : 'Show on website'}">${I('eye')}</button>
        <button class="icon-btn" data-act="edit" data-id="${p.id}" title="Edit">${I('edit')}</button>
        <button class="icon-btn danger" data-act="delete" data-id="${p.id}" title="Delete">${I('trash')}</button>
      </div>
    </div>`;
  }

  function pageOptions(platform, selected) {
    const d = state.data;
    const match = d.pages.filter((p) => !platform || p.platform === platform);
    const other = d.pages.filter((p) => platform && p.platform !== platform);
    const opt = (p) => `<option value="${p.id}"${String(p.id) === String(selected) ? ' selected' : ''}>${esc(p.name)} — ${OL[p.owner_type] || ''}</option>`;
    return `<option value="">— Select the page/account it was published on —</option>
      ${match.length ? `<optgroup label="${platform ? PL[platform] + ' pages' : 'All pages'}">${match.map(opt).join('')}</optgroup>` : ''}
      ${other.length ? `<optgroup label="Other platforms">${other.map(opt).join('')}</optgroup>` : ''}
      <option value="__new">＋ Add a new page / account…</option>`;
  }

  function projectForm(p) {
    const d = state.data;
    const isNew = !p;
    p = p || { title: '', description: '', video_url: '', platform: '', page_id: '', category_id: d.categories[0] && d.categories[0].id, thumbnail: '', featured: 0, published: 1, published_on: '', sort: 0 };
    const body = openModal(isNew ? 'Add a video' : 'Edit project', `
      <form id="pform" novalidate>
        <label class="field"><span>Video link</span>
          <input name="video_url" type="url" required placeholder="Paste a TikTok or Facebook video link" value="${esc(p.video_url)}">
          <small>Copy the link from the video's Share button on TikTok or Facebook. Visitors will be sent to this exact link.</small></label>
        <div class="form-grid">
          <label class="field"><span>Platform</span>
            <select name="platform">${Object.keys(PL).map((k) => `<option value="${k}"${p.platform === k ? ' selected' : ''}>${PL[k]}</option>`).join('')}</select></label>
          <label class="field"><span>Published on page / account</span>
            <select name="page_id" id="pageSel">${pageOptions(p.platform || 'facebook', p.page_id)}</select></label>
        </div>
        <div class="panel" id="newPage" hidden style="margin:0">
          <h2>New page / account</h2><p class="hint">e.g. “Puntland State University”, your personal page, or a partner's TikTok.</p>
          <div class="form-grid">
            <label class="field"><span>Page name</span><input name="np_name" placeholder="Page or account name"></label>
            <label class="field"><span>Type</span><select name="np_owner"><option value="personal">My personal page</option><option value="official">Official page (e.g. university)</option><option value="partner">Partner / other page</option></select></label>
            <label class="field full"><span>Page link (optional)</span><input name="np_url" type="url" placeholder="https://www.facebook.com/…"></label>
          </div>
        </div>
        <label class="field"><span>Title</span><input name="title" required maxlength="150" value="${esc(p.title)}" placeholder="e.g. PSU Graduation Ceremony 2025"></label>
        <label class="field"><span>Short description</span><textarea name="description" maxlength="600" placeholder="One or two sentences about the video and your role">${esc(p.description)}</textarea><span class="counter" id="dcount"></span></label>
        <div class="form-grid">
          <label class="field"><span>Category</span>
            <select name="category_id">${d.categories.map((c) => `<option value="${c.id}"${String(c.id) === String(p.category_id) ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label class="field"><span>Date published (optional)</span><input name="published_on" type="date" value="${esc(p.published_on)}"></label>
        </div>
        <div class="field"><span>Thumbnail</span>
          <div class="thumb-picker">
            <div class="thumb-preview" id="thumbPrev"></div>
            <div class="thumb-actions">
              <button type="button" class="btn btn-sm" id="upThumb">${I('image')} Upload image</button>
              <button type="button" class="btn btn-sm" id="autoThumb">${I('wand')} Get thumbnail from link</button>
              <button type="button" class="btn btn-sm btn-ghost" id="rmThumb">Remove</button>
              <small style="color:var(--dim)">TikTok thumbnails can be fetched automatically. For Facebook, take a screenshot of the video and upload it.</small>
            </div>
          </div>
        </div>
        <div class="form-grid">
          <label class="check"><input type="checkbox" name="featured"${p.featured ? ' checked' : ''}> ★ Featured project</label>
          <label class="check"><input type="checkbox" name="published"${p.published ? ' checked' : ''}> Show on website</label>
          <label class="field"><span>Sort order</span><input name="sort" type="number" value="${Number(p.sort) || 0}"><small>Lower numbers appear first.</small></label>
        </div>
        <p class="form-error" id="pErr" hidden></p>
        <div class="modal-foot">
          <button type="button" class="btn btn-ghost" data-cancel>Cancel</button>
          <button type="submit" class="btn btn-primary" id="pSave">${isNew ? 'Add to portfolio' : 'Save changes'}</button>
        </div>
      </form>`);

    const f = $('#pform', body);
    let thumb = p.thumbnail || '';
    let platformTouched = !isNew;
    const drawThumb = () => { $('#thumbPrev').innerHTML = thumb ? `<img src="${esc(src(thumb))}" alt="" referrerpolicy="no-referrer">` : 'No thumbnail yet<br>(a styled placeholder will be shown)'; };
    drawThumb();
    const dc = () => ($('#dcount').textContent = `${f.description.value.length}/600`); dc();
    f.description.oninput = dc;
    $('[data-cancel]', body).onclick = closeModal;

    const syncPages = () => {
      const cur = f.page_id.value;
      f.page_id.innerHTML = pageOptions(f.platform.value, cur === '__new' ? '' : cur);
      if (cur === '__new') f.page_id.value = '__new';
      $('#newPage').hidden = f.page_id.value !== '__new';
    };
    if (isNew) { f.platform.value = 'facebook'; syncPages(); }
    f.video_url.addEventListener('input', () => {
      const pl = detectPlatform(f.video_url.value.trim());
      if (pl && !platformTouched) { f.platform.value = pl; syncPages(); }
    });
    f.platform.onchange = () => { platformTouched = true; syncPages(); };
    f.page_id.onchange = () => { $('#newPage').hidden = f.page_id.value !== '__new'; if (f.page_id.value === '__new') f.np_name.focus(); };

    $('#upThumb').onclick = (e) => busy(e.currentTarget, async () => {
      const file = await pickImage(); if (!file) return;
      thumb = await uploadImage(file); drawThumb(); toast('Thumbnail uploaded');
    });
    $('#rmThumb').onclick = () => { thumb = ''; drawThumb(); };
    $('#autoThumb').onclick = (e) => busy(e.currentTarget, async () => {
      if (!f.video_url.value.trim()) throw new Error('Paste the video link first.');
      const r = await api('POST', '/api/admin/auto-thumbnail', { url: f.video_url.value.trim() });
      thumb = r.thumbnail; drawThumb();
      if (!f.title.value && r.title) f.title.value = r.title.slice(0, 150);
      if (r.author && !f.page_id.value) {
        const existing = state.data.pages.find((pg) => pg.platform === r.platform && pg.name.toLowerCase() === r.author.toLowerCase());
        if (existing) f.page_id.value = existing.id;
        else { f.page_id.value = '__new'; $('#newPage').hidden = false; f.np_name.value = r.author; f.np_url.value = r.authorUrl || ''; }
      }
      toast('Thumbnail fetched');
    });

    f.onsubmit = (e) => {
      e.preventDefault();
      const err = $('#pErr'); err.hidden = true;
      busy($('#pSave'), async () => {
        try {
          let pageId = f.page_id.value;
          if (pageId === '__new') {
            if (!f.np_name.value.trim()) throw new Error('Enter a name for the new page/account, or pick an existing one.');
            const pg = await api('POST', '/api/admin/pages', { name: f.np_name.value, platform: f.platform.value, url: f.np_url.value, owner_type: f.np_owner.value });
            pageId = pg.id;
            await refresh();
            f.page_id.innerHTML = pageOptions(f.platform.value, pg.id);
            $('#newPage').hidden = true;
          }
          const payload = {
            video_url: f.video_url.value.trim(), platform: f.platform.value, page_id: pageId || null,
            title: f.title.value, description: f.description.value, category_id: f.category_id.value || null,
            published_on: f.published_on.value, thumbnail: thumb, featured: f.featured.checked, published: f.published.checked, sort: f.sort.value,
          };
          if (isNew) await api('POST', '/api/admin/projects', payload);
          else await api('PUT', `/api/admin/projects/${p.id}`, payload);
          await refresh(); closeModal(); render();
          toast(isNew ? 'Added to your portfolio' : 'Changes saved');
        } catch (x) { err.textContent = x.message; err.hidden = false; await refresh().catch(() => {}); }
      });
    };
    setTimeout(() => (isNew ? f.video_url : f.title).focus(), 60);
  }

  /* =========================================================
     PAGES / ACCOUNTS
     ========================================================= */
  function viewPages(v) {
    const d = state.data;
    $('#topbarActions').innerHTML = `<button class="btn btn-primary" id="addPage">${I('plus')}<span class="label">Add page / account</span></button>`;
    $('#addPage').onclick = () => pageForm();
    v.innerHTML = `
      <div class="notice info"><span>List every Facebook page and TikTok account where your videos are published — your own pages, the official Puntland State University page, and any partner pages. Each video is linked to one of these.</span></div>
      <div class="list" id="pglist">${d.pages.length ? d.pages.map((pg) => `
        <div class="item" style="grid-template-columns:56px 1fr auto">
          <div class="item-thumb" style="width:56px;aspect-ratio:1;font-size:24px">${I(PL[pg.platform] ? pg.platform : 'other')}</div>
          <div class="item-main"><b>${esc(pg.name)}</b>
            <div class="item-meta"><span class="platform-tag ${esc(pg.platform)}">${PL[pg.platform] || 'Web'}</span><span class="owner-tag ${esc(pg.owner_type)}">${OL[pg.owner_type]}</span>
            <span>${pg.project_count} video${pg.project_count === 1 ? '' : 's'}</span>
            ${pg.url ? `<a href="${esc(pg.url)}" target="_blank" rel="noopener noreferrer">${esc(pg.url)}</a>` : '<span style="color:var(--amber)">No link yet</span>'}</div></div>
          <div class="item-actions">
            <button class="icon-btn" data-act="edit" data-id="${pg.id}" title="Edit">${I('edit')}</button>
            <button class="icon-btn danger" data-act="delete" data-id="${pg.id}" title="Delete">${I('trash')}</button>
          </div>
        </div>`).join('') : '<div class="empty-box">No pages yet.</div>'}</div>`;
    $('#pglist').onclick = (e) => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const pg = d.pages.find((x) => x.id === Number(b.dataset.id));
      if (b.dataset.act === 'edit') return pageForm(pg);
      const msg = pg.project_count ? `Delete “${pg.name}”? ${pg.project_count} video(s) are linked to it — they will stay, but show no page until you pick a new one.` : `Delete “${pg.name}”?`;
      if (confirm(msg)) busy(b, async () => { await api('DELETE', `/api/admin/pages/${pg.id}`); await refresh(); render(); toast('Page deleted'); });
    };
  }

  function pageForm(pg) {
    const isNew = !pg;
    pg = pg || { name: '', platform: 'facebook', url: '', owner_type: 'personal', sort: 0 };
    const body = openModal(isNew ? 'Add page / account' : 'Edit page / account', `
      <form id="pgform">
        <label class="field"><span>Page or account name</span><input name="name" required maxlength="120" value="${esc(pg.name)}" placeholder="e.g. Puntland State University"></label>
        <div class="form-grid">
          <label class="field"><span>Platform</span><select name="platform">${Object.keys(PL).map((k) => `<option value="${k}"${pg.platform === k ? ' selected' : ''}>${PL[k]}</option>`).join('')}</select></label>
          <label class="field"><span>Type</span><select name="owner_type">
            <option value="personal"${pg.owner_type === 'personal' ? ' selected' : ''}>My personal page</option>
            <option value="official"${pg.owner_type === 'official' ? ' selected' : ''}>Official page (e.g. university)</option>
            <option value="partner"${pg.owner_type === 'partner' ? ' selected' : ''}>Partner / other page</option></select></label>
        </div>
        <label class="field"><span>Page link</span><input name="url" type="url" value="${esc(pg.url)}" placeholder="https://www.facebook.com/… or https://www.tiktok.com/@…"><small>Shown on your website as a “visit page” link.</small></label>
        <label class="field"><span>Sort order</span><input name="sort" type="number" value="${Number(pg.sort) || 0}"></label>
        <p class="form-error" id="pgErr" hidden></p>
        <div class="modal-foot"><button type="button" class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" id="pgSave">Save</button></div>
      </form>`);
    $('[data-cancel]', body).onclick = closeModal;
    $('#pgform').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target, err = $('#pgErr'); err.hidden = true;
      busy($('#pgSave'), async () => {
        try {
          const payload = { name: f.name.value, platform: f.platform.value, owner_type: f.owner_type.value, url: f.url.value.trim(), sort: f.sort.value };
          if (isNew) await api('POST', '/api/admin/pages', payload); else await api('PUT', `/api/admin/pages/${pg.id}`, payload);
          await refresh(); closeModal(); render(); toast('Page saved');
        } catch (x) { err.textContent = x.message; err.hidden = false; }
      });
    };
  }

  /* =========================================================
     CATEGORIES
     ========================================================= */
  function viewCategories(v) {
    const d = state.data;
    const counts = {}; d.projects.forEach((p) => { counts[p.category_id] = (counts[p.category_id] || 0) + 1; });
    v.innerHTML = `
      <div class="panel"><h2>Your categories</h2>
        <p class="hint">“Featured Projects” is automatic: tick ★ Featured on any video to include it there and in the spotlight at the top of your site.</p>
        ${d.categories.map((c) => `<form class="cat-row" data-id="${c.id}">
          <label class="field"><span>Name · ${counts[c.id] || 0} video${counts[c.id] === 1 ? '' : 's'}</span><input name="name" value="${esc(c.name)}" required maxlength="80"></label>
          <label class="field"><span>Description</span><input name="description" value="${esc(c.description)}" maxlength="300"></label>
          <label class="field"><span>Order</span><input name="sort" type="number" value="${c.sort}"></label>
          <div class="row"><button class="btn btn-sm">Save</button><button type="button" class="icon-btn danger" data-del title="Delete">${I('trash')}</button></div>
        </form>`).join('')}
      </div>
      <form class="panel" id="newCat"><h2>Add a category</h2>
        <div class="form-grid"><label class="field"><span>Name</span><input name="name" required maxlength="80"></label>
        <label class="field"><span>Description</span><input name="description" maxlength="300"></label></div>
        <div class="row end" style="margin-top:14px"><button class="btn btn-primary">${I('plus')} Add category</button></div>
      </form>`;
    $$('.cat-row', v).forEach((f) => {
      f.onsubmit = (e) => { e.preventDefault(); busy($('button', f), async () => {
        await api('PUT', `/api/admin/categories/${f.dataset.id}`, { name: f.name.value, description: f.description.value, sort: f.sort.value });
        await refresh(); render(); toast('Category saved'); }); };
      $('[data-del]', f).onclick = (e) => {
        if (!confirm('Delete this category? Videos in it will stay but have no category.')) return;
        busy(e.currentTarget, async () => { await api('DELETE', `/api/admin/categories/${f.dataset.id}`); await refresh(); render(); toast('Category deleted'); });
      };
    });
    $('#newCat').onsubmit = (e) => { e.preventDefault(); const f = e.target; busy($('button', f), async () => {
      await api('POST', '/api/admin/categories', { name: f.name.value, description: f.description.value }); await refresh(); render(); toast('Category added'); }); };
  }

  /* =========================================================
     PROFILE
     ========================================================= */
  function viewProfile(v) {
    const s = state.data.settings, so = s.socials || {};
    v.innerHTML = `
      <form id="profForm">
        <div class="panel"><h2>Identity</h2><p class="hint">Shown at the top of your website.</p>
          <div class="row" style="align-items:flex-start;gap:20px;margin-bottom:18px">
            <div class="portrait-preview" id="porPrev"><img src="${esc(src(s.portrait))}" alt=""></div>
            <div class="thumb-actions"><button type="button" class="btn btn-sm" id="upPortrait">${I('image')} Change portrait</button>
              <small style="color:var(--dim)">A vertical photo works best (about 4:5).</small></div>
          </div>
          <div class="form-grid">
            <label class="field"><span>Full name</span><input name="name" required value="${esc(s.name)}"></label>
            <label class="field"><span>Location</span><input name="location" value="${esc(s.location)}"></label>
            <label class="field full"><span>Professional titles <small>(one per line)</small></span><textarea name="titles" rows="4">${esc((s.titles || []).join('\n'))}</textarea></label>
            <label class="field full"><span>Short intro (hero tagline)</span><textarea name="tagline" rows="2" maxlength="300">${esc(s.tagline)}</textarea></label>
          </div>
        </div>
        <div class="panel"><h2>About me</h2><p class="hint">Leave an empty line between paragraphs.</p>
          <label class="field"><textarea name="bio" rows="7" maxlength="3000">${esc(s.bio)}</textarea></label>
          <label class="field" style="margin-top:16px"><span>Services / what I do <small>(one per line)</small></span><textarea name="services" rows="6">${esc((s.services || []).join('\n'))}</textarea></label>
        </div>
        <div class="panel"><h2>Contact</h2>
          <div class="form-grid">
            <label class="field"><span>Email</span><input name="email" type="email" value="${esc(s.email)}"></label>
            <label class="field"><span>Phone</span><input name="phone" value="${esc(s.phone)}" placeholder="+252 …"></label>
            <label class="field"><span>WhatsApp number</span><input name="whatsapp" value="${esc(s.whatsapp)}" placeholder="+252 …"><small>International format, e.g. +25290xxxxxxx</small></label>
            <label class="field"><span>Website address (for QR code)</span><input name="site_url" type="url" value="${esc(s.site_url)}" placeholder="https://yourname.com"><small>Your QR code opens this address. Use your own domain so it never changes.</small></label>
          </div>
        </div>
        <div class="panel"><h2>Social media links</h2>
          <div class="form-grid">
            ${['facebook', 'tiktok', 'instagram', 'youtube', 'linkedin'].map((k) => `<label class="field"><span>${PL[k] || 'LinkedIn'}</span><input name="soc_${k}" type="url" value="${esc(so[k] || '')}" placeholder="https://…"></label>`).join('')}
          </div>
        </div>
        <p class="form-error" id="profErr" hidden></p>
        <div class="row end"><button class="btn btn-primary" id="profSave">Save profile</button></div>
      </form>`;
    let portrait = s.portrait;
    $('#upPortrait').onclick = (e) => busy(e.currentTarget, async () => {
      const file = await pickImage(); if (!file) return;
      portrait = await uploadImage(file, 1400);
      $('#porPrev').innerHTML = `<img src="${esc(src(portrait))}" alt="">`;
      toast('Portrait uploaded — click Save profile');
    });
    $('#profForm').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target, err = $('#profErr'); err.hidden = true;
      busy($('#profSave'), async () => {
        try {
          const socials = {}; ['facebook', 'tiktok', 'instagram', 'youtube', 'linkedin'].forEach((k) => (socials[k] = f[`soc_${k}`].value.trim()));
          await api('PUT', '/api/admin/settings', {
            name: f.name.value, location: f.location.value, titles: f.titles.value, tagline: f.tagline.value, bio: f.bio.value,
            services: f.services.value, email: f.email.value.trim(), phone: f.phone.value, whatsapp: f.whatsapp.value, site_url: f.site_url.value.trim(),
            socials, portrait,
          });
          await refresh(); toast('Profile saved');
        } catch (x) { err.textContent = x.message; err.hidden = false; }
      });
    };
  }

  /* =========================================================
     QR CODE & WALLPAPER
     ========================================================= */
  const WALL_FORMATS = {
    laptop: { w: 1920, h: 1080, label: 'Laptop lock screen — 1920 × 1080' },
    laptop2k: { w: 2560, h: 1440, label: 'Laptop lock screen — 2560 × 1440' },
    phone: { w: 1080, h: 1920, label: 'Phone wallpaper / story — 1080 × 1920' },
    post: { w: 1080, h: 1080, label: 'Social media post — 1080 × 1080' },
    card: { w: 1050, h: 600, label: 'Business card — 3.5 × 2 in @ 300 dpi' },
    poster: { w: 2480, h: 3508, label: 'A4 poster — 300 dpi' },
  };
  function siteUrl() { return (state.data.settings.site_url || location.origin + location.pathname.replace(/admin\/.*$/, '')).replace(/#.*$/, ''); }
  function qrTarget() { return siteUrl() + '#videos'; } // scanning goes straight to the videos

  function viewQR(v) {
    const target = qrTarget(), s = state.data.settings;
    v.innerHTML = `
      ${!s.site_url ? `<div class="notice"><span>No website address set yet — the QR code currently points to <b>${esc(target)}</b>. Once your site is online with its final address, set it in <b>Profile &amp; contact</b>.</span><button class="btn btn-sm" data-goto="profile">Set address</button></div>` : ''}
      <div class="panel"><h2>Your portfolio QR code</h2>
        <p class="hint">Scanning this opens your website instantly. It encodes your website address directly, so it keeps working for as long as that address is yours.</p>
        <div class="qr-layout">
          <div><div class="qr-preview" id="qrPrev"></div><p class="qr-target" style="margin-top:10px">${esc(target)}</p></div>
          <div style="display:flex;flex-direction:column;gap:16px">
            <div class="form-grid">
              <label class="field"><span>Code colour</span><input type="color" id="qrDark" value="#05070d"></label>
              <label class="field"><span>Background</span><input type="color" id="qrLight" value="#ffffff"></label>
              <label class="field"><span>Error correction</span><select id="qrEcc"><option value="M">Standard (M)</option><option value="Q" selected>High (Q) — recommended</option><option value="H">Maximum (H) — for print</option></select></label>
              <label class="field"><span>PNG size</span><select id="qrSize"><option value="512">512 px</option><option value="1024" selected>1024 px</option><option value="2048">2048 px</option><option value="4096">4096 px (posters)</option></select></label>
            </div>
            <div class="row">
              <button class="btn btn-primary" id="dlPng">${I('download')} Download PNG</button>
              <button class="btn" id="dlSvg">${I('download')} Download SVG</button>
            </div>
            <small style="color:var(--dim)">Tip: keep dark code on a light background, with a white margin around it. SVG stays sharp at any size — best for business cards and posters.</small>
          </div>
        </div>
      </div>
      <div class="panel"><h2>Ready-made designs with your QR code</h2>
        <p class="hint">Generate a lock-screen wallpaper, business card or social post with your portrait, name, titles and QR code.</p>
        <div class="form-grid" style="margin-bottom:16px">
          <label class="field"><span>Format</span><select id="wallFmt">${Object.entries(WALL_FORMATS).map(([k, f]) => `<option value="${k}">${f.label}</option>`).join('')}</select></label>
          <label class="field"><span>Call to action</span><input id="wallCta" value="Scan to watch my work" maxlength="40"></label>
        </div>
        <div class="wall-wrap" id="wallWrap"><canvas class="wall-canvas" id="wallCanvas"></canvas></div>
        <div class="row" style="margin-top:16px"><button class="btn btn-primary" id="dlWall">${I('download')} Download design (PNG)</button></div>
      </div>`;
    const go = $('[data-goto]', v); if (go) go.onclick = () => { state.view = 'profile'; render(); };
    const opts = () => ({ ecc: $('#qrEcc').value, dark: $('#qrDark').value, light: $('#qrLight').value });
    const drawPrev = () => { $('#qrPrev').innerHTML = window.QR.toSVG(target, { ...opts(), border: 3 }); $('#qrPrev').style.background = opts().light; };
    ['qrDark', 'qrLight', 'qrEcc'].forEach((id) => ($('#' + id).oninput = drawPrev));
    drawPrev();
    $('#dlSvg').onclick = () => download(new Blob([window.QR.toSVG(target, opts())], { type: 'image/svg+xml' }), 'portfolio-qr.svg');
    $('#dlPng').onclick = () => {
      const size = Number($('#qrSize').value), c = document.createElement('canvas');
      c.width = c.height = size;
      window.QR.drawToContext(c.getContext('2d'), target, 0, 0, size, opts());
      c.toBlob((b) => download(b, 'portfolio-qr.png'), 'image/png');
    };
    const redraw = () => drawWallpaper($('#wallCanvas'), $('#wallFmt').value, $('#wallCta').value).catch((e) => toast(e.message, true));
    $('#wallFmt').onchange = redraw;
    let t; $('#wallCta').oninput = () => { clearTimeout(t); t = setTimeout(redraw, 200); };
    redraw();
    $('#dlWall').onclick = () => {
      try { $('#wallCanvas').toBlob((b) => download(b, `portfolio-${$('#wallFmt').value}.png`), 'image/png'); }
      catch { toast('Could not export — re-upload your portrait in Profile and try again.', true); }
    };
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function loadImg(src) {
    return new Promise((res) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  }
  function cover(ctx, img, x, y, w, h, fx = 0.5, fy = 0.25) {
    const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / r, sh = h / r;
    const sx = (img.naturalWidth - sw) * fx, sy = (img.naturalHeight - sh) * fy;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fitText(ctx, text, maxW, size, font) {
    let s = size; ctx.font = `${s}px ${font}`;
    while (ctx.measureText(text).width > maxW && s > 10) { s -= 2; ctx.font = `${s}px ${font}`; }
    return s;
  }

  async function drawWallpaper(canvas, fmtKey, cta) {
    const fmt = WALL_FORMATS[fmtKey], W = fmt.w, H = fmt.h, s = state.data.settings;
    canvas.width = W; canvas.height = H;
    $('#wallWrap').classList.toggle('portrait', H > W);
    await Promise.all([document.fonts.load('400 100px "Bebas Neue"'), document.fonts.load('700 40px Manrope'), document.fonts.load('500 30px "JetBrains Mono"')]).catch(() => {});
    const ctx = canvas.getContext('2d');
    const DISPLAY = '"Bebas Neue", Impact, sans-serif', BODY = 'Manrope, sans-serif', MONO = '"JetBrains Mono", monospace';
    const u = Math.min(W, H) / 100; // unit
    const target = qrTarget(), short = siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');
    const titles = (s.titles || []).join('  ·  ');
    const portrait = fmtKey === 'card' ? null : await loadImg(src(s.portrait));

    // background
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#04060b'); g.addColorStop(0.55, '#0a1530'); g.addColorStop(1, '#05070d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, Math.max(W, H) * 0.6);
    rg.addColorStop(0, 'rgba(47,123,255,.35)'); rg.addColorStop(1, 'rgba(47,123,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

    const qrBlock = (x, y, size) => {
      ctx.fillStyle = '#fff'; roundRect(ctx, x, y, size, size, size * 0.06); ctx.fill();
      window.QR.drawToContext(ctx, target, x + size * 0.04, y + size * 0.04, size * 0.92, { ecc: 'Q', border: 1, dark: '#05070d', light: '#ffffff' });
    };
    const nameBlock = (x, y, maxW, size, align = 'left') => {
      ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#f5f7fc';
      const name = String(s.name).toUpperCase();
      const fs = fitText(ctx, name, maxW, size, DISPLAY);
      ctx.fillText(name, x, y);
      return fs;
    };

    if (fmtKey === 'card') {
      ctx.fillStyle = '#2f7bff'; ctx.fillRect(0, 0, u * 1.6, H);
      const pad = u * 9;
      ctx.fillStyle = '#5c9dff'; ctx.font = `500 ${u * 3.6}px ${MONO}`; ctx.textAlign = 'left';
      ctx.fillText('VIDEO PORTFOLIO', pad, pad + u * 2);
      const fs = nameBlock(pad, pad + u * 20, W * 0.56, u * 15);
      ctx.fillStyle = '#9aa6c2'; ctx.font = `600 ${u * 4}px ${BODY}`;
      (s.titles || []).slice(0, 3).forEach((t, i) => ctx.fillText(t, pad, pad + u * 20 + fs * 0.1 + u * 8 + i * u * 6));
      ctx.fillStyle = '#f5f7fc'; ctx.font = `600 ${u * 3.8}px ${BODY}`;
      [s.email, s.phone || s.whatsapp, short].filter(Boolean).forEach((t, i, arr) => ctx.fillText(t, pad, H - pad + u * 2 - (arr.length - 1 - i) * u * 6.2));
      const qs = H * 0.52; qrBlock(W - pad - qs, (H - qs) / 2 - u * 3, qs);
      ctx.textAlign = 'center'; ctx.fillStyle = '#9aa6c2'; ctx.font = `600 ${u * 3.4}px ${BODY}`;
      ctx.fillText(cta, W - pad - qs / 2, (H + qs) / 2 + u * 4);
      return;
    }

    if (W > H) { // landscape (laptop)
      if (portrait) {
        const px = W * 0.4;
        cover(ctx, portrait, px, 0, W - px, H, 0.5, 0.15);
        const fade = ctx.createLinearGradient(0, 0, W, 0);
        fade.addColorStop(0, 'rgba(5,9,22,1)'); fade.addColorStop(0.42, 'rgba(5,9,22,1)');
        fade.addColorStop(0.56, 'rgba(5,9,22,.55)'); fade.addColorStop(0.7, 'rgba(5,9,22,0)');
        ctx.fillStyle = fade; ctx.fillRect(0, 0, W, H);
        const glow = ctx.createRadialGradient(W * 0.15, H * 0.3, 0, W * 0.15, H * 0.3, W * 0.45);
        glow.addColorStop(0, 'rgba(47,123,255,.22)'); glow.addColorStop(1, 'rgba(47,123,255,0)');
        ctx.fillStyle = glow; ctx.fillRect(0, 0, W * 0.7, H);
        const bf = ctx.createLinearGradient(0, H * 0.7, 0, H);
        bf.addColorStop(0, 'rgba(4,6,11,0)'); bf.addColorStop(1, 'rgba(4,6,11,.6)');
        ctx.fillStyle = bf; ctx.fillRect(0, H * 0.7, W, H * 0.3);
      }
      const x = W * 0.07;
      ctx.textAlign = 'left'; ctx.fillStyle = '#5c9dff'; ctx.font = `500 ${u * 2.1}px ${MONO}`;
      ctx.fillText('● REC   VIDEO PORTFOLIO', x, H * 0.34);
      nameBlock(x, H * 0.34 + u * 11, W * 0.5, u * 11);
      const ts = fitText(ctx, titles, W * 0.48, u * 2.9, BODY);
      ctx.fillStyle = '#c6cee2'; ctx.font = `600 ${ts}px ${BODY}`;
      ctx.fillText(titles, x, H * 0.34 + u * 17);
      const qs = H * 0.22, qy = H * 0.56;
      qrBlock(x, qy, qs);
      ctx.fillStyle = '#f5f7fc'; ctx.font = `700 ${u * 3.2}px ${BODY}`; ctx.fillText(cta, x + qs + u * 4, qy + qs * 0.42);
      ctx.fillStyle = '#5c9dff'; ctx.font = `500 ${u * 2.2}px ${MONO}`; ctx.fillText(short, x + qs + u * 4, qy + qs * 0.42 + u * 5);
      return;
    }

    // portrait-oriented & square: phone, post, poster — laid out from the bottom up
    const square = W === H;
    const pad = W * 0.08, x = pad;
    const qs = square ? W * 0.2 : W * 0.26;
    const qy = H - pad - qs;
    const titlesY = qy - u * 5;
    const nameY = titlesY - u * 7;
    const kickerY = nameY - u * 15;
    if (portrait) {
      const ph = square ? H : Math.max(H * 0.62, kickerY + u * 6);
      cover(ctx, portrait, 0, 0, W, ph, 0.5, 0.2);
      const fs0 = square ? H * 0.22 : ph * 0.5, fe = square ? kickerY + u * 2 : ph;
      const fade = ctx.createLinearGradient(0, fs0, 0, fe);
      fade.addColorStop(0, 'rgba(5,9,20,0)'); fade.addColorStop(1, 'rgba(5,9,20,1)');
      ctx.fillStyle = fade; ctx.fillRect(0, fs0, W, fe - fs0 + 1);
      ctx.fillStyle = 'rgba(5,9,20,1)'; ctx.fillRect(0, fe, W, H - fe);
    }
    ctx.textAlign = 'left'; ctx.fillStyle = '#5c9dff'; ctx.font = `500 ${u * 3}px ${MONO}`;
    ctx.fillText('● VIDEO PORTFOLIO', x, kickerY);
    nameBlock(x, nameY, W - pad * 2, u * 15);
    const line = square ? (s.titles || []).slice(0, 2).join('  ·  ') : (s.titles || []).join(' · ');
    const lts = fitText(ctx, line, W - pad * 2, u * 3.6, BODY);
    ctx.fillStyle = '#c6cee2'; ctx.font = `600 ${lts}px ${BODY}`;
    ctx.fillText(line, x, titlesY);
    qrBlock(x, qy, qs);
    const tx = x + qs + u * 4;
    ctx.fillStyle = '#f5f7fc'; ctx.font = `700 ${u * 4}px ${BODY}`; ctx.fillText(cta, tx, qy + qs * 0.45);
    ctx.fillStyle = '#5c9dff'; ctx.font = `500 ${u * 2.6}px ${MONO}`; ctx.fillText(short, tx, qy + qs * 0.45 + u * 5.5);
  }

  /* =========================================================
     BACKUP & SECURITY
     ========================================================= */
  function viewSettings(v) {
    const c = window.GITHUB_CONFIG();
    v.innerHTML = `
      <div class="panel"><h2>Where your content is stored</h2>
        <p class="hint">Everything is saved in your GitHub repository <b>${esc(c.owner)}/${esc(c.repo)}</b>: the content in <code>data/site.json</code> and images in <code>uploads/</code>. GitHub keeps every earlier version, so you can always go back. Changes appear on your website about a minute after you save.</p>
        <div class="row"><a class="btn" href="https://github.com/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/commits" target="_blank" rel="noopener">View change history on GitHub</a></div></div>
      <div class="panel"><h2>Backup</h2><p class="hint">Download all your projects, pages, categories and profile as one file and keep a copy somewhere safe.</p>
        <div class="row"><button class="btn btn-primary" id="exportBtn">${I('download')} Download backup</button>
        <button class="btn" id="importBtn">Restore from backup…</button></div></div>
      <div class="panel"><h2>This device</h2><p class="hint">Your GitHub token is stored only in this browser. Sign out on shared or public computers. If you think your token leaked, delete it on GitHub (Settings → Developer settings → Personal access tokens) and create a new one.</p>
        <div class="row"><button class="btn btn-danger" id="forgetBtn">${I('logout')} Sign out and forget token</button></div></div>`;
    $('#exportBtn').onclick = (e) => busy(e.currentTarget, async () => {
      const d = await api('GET', '/api/admin/export');
      download(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }), `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`);
    });
    $('#importBtn').onclick = (e) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
      inp.onchange = () => busy(e.target, async () => {
        const data = JSON.parse(await inp.files[0].text());
        if (!confirm(`Replace ALL current content with this backup (${(data.projects || []).length} projects)?`)) return;
        await api('POST', '/api/admin/import', data); await refresh(); toast('Backup restored');
      });
      inp.click();
    };
    $('#forgetBtn').onclick = async () => { await api('POST', '/api/logout').catch(() => {}); showLogin(); };
  }

  /* =========================================================
     HELP
     ========================================================= */
  function viewHelp(v) {
    v.innerHTML = `<div class="panel help">
      <h2>Adding a video</h2>
      <ol>
        <li>Open the video on TikTok or Facebook and tap <b>Share → Copy link</b>.</li>
        <li>Here, go to <b>Videos &amp; projects → Add video</b> and paste the link. The platform is detected automatically.</li>
        <li>Choose the <b>page/account</b> where the video was published — for example the official Puntland State University page, or your personal page. If it's not in the list, pick <b>＋ Add a new page / account</b>.</li>
        <li>Add a title, a short description and a category.</li>
        <li>Thumbnail: for TikTok click <b>Get thumbnail from link</b>. For Facebook, pause the video on a good frame, take a screenshot, and upload it.</li>
        <li>Tick <b>★ Featured</b> for your best work — it appears in the spotlight at the top of the site.</li>
      </ol>
      <h3>Your website never re-uploads videos</h3>
      <ul><li>Every “Watch Video” button opens the original post on its original page, so views, likes and credit stay with that page.</li></ul>
      <h3>Pages &amp; accounts</h3>
      <ul><li>Add each Facebook page and TikTok account once. Mark the university page as <b>Official page</b> — it gets an “Official page” badge on your site.</li></ul>
      <h3>QR code</h3>
      <ul><li>Set your final website address in <b>Profile &amp; contact</b> first, then download the QR code or a ready-made wallpaper in <b>QR code &amp; wallpaper</b>.</li>
        <li>On Windows: Settings → Personalization → Lock screen → Picture → choose the downloaded wallpaper.</li>
        <li>On Mac: System Settings → Wallpaper → Add Photo.</li></ul>
      <h3>When do changes appear?</h3>
      <ul><li>Each save is published by GitHub Pages in about one minute. Refresh your website after that to see it.</li></ul>
      <h3>Backups</h3>
      <ul><li>GitHub keeps the full history of every change. You can also download a backup file from <b>Backup &amp; storage</b>.</li></ul>
    </div>`;
  }

  /* ---------- boot ---------- */
  (async function init() {
    paintIcons();
    try { await api('GET', '/api/admin/me'); await showApp(); } catch { showLogin(); }
  })();
})();

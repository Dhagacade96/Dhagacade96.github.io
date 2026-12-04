/*
 * GitHub-backed storage for the free (GitHub Pages) edition.
 * The admin dashboard calls LocalApi(method, url, body) with the same routes the Node server offered;
 * every change is committed to data/site.json (and uploads/) in your GitHub repository.
 */
(function () {
  'use strict';
  const LS_KEY = 'myd_github';
  const PLATFORMS = ['facebook', 'tiktok', 'youtube', 'instagram', 'other'];
  const OWNER_TYPES = ['personal', 'official', 'partner'];
  window.IMG_CACHE = {}; // freshly uploaded images, shown before GitHub Pages finishes publishing them

  class ApiError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

  /* ---------- config ---------- */
  function guessRepo() {
    const host = location.hostname;
    if (!host.endsWith('.github.io')) return { owner: '', repo: '' };
    const owner = host.split('.')[0];
    const seg = location.pathname.split('/').filter(Boolean)[0];
    const repo = seg && seg !== 'admin' ? seg : `${owner}.github.io`;
    return { owner, repo };
  }
  function loadCfg() {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch { /* ignore */ }
    const g = guessRepo();
    return {
      owner: c.owner || g.owner, repo: c.repo || g.repo, branch: c.branch || 'main',
      token: c.token || '', apiBase: c.apiBase || 'https://api.github.com',
    };
  }
  let cfg = loadCfg();
  const saveCfg = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(cfg)); } catch { /* ignore */ } };
  window.GITHUB_CONFIG = () => ({ ...cfg, token: cfg.token ? '••••' : '' });

  /* ---------- GitHub API ---------- */
  async function gh(method, path, body) {
    if (!cfg.token) throw new ApiError(401, 'Please sign in.');
    let r;
    try {
      r = await fetch(cfg.apiBase + path, {
        method,
        headers: { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
      });
    } catch { throw new ApiError(0, 'No internet connection to GitHub. Check your connection and try again.'); }
    let j = {};
    try { j = await r.json(); } catch { /* empty */ }
    if (r.status === 401) throw new ApiError(401, 'Your GitHub token is invalid or has expired. Please sign in again with a new token.');
    if (!r.ok) {
      const e = new ApiError(r.status, j.message || `GitHub error ${r.status}`);
      throw e;
    }
    return j;
  }
  const repoPath = () => `/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
  const contentsPath = (p) => `${repoPath()}/contents/${p.split('/').map(encodeURIComponent).join('/')}`;

  const b64encode = (str) => { const bytes = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); };
  const b64decode = (b64) => { const bin = atob(b64.replace(/\s/g, '')); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); };

  let raw = null, sha = null;
  async function loadData() {
    let f;
    try { f = await gh('GET', `${contentsPath('data/site.json')}?ref=${encodeURIComponent(cfg.branch)}`); }
    catch (e) {
      if (e.status === 404) throw new ApiError(404, `Could not find data/site.json in ${cfg.owner}/${cfg.repo} (branch “${cfg.branch}”). Check the repository name, and that you uploaded all the website files.`);
      throw e;
    }
    let content = f.content;
    if (!content && f.git_url) content = (await gh('GET', f.git_url.replace(cfg.apiBase, ''))).content; // files over 1 MB
    raw = JSON.parse(b64decode(content));
    sha = f.sha;
    ['settings', 'categories', 'pages', 'projects'].forEach((k) => { if (!raw[k]) raw[k] = k === 'settings' ? {} : []; });
    return raw;
  }
  // Apply a change to a copy of the data, commit it, and keep it only if the commit succeeds.
  async function commit(message, mutate) {
    if (!raw) await loadData();
    const next = JSON.parse(JSON.stringify(raw));
    const result = mutate(next);
    try {
      const r = await gh('PUT', contentsPath('data/site.json'), { message, content: b64encode(JSON.stringify(next, null, 2) + '\n'), sha, branch: cfg.branch });
      sha = r.content.sha; raw = next;
    } catch (e) {
      if (e.status === 409 || e.status === 422) { await loadData().catch(() => {}); throw new ApiError(409, 'The data changed in another window or device. It has been reloaded — please make your change again.'); }
      throw e;
    }
    window.__lastCommit = Date.now();
    return result;
  }
  async function putBinary(path, base64, message) {
    await gh('PUT', contentsPath(path), { message, content: base64, branch: cfg.branch });
    window.__lastCommit = Date.now();
  }
  async function deleteFile(path) {
    try {
      const f = await gh('GET', `${contentsPath(path)}?ref=${encodeURIComponent(cfg.branch)}`);
      await gh('DELETE', contentsPath(path), { message: `Remove ${path}`, sha: f.sha, branch: cfg.branch });
    } catch { /* best effort */ }
  }

  /* ---------- validation (same rules as the server edition) ---------- */
  function detectPlatform(url) {
    try {
      const h = new URL(url).hostname.replace(/^www\.|^m\.|^web\./, '');
      if (/(^|\.)tiktok\.com$/.test(h)) return 'tiktok';
      if (/(^|\.)(facebook\.com|fb\.com|fb\.watch)$/.test(h)) return 'facebook';
      if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube';
      if (/(^|\.)instagram\.com$/.test(h)) return 'instagram';
    } catch { /* fallthrough */ }
    return 'other';
  }
  function cleanUrl(v, { required = false, field = 'Link' } = {}) {
    const s = String(v || '').trim();
    if (!s) { if (required) throw new ApiError(400, `${field} is required.`); return ''; }
    let u;
    try { u = new URL(s); } catch { throw new ApiError(400, `${field} must be a full web address starting with https://`); }
    if (!['http:', 'https:'].includes(u.protocol)) throw new ApiError(400, `${field} must start with http:// or https://`);
    if (s.length > 1000) throw new ApiError(400, `${field} is too long.`);
    return u.toString();
  }
  function cleanText(v, max, field, required = false) {
    const s = String(v ?? '').trim();
    if (required && !s) throw new ApiError(400, `${field} is required.`);
    if (s.length > max) throw new ApiError(400, `${field} must be ${max} characters or fewer.`);
    return s;
  }
  function cleanThumb(v) {
    const s = String(v || '').trim();
    if (!s) return '';
    if (/^(uploads|img)\/[\w-]+\.(jpg|png|webp)$/.test(s)) return s;
    return cleanUrl(s, { field: 'Image' });
  }
  const nextId = (arr) => arr.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
  const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

  function projectFromBody(d, b) {
    const video_url = cleanUrl(b.video_url, { required: true, field: 'Video link' });
    let platform = String(b.platform || '').toLowerCase();
    if (!PLATFORMS.includes(platform)) platform = detectPlatform(video_url);
    const page_id = b.page_id === '' || b.page_id == null ? null : Number(b.page_id);
    if (page_id !== null && !d.pages.some((p) => p.id === page_id)) throw new ApiError(400, 'Selected page/account no longer exists.');
    const category_id = b.category_id === '' || b.category_id == null ? null : Number(b.category_id);
    if (category_id !== null && !d.categories.some((c) => c.id === category_id)) throw new ApiError(400, 'Selected category no longer exists.');
    const published_on = String(b.published_on || '').trim();
    if (published_on && !/^\d{4}-\d{2}-\d{2}$/.test(published_on)) throw new ApiError(400, 'Date must be YYYY-MM-DD.');
    return {
      title: cleanText(b.title, 150, 'Title', true), description: cleanText(b.description, 600, 'Description'),
      video_url, platform, page_id, category_id, thumbnail: cleanThumb(b.thumbnail),
      featured: b.featured ? 1 : 0, published: b.published === false || b.published === 0 ? 0 : 1,
      published_on, sort: Number.isFinite(Number(b.sort)) ? Math.trunc(Number(b.sort)) : 0,
    };
  }
  function pageFromBody(b) {
    const platform = String(b.platform || '').toLowerCase();
    if (!PLATFORMS.includes(platform)) throw new ApiError(400, 'Choose a platform.');
    return {
      name: cleanText(b.name, 120, 'Page name', true), platform,
      owner_type: OWNER_TYPES.includes(b.owner_type) ? b.owner_type : 'personal',
      url: cleanUrl(b.url, { field: 'Page link' }),
      sort: Number.isFinite(Number(b.sort)) ? Math.trunc(Number(b.sort)) : 0,
    };
  }
  const lines = (v) => (Array.isArray(v) ? v : String(v || '').split('\n'));
  const SETTINGS = {
    name: (v) => cleanText(v, 120, 'Name', true),
    titles: (v) => lines(v).map((s) => cleanText(s, 80, 'Title')).filter(Boolean).slice(0, 8),
    tagline: (v) => cleanText(v, 300, 'Tagline'),
    bio: (v) => cleanText(v, 3000, 'About me'),
    services: (v) => lines(v).map((s) => cleanText(s, 100, 'Service')).filter(Boolean).slice(0, 16),
    location: (v) => cleanText(v, 120, 'Location'),
    email: (v) => { const s = cleanText(v, 200, 'Email'); if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new ApiError(400, 'Email address looks invalid.'); return s; },
    phone: (v) => cleanText(v, 40, 'Phone'),
    whatsapp: (v) => cleanText(v, 40, 'WhatsApp').replace(/[^\d+]/g, ''),
    site_url: (v) => cleanUrl(v, { field: 'Website address' }),
    portrait: (v) => cleanThumb(v) || 'img/portrait.jpg',
    socials: (v) => { const o = {}; ['facebook', 'tiktok', 'instagram', 'youtube', 'linkedin'].forEach((k) => (o[k] = cleanUrl(v && v[k], { field: `${k} link` }))); return o; },
  };
  const usedImages = (d) => new Set([...d.projects.map((p) => p.thumbnail), d.settings.portrait].filter(Boolean));

  /* ---------- images ---------- */
  function sniff(b64) {
    const head = atob(b64.slice(0, 24));
    const c = (i) => head.charCodeAt(i);
    if (c(0) === 0xff && c(1) === 0xd8) return 'jpg';
    if (c(0) === 0x89 && head.slice(1, 4) === 'PNG') return 'png';
    if (head.slice(0, 4) === 'RIFF' && head.slice(8, 12) === 'WEBP') return 'webp';
    return null;
  }
  async function saveImage(dataUrl) {
    const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(dataUrl || ''));
    if (!m) throw new ApiError(400, 'Please choose a JPG, PNG or WebP image.');
    const ext = sniff(m[2]);
    if (!ext) throw new ApiError(400, 'Only JPG, PNG or WebP images are allowed.');
    if (m[2].length * 0.75 > 6 * 1024 * 1024) throw new ApiError(413, 'Image too large (max 6 MB).');
    const rand = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
    const path = `uploads/${Date.now().toString(36)}-${rand}.${ext}`;
    await putBinary(path, m[2], `Upload ${path}`);
    window.IMG_CACHE[path] = dataUrl;
    return path;
  }
  async function blobToJpegDataUrl(blob) {
    const bmp = await createImageBitmap(blob);
    const scale = Math.min(1, 1280 / bmp.width);
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.86);
  }
  async function autoThumbnail(videoUrl) {
    const platform = detectPlatform(videoUrl);
    if (platform !== 'tiktok') throw new ApiError(400, 'Automatic thumbnails work for TikTok links. For Facebook, take a screenshot of the video and use “Upload image”.');
    let o;
    try {
      const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(videoUrl)}`);
      if (!r.ok) throw new Error();
      o = await r.json();
    } catch { throw new ApiError(502, 'TikTok did not return a thumbnail for this link. Check the link, or upload a screenshot instead.'); }
    let dataUrl;
    try { dataUrl = await blobToJpegDataUrl(await (await fetch(o.thumbnail_url)).blob()); }
    catch { throw new ApiError(502, 'TikTok blocked downloading the thumbnail. Please take a screenshot of the video and upload it instead.'); }
    return { thumbnail: await saveImage(dataUrl), title: o.title || '', author: o.author_name || '', authorUrl: o.author_url || '', platform };
  }

  /* ---------- router ---------- */
  async function LocalApi(method, url, body) {
    const p = url.split('?')[0], m = method;
    body = body || {};
    let mm;

    if (p === '/api/login' && m === 'POST') {
      const token = String(body.token || '').trim();
      if (!token) throw new ApiError(400, 'Paste your GitHub token.');
      const prev = { ...cfg };
      cfg = { ...cfg, token, owner: String(body.owner || cfg.owner).trim(), repo: String(body.repo || cfg.repo).trim(), branch: String(body.branch || cfg.branch || 'main').trim() };
      if (!cfg.owner || !cfg.repo) { cfg = prev; throw new ApiError(400, 'Enter your GitHub username and repository name.'); }
      try {
        const repo = await gh('GET', repoPath());
        if (repo.permissions && repo.permissions.push === false) throw new ApiError(403, 'This token can read the repository but not change it. Give it “Contents: Read and write” permission.');
        await loadData();
      } catch (e) {
        cfg = prev;
        if (e.status === 404) throw new ApiError(404, `Repository ${body.owner || prev.owner}/${body.repo || prev.repo} not found, or the token has no access to it.`);
        throw e;
      }
      saveCfg();
      return { ok: true };
    }
    if (p === '/api/logout' && m === 'POST') { cfg.token = ''; raw = null; saveCfg(); return { ok: true }; }

    if (!p.startsWith('/api/admin/')) throw new ApiError(404, 'Not found');
    if (!cfg.token) throw new ApiError(401, 'Please sign in.');
    const route = p.slice('/api/admin'.length);

    if (route === '/me') { if (!raw) await loadData(); return { ok: true }; }
    if (route === '/data') { await loadData(); return window.PortfolioData.join(raw, { includeHidden: true }); }

    if (route === '/projects' && m === 'POST') {
      return commit(`Add video: ${String(body.title || '').slice(0, 60)}`, (d) => {
        const v = projectFromBody(d, body);
        const rec = { id: nextId(d.projects), ...v, is_sample: 0, created_at: now(), updated_at: now() };
        d.projects.push(rec); return rec;
      });
    }
    if ((mm = route.match(/^\/projects\/(\d+)$/))) {
      const id = Number(mm[1]);
      if (!raw.projects.some((x) => x.id === id)) throw new ApiError(404, 'Project not found.');
      if (m === 'PUT') {
        let oldThumb;
        const res = await commit(`Edit video: ${String(body.title || '').slice(0, 60)}`, (d) => {
          const v = projectFromBody(d, body);
          const rec = d.projects.find((x) => x.id === id);
          oldThumb = rec.thumbnail;
          Object.assign(rec, v, { is_sample: 0, updated_at: now() });
          return rec;
        });
        if (oldThumb && oldThumb !== res.thumbnail && oldThumb.startsWith('uploads/') && !usedImages(raw).has(oldThumb)) deleteFile(oldThumb);
        return res;
      }
      if (m === 'DELETE') {
        let thumb;
        await commit('Delete video', (d) => { const i = d.projects.findIndex((x) => x.id === id); thumb = d.projects[i].thumbnail; d.projects.splice(i, 1); });
        if (thumb && thumb.startsWith('uploads/') && !usedImages(raw).has(thumb)) deleteFile(thumb);
        return { ok: true };
      }
    }
    if (route === '/projects/delete-samples' && m === 'POST') {
      return commit('Remove sample projects', (d) => { const n = d.projects.length; d.projects = d.projects.filter((x) => !x.is_sample); return { deleted: n - d.projects.length }; });
    }

    if (route === '/pages' && m === 'POST') {
      return commit(`Add page: ${String(body.name || '').slice(0, 60)}`, (d) => {
        const rec = { id: nextId(d.pages), ...pageFromBody(body), created_at: now() };
        d.pages.push(rec); return rec;
      });
    }
    if ((mm = route.match(/^\/pages\/(\d+)$/))) {
      const id = Number(mm[1]);
      if (!raw.pages.some((x) => x.id === id)) throw new ApiError(404, 'Page not found.');
      if (m === 'PUT') return commit(`Edit page: ${String(body.name || '').slice(0, 60)}`, (d) => Object.assign(d.pages.find((x) => x.id === id), pageFromBody(body)));
      if (m === 'DELETE') return commit('Delete page', (d) => {
        d.pages = d.pages.filter((x) => x.id !== id);
        d.projects.forEach((x) => { if (x.page_id === id) x.page_id = null; });
        return { ok: true };
      });
    }

    if (route === '/categories' && m === 'POST') {
      return commit(`Add category: ${String(body.name || '').slice(0, 60)}`, (d) => {
        const name = cleanText(body.name, 80, 'Category name', true);
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
        if (d.categories.some((c) => c.slug === slug)) throw new ApiError(409, 'A category with that name already exists.');
        const rec = { id: nextId(d.categories), slug, name, description: cleanText(body.description, 300, 'Description'), sort: d.categories.reduce((mx, c) => Math.max(mx, c.sort), 0) + 1 };
        d.categories.push(rec); return rec;
      });
    }
    if ((mm = route.match(/^\/categories\/(\d+)$/))) {
      const id = Number(mm[1]);
      if (!raw.categories.some((x) => x.id === id)) throw new ApiError(404, 'Category not found.');
      if (m === 'PUT') return commit('Edit category', (d) => Object.assign(d.categories.find((x) => x.id === id), {
        name: cleanText(body.name, 80, 'Category name', true), description: cleanText(body.description, 300, 'Description'), sort: Math.trunc(Number(body.sort) || 0) }));
      if (m === 'DELETE') return commit('Delete category', (d) => {
        d.categories = d.categories.filter((x) => x.id !== id);
        d.projects.forEach((x) => { if (x.category_id === id) x.category_id = null; });
        return { ok: true };
      });
    }

    if (route === '/settings' && m === 'PUT') {
      const before = raw.settings.portrait;
      const res = await commit('Update profile', (d) => {
        for (const [k, fn] of Object.entries(SETTINGS)) if (k in body) d.settings[k] = fn(body[k]);
        return d.settings;
      });
      if (before && before !== res.portrait && before.startsWith('uploads/') && !usedImages(raw).has(before)) deleteFile(before);
      return res;
    }

    if (route === '/upload' && m === 'POST') return { url: await saveImage(body.dataUrl) };
    if (route === '/auto-thumbnail' && m === 'POST') return autoThumbnail(cleanUrl(body.url, { required: true, field: 'Video link' }));

    if (route === '/export' && m === 'GET') { await loadData(); return raw; }
    if (route === '/import' && m === 'POST') {
      if (!body || body.version !== 1 || !Array.isArray(body.projects)) throw new ApiError(400, 'This is not a portfolio backup file.');
      return commit('Restore from backup', (d) => {
        d.categories = body.categories || []; d.pages = body.pages || []; d.projects = body.projects;
        for (const [k, fn] of Object.entries(SETTINGS)) if (body.settings && k in body.settings) d.settings[k] = fn(body.settings[k]);
        return { ok: true, projects: d.projects.length };
      });
    }
    throw new ApiError(404, 'Not found');
  }

  window.LocalApi = LocalApi;
})();

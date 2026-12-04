/* Shared data helpers: turns data/site.json into the shape the site and admin display. */
(function () {
  'use strict';
  function join(raw, opts) {
    opts = opts || {};
    const cats = (raw.categories || []).slice().sort((a, b) => (a.sort - b.sort) || (a.id - b.id));
    const pages = (raw.pages || []).slice().sort((a, b) => (a.sort - b.sort) || (a.id - b.id));
    const catById = new Map(cats.map((c) => [c.id, c]));
    const pageById = new Map(pages.map((p) => [p.id, p]));
    let projects = (raw.projects || []).map((p) => {
      const pg = pageById.get(p.page_id), c = catById.get(p.category_id);
      return Object.assign({}, p, {
        page_name: pg ? pg.name : null, page_url: pg ? pg.url : null,
        page_owner_type: pg ? pg.owner_type : null, page_platform: pg ? pg.platform : null,
        category_slug: c ? c.slug : null, category_name: c ? c.name : null,
      });
    });
    if (!opts.includeHidden) projects = projects.filter((p) => p.published);
    const when = (p) => p.published_on || p.created_at || '';
    projects.sort((a, b) => (b.featured - a.featured) || (a.sort - b.sort) || (when(b) > when(a) ? 1 : when(b) < when(a) ? -1 : 0) || (b.id - a.id));
    const counts = {};
    (raw.projects || []).forEach((p) => { if (p.page_id) counts[p.page_id] = (counts[p.page_id] || 0) + 1; });
    return {
      settings: raw.settings || {},
      categories: cats,
      pages: pages.map((p) => Object.assign({}, p, { project_count: counts[p.id] || 0 })),
      projects,
    };
  }
  window.PortfolioData = { join };
})();

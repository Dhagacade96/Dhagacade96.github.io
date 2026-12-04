/* Simple inline SVG icon set shared by the public site and admin. */
(function () {
  const s = (d, extra = '') => `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" ${extra}>${d}</svg>`;
  const stroke = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  window.ICONS = {
    facebook: s('<path fill="currentColor" d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.6-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21h3z"/>'),
    tiktok: s('<path fill="currentColor" d="M16.6 3c.4 2.1 1.7 3.5 3.9 3.7v3c-1.4.1-2.7-.4-3.9-1.2v6.3c0 3.6-2.7 6-5.8 6-3.3 0-5.8-2.6-5.8-5.8 0-3.5 3-6.1 6.6-5.7v3.1c-1.7-.4-3.5.8-3.5 2.6 0 1.5 1.2 2.7 2.7 2.7 1.6 0 2.8-1.1 2.8-3.1V3h3z"/>'),
    youtube: s('<path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15.1V8.9l5.2 3.1-5.2 3.1z"/>'),
    instagram: s('<rect x="3.5" y="3.5" width="17" height="17" rx="5" ' + stroke + '/><circle cx="12" cy="12" r="4" ' + stroke + '/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/>'),
    linkedin: s('<path fill="currentColor" d="M6.9 8.6H3.6V20h3.3V8.6zM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.5c0-3.1-1.7-5.1-4.4-5.1-1.5 0-2.5.8-2.9 1.6V8.6H9.9V20h3.3v-6c0-1.6.6-2.7 2-2.7s1.9 1.1 1.9 2.7v6h3.3v-6.5z"/>'),
    other: s('<circle cx="12" cy="12" r="9" ' + stroke + '/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" ' + stroke + '/>'),
    play: s('<path fill="currentColor" d="M8 5.5v13a.8.8 0 0 0 1.2.7l10.3-6.5a.8.8 0 0 0 0-1.4L9.2 4.8A.8.8 0 0 0 8 5.5z"/>'),
    external: s('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" ' + stroke + '/>'),
    mail: s('<rect x="3" y="5" width="18" height="14" rx="2" ' + stroke + '/><path d="m3.5 6.5 8.5 6.5 8.5-6.5" ' + stroke + '/>'),
    phone: s('<path d="M5 4h3.5l1.5 4-2.2 1.4a11 11 0 0 0 5 5L14.2 12l4 1.5V17a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2z" ' + stroke + '/>'),
    whatsapp: s('<path d="M4 20l1.2-4A8 8 0 1 1 8.3 19L4 20z" ' + stroke + '/><path d="M9 8.6c0 3.3 2.9 6.2 6.2 6.2l1.1-1.6-2-1-1 .9a4.6 4.6 0 0 1-2.6-2.6l.9-1-1-2L9 8.6z" fill="currentColor"/>'),
    pin: s('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" ' + stroke + '/><circle cx="12" cy="9.5" r="2.5" ' + stroke + '/>'),
    qr: s('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" ' + stroke + '/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z" fill="currentColor"/>'),
    download: s('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" ' + stroke + '/>'),
    search: s('<circle cx="11" cy="11" r="6.5" ' + stroke + '/><path d="m20 20-4.2-4.2" ' + stroke + '/>'),
    close: s('<path d="M6 6l12 12M18 6 6 18" ' + stroke + '/>'),
    menu: s('<path d="M4 7h16M4 12h16M4 17h16" ' + stroke + '/>'),
    film: s('<rect x="3" y="4" width="18" height="16" rx="2" ' + stroke + '/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" ' + stroke + '/>'),
    badge: s('<path d="M12 3l2.4 1.8 3 .1.9 2.8 2.4 1.8-.9 2.9.9 2.9-2.4 1.8-.9 2.8-3 .1L12 21l-2.4-1.8-3-.1-.9-2.8-2.4-1.8.9-2.9-.9-2.9 2.4-1.8.9-2.8 3-.1z" ' + stroke + '/><path d="m9 12 2 2 4-4" ' + stroke + '/>'),
    user: s('<circle cx="12" cy="8" r="4" ' + stroke + '/><path d="M4 21a8 8 0 0 1 16 0" ' + stroke + '/>'),
    edit: s('<path d="M4 20h4L19 9l-4-4L4 16v4z" ' + stroke + '/>'),
    trash: s('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" ' + stroke + '/>'),
    plus: s('<path d="M12 5v14M5 12h14" ' + stroke + '/>'),
    star: s('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor"/>'),
    image: s('<rect x="3" y="4" width="18" height="16" rx="2" ' + stroke + '/><circle cx="9" cy="10" r="2" ' + stroke + '/><path d="m4 19 6-6 4 4 2-2 4 4" ' + stroke + '/>'),
    wand: s('<path d="M5 19 16 8M14 6l4 4M18 3v3M21 6h-3M20 13v2M21 14h-2M9 3v2M10 4H8" ' + stroke + '/>'),
    logout: s('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" ' + stroke + '/>'),
    eye: s('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" ' + stroke + '/><circle cx="12" cy="12" r="3" ' + stroke + '/>'),
    grid: s('<rect x="4" y="4" width="7" height="7" rx="1" ' + stroke + '/><rect x="13" y="4" width="7" height="7" rx="1" ' + stroke + '/><rect x="4" y="13" width="7" height="7" rx="1" ' + stroke + '/><rect x="13" y="13" width="7" height="7" rx="1" ' + stroke + '/>'),
    layers: s('<path d="m12 3 9 5-9 5-9-5 9-5z" ' + stroke + '/><path d="m3 13 9 5 9-5" ' + stroke + '/>'),
    settings: s('<circle cx="12" cy="12" r="3" ' + stroke + '/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" ' + stroke + '/>'),
    help: s('<circle cx="12" cy="12" r="9" ' + stroke + '/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" ' + stroke + '/>'),
  };
  window.PLATFORM_LABEL = { facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', instagram: 'Instagram', other: 'Web' };
  window.OWNER_LABEL = { personal: 'Personal page', official: 'Official page', partner: 'Partner page' };
})();

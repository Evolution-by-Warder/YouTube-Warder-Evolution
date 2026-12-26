/* Warder Signature. No remote runtime services or dependencies. */
(() => {
  'use strict';
  const root = document.documentElement;
  const langs = ['sk', 'en', 'de', 'ru'];
  const choice = document.querySelector('#lang');
  const menu = document.querySelector('.navtoggle');
  const mast = document.querySelector('.mast');
  // Keep the homepage anchor navigation in sync with direct links and browser history.
  if (document.body.classList.contains('home-page')) {
    const links = Array.from(document.querySelectorAll('#navigation a.navlink'));
    const home = links.find(link => link.getAttribute('href') === 'index.html');
    const syncCurrentSection = () => {
      const current = links.find(link => {
        const href = link.getAttribute('href');
        return href.startsWith('#') && href === window.location.hash;
      }) || home;
      for (const link of links) {
        const active = link === current;
        link.classList.toggle('current', active);
        if (active) link.setAttribute('aria-current', link === home ? 'page' : 'location');
        else link.removeAttribute('aria-current');
      }
    };
    syncCurrentSection();
    window.addEventListener('hashchange', syncCurrentSection);
    window.addEventListener('pageshow', syncCurrentSection);
  }
  const languageKey = 'warder-language';
  const fallback = 'en';
  const normalize = value => String(value || '').trim().toLowerCase().split(/[-_]/)[0];
  const supported = value => {
    const code = normalize(value);
    return langs.includes(code) ? code : null;
  };
  let linkedLanguage = supported(new URL(location.href).searchParams.get('lang'));
  function preferredLanguage() {
    if (linkedLanguage) return linkedLanguage;
    try {
      const saved = supported(localStorage.getItem(languageKey));
      if (saved) return saved;
    } catch {}
    const preferences = [...(navigator.languages || []), navigator.language];
    return preferences.map(supported).find(Boolean) || fallback;
  }
  let locale = preferredLanguage();

  // Carry an explicit language through the multilingual portal without changing
  // a visitor's saved choice or rewriting external links, downloads or anchors.
  const portalPages = new Set([
    'index.html', 'fullhdglass.html', 'fullhdglass-channel-selection.html',
    'fullhdglass-infobars.html', 'piconhub.html', 'radio.html', 'youtube-warder.html', 'gsu.html', 'livetv.html', 'mediaportal.html'
  ]);
  const originalLinks = new WeakMap();
  function syncLanguageLinks() {
    const directory = new URL('.', location.href);
    for (const anchor of document.querySelectorAll('a[href]')) {
      const original = originalLinks.get(anchor) || anchor.getAttribute('href');
      if (!original || original.startsWith('#') || anchor.hasAttribute('download')) continue;
      const url = new URL(original, location.href);
      if (!['http:', 'https:'].includes(url.protocol) || url.origin !== directory.origin ||
          new URL('.', url).pathname !== directory.pathname ||
          !portalPages.has(url.pathname.split('/').pop())) continue;
      // The orbit copies its product hrefs from cards after initial localisation.
      // Unlike authored language links, those copies must follow the selector.
      if (url.searchParams.has('lang') && !anchor.matches('.planet-link:not(.community-planet), .moon-link')) continue;
      if (!linkedLanguage && !originalLinks.has(anchor)) continue;
      originalLinks.set(anchor, original);
      if (linkedLanguage) url.searchParams.set('lang', linkedLanguage);
      anchor.setAttribute('href', linkedLanguage ? url.href : original);
    }
  }
  const labels = {
    download: ['Stiahnuť IPK', 'Download IPK', 'IPK herunterladen', 'Скачать IPK'],
    release: ['GitHub vydanie', 'GitHub release', 'GitHub-Release', 'Релиз GitHub'],
    integrity: ['Podpísaný manifest', 'Signed manifest', 'Signiertes Manifest', 'Подписанный манифест'],
    signature: ['Podpis', 'Signature', 'Signatur', 'Подпись'],
    docs: ['Dokumentácia', 'Documentation', 'Dokumentation', 'Документация'],
    notes: ['Poznámky k vydaniu', 'Release notes', 'Versionshinweise', 'Примечания к релизу'],
    gallery: ['Galéria na celej obrazovke', 'Fullscreen gallery', 'Vollbildgalerie', 'Полноэкранная галерея'],
    close: ['Zavrieť', 'Close', 'Schließen', 'Закрыть'],
    prev: ['Predchádzajúci obrázok', 'Previous image', 'Vorheriges Bild', 'Предыдущее изображение'],
    next: ['Nasledujúci obrázok', 'Next image', 'Nächstes Bild', 'Следующее изображение'],
    unavailable: ['Obrázok sa nepodarilo načítať.', 'The image could not be loaded.', 'Das Bild konnte nicht geladen werden.', 'Не удалось загрузить изображение.']
  };
  const msg = (key) => labels[key][langs.indexOf(locale)];
  const element = (tag, cls, content) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  };
  const link = (url, label) => {
    const node = element('a');
    node.href = url;
    labels[label].forEach((text, i) => {
      const copy = element('span', langs[i], text);
      copy.lang = langs[i];
      node.append(copy);
    });
    return node;
  };

  function bindPublishes() {
    // All versions and URLs come from the Publisher-managed product article or #download panel.
    // The IPK URL pins the signed manifest and release notes to the same tag as the package.
    const downloads = document.querySelector('[data-release-list]');
    const updates = document.querySelector('[data-update-list]');
    if (downloads && updates) {
      downloads.replaceChildren();
      updates.replaceChildren();
      for (const product of document.querySelectorAll('article.module')) {
        const ipk = product.querySelector('.direct')?.href;
        const repo = product.querySelector('.source-record')?.href;
        if (!ipk || !repo) continue;
        const prefix = repo + '/releases/download/';
        if (!ipk.startsWith(prefix)) continue;
        const [tag, filename] = ipk.slice(prefix.length).split('/');
        if (!tag || !filename?.endsWith('.ipk')) continue;
        const release = repo + '/releases/tag/' + tag;
        const name = product.querySelector('.module-copy h3').textContent.trim();
        const version = product.querySelector('.ver').textContent.trim();
        const row = element('article', 'download-row');
        row.style.setProperty('--accent', product.style.getPropertyValue('--accent'));
        const customLogo = product.querySelector('template.download-art')?.content.querySelector('img');
        const logo = (customLogo || product.querySelector('.original-art')).cloneNode(false);
        logo.className = '';
        logo.alt = '';
        const nameWithVersion = (label = name) => {
          const title = element('h3', '', label + ' ');
          title.append(element('span', 'ver', version));
          return title;
        };
        const actions = element('div', 'row-links');
        actions.append(link(ipk, 'download'), link(release, 'release'), link(prefix + tag + '/manifest.json', 'integrity'), link(prefix + tag + '/manifest.sig', 'signature'), link(repo + '#readme', 'docs'));
        row.append(logo, nameWithVersion(), actions);
        downloads.append(row);
        const update = element('article', 'update-row');
        update.append(nameWithVersion(product.dataset.newsTitle || name), link(release, 'notes'));
        updates.append(update);
      }
    }
    const panel = document.querySelector('#download .release-panel');
    if (panel) {
      const ipk = panel.querySelector('a[href$=".ipk"]');
      const heading = panel.querySelector('h2');
      const version = heading?.textContent.match(/\bv\d+\.\d+\.\d+\b/)?.[0];
      const chip = document.querySelector('.product-version');
      if (version && chip) {
        chip.querySelector('.ver').textContent = version;
        chip.hidden = false;
      }
      const cta = document.querySelector('.product-ipk');
      if (ipk && cta) cta.href = ipk.href;
    }
  }

  function language(next) {
    locale = supported(next) || fallback;
    root.lang = locale;
    root.dataset.language = locale;
    choice.value = locale;
    for (const span of document.querySelectorAll('span.sk[lang],span.en[lang],span.de[lang],span.ru[lang]')) {
      span.hidden = span.lang !== locale;
    }
    for (const [data, selector, attr] of [
      ['alt', '[data-alt-sk]', 'alt'], ['aria', '[data-aria-sk]', 'aria-label'],
      ['content', 'meta[data-content-sk]', 'content'], ['text', 'title[data-text-sk]', null]
    ]) {
      for (const node of document.querySelectorAll(selector)) {
        const value = node.getAttribute('data-' + data + '-' + locale);
        if (value === null) continue;
        if (attr) node.setAttribute(attr, value);
        else node.textContent = value;
      }
    }
    if (dialog.open) paint(false);
  }

  function menuOpen(state) {
    mast.classList.toggle('nav-open', state);
    mast.querySelector('nav').classList.toggle('open', state);
    menu.setAttribute('aria-expanded', String(state));
  }
  menu.addEventListener('click', () => menuOpen(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mast.classList.contains('nav-open')) {
      menuOpen(false);
      menu.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (event.target.closest('.navlink') || !mast.contains(event.target)) menuOpen(false);
  });
  choice.addEventListener('change', () => {
    const selected = supported(choice.value);
    if (!selected) return;
    try { localStorage.setItem(languageKey, selected); } catch {}
    // Keep the new choice in shared links and across pages even without storage.
    linkedLanguage = selected;
    const url = new URL(location.href);
    url.searchParams.set('lang', selected);
    try { history.replaceState(history.state, '', url.href); } catch {}
    syncLanguageLinks();
    language(selected);
  });

  const dialog = element('dialog', 'lightbox');
  const bar = element('div', 'lb-bar');
  const count = element('span', 'lb-count');
  const title = element('div', 'lb-title');
  title.id = 'gallery-current-title';
  title.setAttribute('aria-live', 'polite');
  dialog.setAttribute('aria-labelledby', title.id);
  const buttons = element('div', 'lb-actions');
  const previous = element('button', '', '←');
  const next = element('button', '', '→');
  const exit = element('button', '', '×');
  exit.autofocus = true;
  buttons.append(previous, next, exit);
  bar.append(count, title, buttons);
  const stage = element('div', 'lb-stage');
  const picture = element('img');
  picture.draggable = false;
  picture.decoding = 'async';
  const loadError = element('p', 'lb-error');
  loadError.hidden = true;
  loadError.setAttribute('role', 'status');
  stage.append(picture, loadError);
  const description = element('div', 'lb-meta');
  dialog.append(bar, stage, description);
  document.body.append(dialog);

  let list = [];
  let opener = null;
  let index = 0;
  let captured = null;
  function paint(updateImage) {
    const shot = list[index];
    if (!shot) return;
    [previous, next, exit].forEach((node, i) => {
      node.setAttribute('aria-label', msg(['prev', 'next', 'close'][i]));
      node.title = msg(['prev', 'next', 'close'][i]);
    });
    const text = shot.getAttribute('data-caption-' + locale) || shot.getAttribute('data-caption-sk');
    count.textContent = (index + 1) + ' / ' + list.length;
    title.textContent = text;
    picture.alt = shot.querySelector('img')?.getAttribute('data-alt-' + locale) || text;
    loadError.textContent = msg('unavailable');
    const caption = shot.closest('figure')?.querySelector('figcaption');
    const long = caption?.querySelector('span[style] span[lang="' + locale + '"]');
    description.hidden = !long;
    description.textContent = long?.textContent || '';
    previous.disabled = list.length < 2;
    next.disabled = list.length < 2;
    if (updateImage) {
      loadError.hidden = true;
      picture.hidden = false;
      const href = shot.getAttribute('href');
      picture.src = window.WarderAsset?.(href) || shot.href;
    }
  }
  picture.addEventListener('error', () => {
    if (dialog.open) {
      picture.hidden = true;
      loadError.hidden = false;
    }
  });
  function go(delta) {
    index = (list.length + index + delta) % list.length;
    paint(true);
  }
  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  exit.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    root.classList.remove('gallery-open');
    if (opener?.isConnected) opener.focus({preventScroll:true});
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') dialog.close();
    else if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'ArrowRight') go(1);
    else if (event.key === 'Home') { index = 0; paint(true); }
    else if (event.key === 'End') { index = list.length - 1; paint(true); }
    else return;
    event.preventDefault();
  });
  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' && event.isPrimary) {
      captured = {id:event.pointerId, x:event.clientX, y:event.clientY};
      stage.setPointerCapture(event.pointerId);
    }
  });
  stage.addEventListener('pointerup', (event) => {
    if (captured?.id !== event.pointerId) return;
    const x = event.clientX - captured.x;
    const y = event.clientY - captured.y;
    if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.25) go(x < 0 ? 1 : -1);
    captured = null;
  });
  stage.addEventListener('pointercancel', () => { captured = null; });
  document.addEventListener('click', (event) => {
    const target = event.target.closest('a[data-caption-sk]');
    if (!target || event.defaultPrevented || event.button > 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) {
      const source = window.WarderAsset?.(target.getAttribute('href'));
      if (source) target.href = source;
      return;
    }
    event.preventDefault();
    opener = target;
    list = Array.from(target.closest('.screenshot-grid')?.querySelectorAll('a[data-caption-sk]') || [target]);
    index = list.indexOf(target);
    paint(true);
    dialog.showModal();
    root.classList.add('gallery-open');
  });

  const motion = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
  const reveal = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const {target, isIntersecting} of entries) if (isIntersecting) {
      if (motion.matches) target.dataset.reveal = '';
      reveal.unobserve(target);
    }
  }, { threshold: .12 }) : null;
  let frameId = 0;
  let moving;
  function clearMotion() {
    if (!moving) return;
    for (const name of ['--px','--py','--mx','--my']) moving.style.removeProperty(name);
    moving = null;
  }
  document.addEventListener('pointermove', (event) => {
    if (!motion.matches) return;
    const target = event.target.closest('.hero,.module');
    if (moving && moving !== target) clearMotion();
    if (!target) return;
    moving = target;
    if (frameId) cancelAnimationFrame(frameId);
    const x = event.clientX, y = event.clientY;
    frameId = requestAnimationFrame(() => {
      if (moving !== target) return;
      const r = target.getBoundingClientRect();
      const clamp = (v) => Math.min(1, Math.max(0, v));
      const p = clamp((x - r.left) / r.width), q = clamp((y - r.top) / r.height);
      target.style.setProperty('--px', p * 2 - 1);
      target.style.setProperty('--py', q * 2 - 1);
      target.style.setProperty('--mx', p * 2 - 1);
      target.style.setProperty('--my', q * 2 - 1);
    });
  }, {passive:true});
  document.addEventListener('pointerleave', clearMotion);
  motion.addEventListener('change', clearMotion);
  function mount() {
    if (dialog.open) dialog.close();
    menuOpen(false);
    clearMotion();
    bindPublishes();
    document.querySelector('#main')?.setAttribute('tabindex','-1');
    language(preferredLanguage());
    syncLanguageLinks();
    dispatchEvent(new Event('warder-assets'));
    reveal?.disconnect();
    for (const section of document.querySelectorAll('.deck,.detail-section,.detail-highlights')) reveal?.observe(section);
    if (location.pathname.endsWith('.html') && !location.pathname.endsWith('index.html')) {
      // Portable mode owns its fragment navigation and active state.
      if (!window.WarderAsset) document.querySelector('.navlink.current')?.classList.remove('current');
    }
  }
  addEventListener('warder-page', mount);
  addEventListener('pageshow', event => { if (event.persisted) language(preferredLanguage()); });
  mount();
})();

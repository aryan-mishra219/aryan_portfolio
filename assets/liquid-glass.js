(() => {
  const SELECTOR = 'button, [role="button"], a.btn, a.button, .btn, .button';
  const refract = /Chrome\/|Edg\//.test(navigator.userAgent);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mapCache = new Map();
  let defsEl, uid = 0;

  // Displacement map for a rounded-rect lens: R = x shift, G = y shift, 128 = neutral.
  // Samples from INSIDE the glass so it never reads pixels outside its own box.
  function lensMap(w, h, r, bezel) {
    const key = [w, h, r, bezel].join('x');
    if (mapCache.has(key)) return mapCache.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const dist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
      const t = -dist;
      let nx = 0, ny = 0, m = 0;
      if (t >= 0 && t < bezel) {
        const sx = Math.sign(px) || 1, sy = Math.sign(py) || 1;
        if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = qx / l * sx; ny = qy / l * sy; }
        else if (qx > qy) { nx = sx; } else { ny = sy; }
        m = Math.pow(1 - t / bezel, 2);
      }
      const i = (y * w + x) * 4;
      d[i] = 128 - nx * m * 127; d[i + 1] = 128 - ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const url = c.toDataURL();
    mapCache.set(key, url);
    return url;
  }

  function build(el) {
    if (!refract) return;
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    const key = w + 'x' + h;
    if (el._lgKey === key) return;
    el._lgKey = key;
    const cs = getComputedStyle(el);
    let r = parseFloat(cs.borderTopLeftRadius) || 0;
    if (cs.borderTopLeftRadius.includes('%')) r = Math.min(w, h) / 2;
    r = Math.min(r || h / 2, w / 2, h / 2);
    const bezel = clamp(h * 0.31, 8, 22);   // 64px tall -> about 20
    const scale = clamp(h * 0.6, 18, 44);   // 64px tall -> about 38
    if (!el._lgId) el._lgId = 'lg-f' + (++uid);
    const old = document.getElementById(el._lgId); if (old) old.remove();
    defsEl.insertAdjacentHTML('beforeend',
      `<filter id="${el._lgId}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
         <feImage href="${lensMap(w, h, r, bezel)}" x="0" y="0" width="${w}" height="${h}" result="map"/>
         <feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>
       </filter>`);
    const f = `url(#${el._lgId}) saturate(1.25) brightness(1.04)`;
    el.style.backdropFilter = f; el.style.webkitBackdropFilter = f;
    el.classList.add('lg-refract');
  }

  const ro = new ResizeObserver(entries => entries.forEach(e => build(e.target)));

  function apply(el) {
    if (el.nodeType !== 1 || el._lgDone || el.hasAttribute('data-no-glass')) return;
    el._lgDone = true;
    el.classList.add('lg-btn');
    const cs = getComputedStyle(el);
    if (cs.position === 'static') el.style.position = 'relative';
    if (cs.display === 'inline') el.style.display = 'inline-flex';
    build(el);
    ro.observe(el);
  }

  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.matches(SELECTOR)) apply(root);
    root.querySelectorAll(SELECTOR).forEach(apply);
  }

  function init() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
    svg.innerHTML = '<defs></defs>';
    document.body.prepend(svg);
    defsEl = svg.firstChild;
    scan(document.body);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan)))
      .observe(document.body, { childList: true, subtree: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => document.querySelectorAll('.lg-btn').forEach(el => { el._lgKey = null; build(el); }));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

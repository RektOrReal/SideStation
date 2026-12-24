// Album-driven theme: blurred cover backdrop + accent/tint colors picked from the cover.
// Usage: ArtTheme.apply(imageUrl)  (no-op if it's the same cover)
(() => {
  const root = document.documentElement;
  const KEY = 'deck.theme';
  const FALLBACK = { accent: [227, 18, 45], tint: [42, 7, 13] }; // the original Ichigo red

  // backdrop layers (two, so covers cross-fade)
  const bg = document.createElement('div'); bg.className = 'bg';
  const layers = [document.createElement('div'), document.createElement('div')];
  layers.forEach(l => { l.className = 'bg-art'; bg.append(l); });
  document.body.prepend(bg);
  let front = 0, current = null;

  const hsl = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, s, l];
  };
  const rgb = (h, s, l) => {
    const k = n => (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map(n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))));
  };

  // Most prominent vivid hue wins the accent; the average color becomes a dark tint.
  function palette(data) {
    const B = 24, buckets = Array.from({ length: B }, () => ({ w: 0, h: 0, s: 0, l: 0 }));
    let ar = 0, ag = 0, ab = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      ar += r; ag += g; ab += b; n++;
      const [h, s, l] = hsl(r, g, b);
      if (s < 0.28 || l < 0.12 || l > 0.9) continue;
      const w = s * s * (1 - Math.abs(l - 0.5) * 1.5);
      const k = buckets[Math.floor(h * B) % B];
      k.w += w; k.h += h * w; k.s += s * w; k.l += l * w;
    }
    const best = buckets.reduce((a, b) => (b.w > a.w ? b : a));
    const [th, ts] = hsl(ar / n, ag / n, ab / n);
    if (best.w < n * 0.015) { // black-and-white cover: go monochrome glass
      return { accent: [236, 236, 242], tint: rgb(th, Math.min(ts, 0.15), 0.09) };
    }
    const h = best.h / best.w, s = best.s / best.w;
    return {
      accent: rgb(h, Math.max(0.55, Math.min(s, 0.95)), 0.58), // bright enough to read on dark glass
      tint: rgb(th, Math.min(ts, 0.55), 0.1),
    };
  }

  function setColors(p) {
    const [r, g, b] = p.accent;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    root.style.setProperty('--accent', `rgb(${r} ${g} ${b})`);
    root.style.setProperty('--tint', `rgb(${p.tint.join(' ')})`);
    root.style.setProperty('--accent-ink', lum > 0.6 ? '#121214' : '#fff');
  }
  function showArt(src) {
    const back = layers[1 - front];
    back.style.backgroundImage = `url("${src}")`;
    back.classList.add('on'); layers[front].classList.remove('on'); front = 1 - front;
  }

  function apply(url) {
    if (!url || url === current) return;
    current = url;
    const src = url.startsWith('/') ? url : '/api/art?u=' + encodeURIComponent(url);
    const img = new Image();
    img.onload = () => {
      if (current !== url) return; // a newer song arrived meanwhile
      showArt(src);
      try {
        const c = document.createElement('canvas'); c.width = c.height = 36;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 36, 36);
        const p = palette(ctx.getImageData(0, 0, 36, 36).data);
        setColors(p);
        try { localStorage.setItem(KEY, JSON.stringify({ url, src, p })); } catch {}
      } catch { setColors(FALLBACK); }
    };
    img.onerror = () => { if (current === url) current = null; };
    img.src = src;
  }

  // instant start with the last cover's look
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.p) { setColors(saved.p); showArt(saved.src); current = saved.url; }
  } catch {}

  window.ArtTheme = { apply, palette };
})();

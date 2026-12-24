const W = 1100, H = 680, GW = 216, GH = 122, GAP = 3.6, N = GW * GH;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const layer = document.createElement('canvas');        // saaf dots yahan bante hain
layer.width = W; layer.height = H;
const lctx = layer.getContext('2d');
const buf = lctx.createImageData(W, H), px = buf.data;
const src = document.createElement('canvas');
src.width = GW; src.height = GH;
const s = src.getContext('2d', { willReadFrequently: true });

let media = null, pixels = new Uint8ClampedArray(N * 4), start = performance.now();
const mouse = { x: -999, y: -999 };

const P = Array.from({ length: N }, () => ({
  r: Math.round(Math.sqrt(Math.random()) * 36) * 8 + Math.random() * 4,  // rings
  a: Math.random() * Math.PI * 2,
  d: Math.random(),
  j: Math.random() * Math.PI * 2
}));

const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => v * v * (3 - 2 * v);

function sample(now) {
  if (media) {
    const w = media.videoWidth || media.width, h = media.videoHeight || media.height;
    if (!w) return;
    const k = Math.max(GW / w, GH / h);
    s.drawImage(media, (GW - w * k) / 2, (GH - h * k) / 2, w * k, h * k);
  } else {
    return;                       // upload se pehle sirf circle
  }
  pixels = s.getImageData(0, 0, GW, GH).data;
}

function animate(now) {
  requestAnimationFrame(animate);
  sample(now);
  const spin = now / 1000;                               // circle hamesha ghoomta hai
  const t = media ? (now - start) / 1000 : 0;            // effect ka timer upload ke baad
  const burst = ease(clamp(t - 1));
  const live = ease(clamp((t - 5) / 1));               // modern end effect

  // trails: galaxy me lambi, photo banne par saaf
  const keep = t < 3 ? .6 : 0;
  for (let i = 0; i < px.length; i += 4) { px[i] *= keep; px[i+1] *= keep; px[i+2] *= keep; px[i+3] *= keep; }

  // light wave ki position (har 4s)
  const wave = ((t - 5) % 4) * 520 - 150;

  for (let i = 0; i < N; i++) {
    const p = P[i];
    const ang = p.a + spin * (.5 + 60 / (p.r + 50));
    const rad = p.r * (1 - burst * .6);
    let x = W / 2 + Math.cos(ang) * rad + Math.cos(p.j + spin * 5) * p.d * 55 * burst;
    let y = H / 2 + Math.sin(ang) * rad + Math.sin(p.j + spin * 4) * p.d * 55 * burst;

    const m = ease(clamp((t - 2.1 - p.d * 1.2) / 1.4));
    const tx = (W - GW * GAP) / 2 + (i % GW) * GAP;
    const ty = (H - GH * GAP) / 2 + ((i / GW) | 0) * GAP;
    x += (tx - x) * m;
    y += (ty - y) * m;

    // wave: dots ubharte aur chamakte hain
    let shine = 0;
    if (live) {
      const dist = Math.abs(tx + (ty - H / 2) * .5 - wave);
      if (dist < 90) {
        shine = (1 - dist / 90) ** 2 * live;
        y -= shine * 14;
      }
      // mouse / touch se dots door bhagte hain
      const dx = tx - mouse.x, dy = ty - mouse.y, d = Math.hypot(dx, dy);
      if (d < 80 && d > 0) {
        const push = (1 - d / 80) * 34 * live;
        x += dx / d * push; y += dy / d * push;
      }
    }

    const c = i * 4;
    const glow = 100 + 130 * (1 - p.r / 292);
    const r = glow + (pixels[c]     * 1.08 - glow)       * m + shine * 60;
    const g = glow * .77 + (pixels[c+1] * 1.02 - glow * .77) * m + shine * 55;
    const b = glow * .63 + (pixels[c+2]        - glow * .63) * m + shine * 70;

    const xi = x | 0, yi = y | 0;
    if (xi < 0 || yi < 0 || xi > W - 4 || yi > H - 4) continue;
    const size = m > .9 ? 3 : 2;
    for (let oy = 0; oy < size; oy++)
      for (let ox = 0; ox < size; ox++) {
        const o = ((yi + oy) * W + xi + ox) * 4;
        const corner = size === 3 && ox !== 1 && oy !== 1;
        px[o] = r; px[o+1] = g; px[o+2] = b; px[o+3] = corner ? 120 : 255;
      }
  }
  lctx.putImageData(buf, 0, 0);

  ctx.fillStyle = '#0f101a';
  ctx.fillRect(0, 0, W, H);
  // soft neon glow
  ctx.filter = 'blur(18px)';
  ctx.globalAlpha = .35 + .15 * live * Math.sin(t * 2);
  ctx.drawImage(layer, 0, 0);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.drawImage(layer, 0, 0);
}

canvas.onpointermove = e => {
  const box = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - box.left) * W / box.width;
  mouse.y = (e.clientY - box.top) * H / box.height;
};
canvas.onpointerleave = () => { mouse.x = mouse.y = -999; };

document.getElementById('replay').onclick = () => { start = performance.now(); };

document.getElementById('file').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = '';          // same file dobara chun sakein
  const isVideo = f.type.startsWith('video');
  const el = isVideo ? document.createElement('video') : new Image();
  if (isVideo) el.muted = el.loop = el.playsInline = true;
  el[isVideo ? 'onloadeddata' : 'onload'] = () => {
    media = el;
    if (isVideo) el.play();
    start = performance.now();
  };
  el.src = URL.createObjectURL(f);
};

requestAnimationFrame(animate);
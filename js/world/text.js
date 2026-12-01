// نصوص عربية على خامات (لافتات، أسماء، شاشات)
import * as THREE from 'three';

export const FONT = 'Tajawal';

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.direction = 'rtl';
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// لافتة نصية مضيئة (تُستخدم كـ emissiveMap)
export function signTexture(text, { w = 2048, h = 256, size = 150, weight = 800, color = '#ffffff', glow = '#7fd8ff', sub = null, subSize = 60, bg = null } = {}) {
  return canvasTex(w, h, (ctx) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.shadowColor = glow; ctx.shadowBlur = size * 0.25;
    ctx.fillStyle = color;
    const y = sub ? h * 0.42 : h * 0.54;
    ctx.fillText(text, w / 2, y);
    ctx.shadowBlur = 0; ctx.fillText(text, w / 2, y);
    if (sub) { ctx.font = `500 ${subSize}px ${FONT}`; ctx.globalAlpha = 0.85; ctx.fillText(sub, w / 2, h * 0.8); }
  });
}

export function signMesh(text, width, opts = {}) {
  const w = opts.w ?? 2048, h = opts.h ?? 256;
  const tex = signTexture(text, opts);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * h / w), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2;
  return m;
}

export function makeLabel(name, color = '#ffffff', sub = null) {
  const tex = canvasTex(512, 160, (ctx, w, h) => {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 64px ${FONT}`;
    const tw = Math.min(ctx.measureText(name).width + 70, w - 8);
    const x0 = (w - tw) / 2, y0 = 24, bh = 92, r = 46;
    ctx.fillStyle = 'rgba(14,20,40,0.55)';
    ctx.beginPath(); ctx.roundRect(x0, y0, tw, bh, r); ctx.fill();
    ctx.strokeStyle = 'rgba(160,220,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = color; ctx.fillText(name, w / 2, y0 + bh / 2 + 4);
    if (sub) { ctx.font = `500 30px ${FONT}`; ctx.fillStyle = 'rgba(200,230,255,0.9)'; ctx.fillText(sub, w / 2, 140); }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(0.9, 0.28, 1);
  s.renderOrder = 10;
  return s;
}

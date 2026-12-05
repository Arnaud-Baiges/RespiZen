/**
 * ZenCanvasRenderer — High-DPI (Retina) 60fps canvas animations for RespiZen PWA:
 * 1. Living aurora & bokeh background
 * 2. Bulle Zen (RespiRelax-inspired vertical rising/falling pearl + wave)
 * 3. Lotus Sacré (10 outer + 6 inner blooming translucent petals + ripples)
 * 4. Halo Solaire (concentric aurora rings + radiant orb + orbital sparks)
 */

const ZEN_THEMES = {
  ocean_calm: {
    name: 'Océan Calme',
    bgTop: '#0a1c2e',
    bgBottom: '#050d1a',
    primary: [71, 204, 224],
    secondary: [46, 133, 214],
    highlight: [199, 245, 255]
  },
  golden_dawn: {
    name: 'Aube Dorée',
    bgTop: '#211429',
    bgBottom: '#120a17',
    primary: [245, 184, 112],
    secondary: [224, 112, 143],
    highlight: [255, 237, 199]
  },
  jade_forest: {
    name: 'Forêt de Jade',
    bgTop: '#0a211c',
    bgBottom: '#050f0f',
    primary: [87, 214, 163],
    secondary: [41, 143, 133],
    highlight: [204, 250, 230]
  },
  starry_night: {
    name: 'Nuit Étoilée',
    bgTop: '#0f0f29',
    bgBottom: '#080817',
    primary: [158, 143, 245],
    secondary: [92, 82, 204],
    highlight: [224, 217, 255]
  }
};

function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

class ZenRenderer {
  constructor(bgCanvas, fgCanvas) {
    this.bgCanvas = bgCanvas;
    this.fgCanvas = fgCanvas;
    this.bgCtx = bgCanvas.getContext('2d');
    this.fgCtx = fgCanvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const bw = window.innerWidth;
    const bh = window.innerHeight;
    this.bgCanvas.width = Math.floor(bw * dpr);
    this.bgCanvas.height = Math.floor(bh * dpr);
    this.bgCanvas.style.width = `${bw}px`;
    this.bgCanvas.style.height = `${bh}px`;
    this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.bgW = bw;
    this.bgH = bh;

    const fgRect = this.fgCanvas.parentElement.getBoundingClientRect();
    const fw = Math.max(260, fgRect.width);
    const fh = Math.max(260, fgRect.height);
    this.fgCanvas.width = Math.floor(fw * dpr);
    this.fgCanvas.height = Math.floor(fh * dpr);
    this.fgCanvas.style.width = `${fw}px`;
    this.fgCanvas.style.height = `${fh}px`;
    this.fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.fgW = fw;
    this.fgH = fh;
  }

  render(timeSec, breathLevel, themeKey, styleKey) {
    const theme = ZEN_THEMES[themeKey] || ZEN_THEMES.ocean_calm;
    this._drawBackground(timeSec, breathLevel, theme);

    const ctx = this.fgCtx;
    ctx.clearRect(0, 0, this.fgW, this.fgH);

    if (styleKey === 'sacred_lotus') {
      this._drawSacredLotus(ctx, this.fgW, this.fgH, timeSec, breathLevel, theme);
    } else if (styleKey === 'solar_halo') {
      this._drawSolarHalo(ctx, this.fgW, this.fgH, timeSec, breathLevel, theme);
    } else {
      this._drawZenBubble(ctx, this.fgW, this.fgH, timeSec, breathLevel, theme);
    }
  }

  // MARK: - Ambient Aurora & Bokeh Background

  _drawBackground(t, breath, theme) {
    const ctx = this.bgCtx;
    const w = this.bgW;
    const h = this.bgH;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Upper ambient aurora glow
    const o1x = w * (0.5 + 0.14 * Math.sin(t * 0.22));
    const o1y = h * (0.28 - 0.08 * breath + 0.04 * Math.cos(t * 0.18));
    const o1r = Math.min(w, h) * (0.55 + 0.14 * breath);
    const g1 = ctx.createRadialGradient(o1x, o1y, 0, o1x, o1y, o1r);
    g1.addColorStop(0, rgba(theme.primary, 0.19 + 0.12 * breath));
    g1.addColorStop(1, rgba(theme.primary, 0));
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(o1x, o1y, o1r, 0, Math.PI * 2);
    ctx.fill();

    // Lower grounding glow
    const o2x = w * (0.5 - 0.16 * Math.cos(t * 0.17));
    const o2y = h * (0.76 - 0.05 * breath + 0.03 * Math.sin(t * 0.21));
    const o2r = Math.min(w, h) * (0.50 + 0.10 * (1 - breath));
    const g2 = ctx.createRadialGradient(o2x, o2y, 0, o2x, o2y, o2r);
    g2.addColorStop(0, rgba(theme.secondary, 0.22 + 0.08 * (1 - breath)));
    g2.addColorStop(1, rgba(theme.secondary, 0));
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(o2x, o2y, o2r, 0, Math.PI * 2);
    ctx.fill();

    // Floating bokeh particles
    for (let i = 0; i < 14; i++) {
      const seed = i * 1.732;
      const x = w * (0.1 + 0.8 * (0.5 + 0.5 * Math.sin(seed * 3.1 + t * 0.08)));
      const y = h * (0.08 + 0.84 * (0.5 + 0.5 * Math.cos(seed * 2.3 - t * 0.06)));
      const r = 2 + 3 * (0.5 + 0.5 * Math.sin(seed + t * 0.4));
      const a = 0.06 + 0.10 * (0.5 + 0.5 * Math.sin(seed * 2 + t * 0.5));
      ctx.fillStyle = rgba(theme.highlight, a);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // MARK: - 1. Bulle Zen (RespiRelax-inspired)

  _drawZenBubble(ctx, w, h, t, breath, theme) {
    const cx = w / 2;
    const trackH = Math.min(h * 0.74, 320);
    const topY = (h - trackH) / 2;
    const bottomY = topY + trackH;
    const bubbleY = bottomY - breath * trackH;
    const bubbleR = 36 + breath * 21;

    // Guide rail
    const railGrad = ctx.createLinearGradient(0, topY, 0, bottomY);
    railGrad.addColorStop(0, rgba(theme.highlight, 0.24));
    railGrad.addColorStop(0.5, rgba(theme.primary, 0.08));
    railGrad.addColorStop(1, rgba(theme.secondary, 0.20));
    ctx.strokeStyle = railGrad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, bottomY);
    ctx.stroke();

    // Luminous filled track up to pearl
    const fillGrad = ctx.createLinearGradient(0, bubbleY, 0, bottomY);
    fillGrad.addColorStop(0, rgba(theme.highlight, 0.82));
    fillGrad.addColorStop(0.5, rgba(theme.primary, 0.45));
    fillGrad.addColorStop(1, rgba(theme.secondary, 0.14));
    ctx.save();
    ctx.shadowColor = rgba(theme.primary, 0.65);
    ctx.shadowBlur = 12;
    ctx.strokeStyle = fillGrad;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, bottomY);
    ctx.lineTo(cx, bubbleY);
    ctx.stroke();
    ctx.restore();

    // Top & bottom anchor dots
    ctx.fillStyle = rgba(theme.highlight, 0.48);
    ctx.beginPath();
    ctx.arc(cx, topY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rgba(theme.primary, 0.36);
    ctx.beginPath();
    ctx.arc(cx, bottomY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Gentle sinusoidal wave behind pearl
    const waveGrad = ctx.createLinearGradient(0, bubbleY, w, bubbleY);
    waveGrad.addColorStop(0, rgba(theme.primary, 0));
    waveGrad.addColorStop(0.25, rgba(theme.primary, 0.30));
    waveGrad.addColorStop(0.5, rgba(theme.highlight, 0.50));
    waveGrad.addColorStop(0.75, rgba(theme.primary, 0.30));
    waveGrad.addColorStop(1, rgba(theme.primary, 0));

    const amp = 10 + breath * 14;
    ctx.strokeStyle = waveGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const env = Math.sin((x / w) * Math.PI);
      const y = bubbleY + Math.sin((x / (w * 0.85)) * Math.PI * 2 + t * 1.4) * amp * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Outer breathing aura
    const auraR = bubbleR * 2.5;
    const auraGrad = ctx.createRadialGradient(cx, bubbleY, bubbleR * 0.25, cx, bubbleY, auraR);
    auraGrad.addColorStop(0, rgba(theme.primary, 0.42 + 0.16 * breath));
    auraGrad.addColorStop(0.5, rgba(theme.secondary, 0.16));
    auraGrad.addColorStop(1, rgba(theme.secondary, 0));
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, bubbleY, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Soft pulsing ring around pearl
    const ringR = bubbleR * (1.28 + 0.06 * Math.sin(t * 2.0));
    ctx.strokeStyle = rgba(theme.highlight, 0.28 + 0.14 * Math.sin(t * 2.2));
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, bubbleY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Main luminous pearl
    ctx.save();
    ctx.shadowColor = rgba(theme.primary, 0.72);
    ctx.shadowBlur = 26;
    const pearlGrad = ctx.createRadialGradient(
      cx - bubbleR * 0.28,
      bubbleY - bubbleR * 0.32,
      bubbleR * 0.08,
      cx,
      bubbleY,
      bubbleR
    );
    pearlGrad.addColorStop(0, rgba(theme.highlight, 0.96));
    pearlGrad.addColorStop(0.55, rgba(theme.primary, 0.88));
    pearlGrad.addColorStop(1, rgba(theme.secondary, 0.82));
    ctx.fillStyle = pearlGrad;
    ctx.beginPath();
    ctx.arc(cx, bubbleY, bubbleR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = rgba(theme.highlight, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, bubbleY, bubbleR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // MARK: - 2. Lotus Sacré

  _drawSacredLotus(ctx, w, h, t, breath, theme) {
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 340;
    const slowRot = t * 0.08;

    // Concentric water ripples
    for (let i = 0; i < 3; i++) {
      const r = (74 + 44 * breath + i * 22) * scale;
      ctx.strokeStyle = rgba(theme.primary, (0.24 - i * 0.06) * (0.4 + 0.6 * breath));
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft central glow
    const glowR = 148 * scale;
    const gGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowR);
    gGlow.addColorStop(0, rgba(theme.primary, 0.40 + 0.18 * breath));
    gGlow.addColorStop(0.55, rgba(theme.secondary, 0.12));
    gGlow.addColorStop(1, rgba(theme.secondary, 0));
    ctx.fillStyle = gGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Outer 10 translucent petals
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'screen';

    const outerCount = 10;
    const outerOffset = (14 + 44 * breath) * scale;
    const outerRx = (21 + 9 * breath) * scale;
    const outerRy = (46 + 21 * breath) * scale;

    for (let i = 0; i < outerCount; i++) {
      const angle = (i * Math.PI * 2) / outerCount + slowRot + breath * 0.32;
      ctx.save();
      ctx.rotate(angle);
      const pg = ctx.createLinearGradient(0, -outerOffset - outerRy, 0, -outerOffset + outerRy);
      pg.addColorStop(0, rgba(theme.highlight, 0.44));
      pg.addColorStop(0.55, rgba(theme.primary, 0.28));
      pg.addColorStop(1, rgba(theme.secondary, 0.10));
      ctx.fillStyle = pg;
      ctx.strokeStyle = rgba(theme.highlight, 0.30);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, -outerOffset, outerRx, outerRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Inner 6 luminous petals
    const innerCount = 6;
    const innerOffset = (8 + 26 * breath) * scale;
    const innerRx = (16 + 7 * breath) * scale;
    const innerRy = (34 + 15 * breath) * scale;

    for (let i = 0; i < innerCount; i++) {
      const angle = (i * Math.PI * 2) / innerCount + Math.PI / 6 - slowRot * 0.7 - breath * 0.24;
      ctx.save();
      ctx.rotate(angle);
      const pg = ctx.createLinearGradient(0, -innerOffset - innerRy, 0, -innerOffset + innerRy);
      pg.addColorStop(0, rgba(theme.highlight, 0.68));
      pg.addColorStop(1, rgba(theme.primary, 0.34));
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, -innerOffset, innerRx, innerRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Inner luminous heart pearl
    const heartR = (14 + 8 * breath) * scale;
    ctx.save();
    ctx.shadowColor = rgba(theme.highlight, 0.85);
    ctx.shadowBlur = 16;
    const hg = ctx.createRadialGradient(cx, cy, 2, cx, cy, heartR);
    hg.addColorStop(0, 'rgba(255,255,255,0.96)');
    hg.addColorStop(0.55, rgba(theme.highlight, 0.85));
    hg.addColorStop(1, rgba(theme.primary, 0.45));
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(cx, cy, heartR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // MARK: - 3. Halo Solaire

  _drawSolarHalo(ctx, w, h, t, breath, theme) {
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 340;
    const coreR = (48 + 54 * breath) * scale;

    // Concentric aurora rings
    for (let i = 0; i < 4; i++) {
      const r = coreR * (1.0 + i * 0.28);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (i % 2 === 0 ? 0.12 : -0.09));
      ctx.strokeStyle = rgba(i % 2 === 0 ? theme.highlight : theme.primary, 0.55 - i * 0.11);
      ctx.lineWidth = i === 0 ? 2.4 : 1.3;
      if (i > 0) ctx.setLineDash([22, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer halo glow
    const haloR = coreR * 2.1;
    const hg = ctx.createRadialGradient(cx, cy, coreR * 0.25, cx, cy, haloR);
    hg.addColorStop(0, rgba(theme.primary, 0.44 + 0.18 * breath));
    hg.addColorStop(0.55, rgba(theme.secondary, 0.18));
    hg.addColorStop(1, rgba(theme.secondary, 0));
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Breathing core orb
    ctx.save();
    ctx.shadowColor = rgba(theme.primary, 0.78);
    ctx.shadowBlur = 28;
    const cg = ctx.createRadialGradient(
      cx - coreR * 0.22,
      cy - coreR * 0.26,
      coreR * 0.08,
      cx,
      cy,
      coreR
    );
    cg.addColorStop(0, rgba(theme.highlight, 0.96));
    cg.addColorStop(0.55, rgba(theme.primary, 0.86));
    cg.addColorStop(1, rgba(theme.secondary, 0.78));
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Orbiting light motes
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + t * 0.35;
      const orbitR = coreR * 1.44 + 12 * breath * scale;
      const x = cx + Math.cos(a) * orbitR;
      const y = cy + Math.sin(a) * orbitR;
      ctx.save();
      ctx.shadowColor = rgba(theme.highlight, 0.9);
      ctx.shadowBlur = 6;
      ctx.fillStyle = rgba(theme.highlight, 0.8);
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

window.ZEN_THEMES = ZEN_THEMES;
window.ZenRenderer = ZenRenderer;

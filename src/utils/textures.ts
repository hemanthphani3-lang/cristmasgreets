import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const textureCache = new Map<string, THREE.CanvasTexture>();

function getOrCreate(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = textureCache.get(key);
  if (hit) return hit;
  const tex = builder();
  textureCache.set(key, tex);
  return tex;
}

/** Deterministic pseudo-random helper */
function hash2(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Rich warm oak plank flooring texture + bump */
export function getOakFloorTextures(repeatX = 4, repeatY = 3) {
  const map = getOrCreate(`oak-map-${repeatX}-${repeatY}`, () => {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#4e311d';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 180 + Math.floor(hash2(r * 13) * 80);
      for (let col = -1; col < 3; col++) {
        const px = col * 256 + offset;
        const tone = 0.85 + hash2(r * 31 + col * 17) * 0.3;
        const rr = Math.floor(92 * tone);
        const gg = Math.floor(56 * tone);
        const bb = Math.floor(33 * tone);
        ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        ctx.fillRect(px + 2, y + 2, 252, rowH - 4);

        // Wood grain streaks
        for (let g = 0; g < 18; g++) {
          const gy = y + 3 + hash2(r * 101 + col * 43 + g * 7) * (rowH - 6);
          ctx.strokeStyle =
            g % 2 === 0
              ? `rgba(42, 22, 10, ${0.14 + hash2(g * 3 + r) * 0.16})`
              : `rgba(148, 98, 60, ${0.08 + hash2(g * 5 + col) * 0.1})`;
          ctx.lineWidth = 1 + hash2(g * 11) * 1.6;
          ctx.beginPath();
          ctx.moveTo(px + 2, gy);
          ctx.bezierCurveTo(
            px + 80,
            gy + (hash2(g + r) - 0.5) * 6,
            px + 170,
            gy + (hash2(g + col) - 0.5) * 6,
            px + 254,
            gy
          );
          ctx.stroke();
        }
        // Plank edge seam
        ctx.fillStyle = 'rgba(20, 10, 5, 0.72)';
        ctx.fillRect(px, y, 2, rowH);
      }
      ctx.fillStyle = 'rgba(18, 9, 4, 0.78)';
      ctx.fillRect(0, y, 512, 2);
    }
    return finalizeTexture(c, repeatX, repeatY, true);
  });

  const bumpMap = getOrCreate(`oak-bump-${repeatX}-${repeatY}`, () => {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 180 + Math.floor(hash2(r * 13) * 80);
      for (let g = 0; g < 16; g++) {
        const gy = y + hash2(r * 57 + g * 19) * rowH;
        ctx.strokeStyle = `rgba(120,120,120,0.45)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(512, gy);
        ctx.stroke();
      }
      ctx.fillStyle = '#242424';
      ctx.fillRect(0, y, 512, 3);
      for (let col = -1; col < 3; col++) {
        ctx.fillRect(col * 256 + offset, y, 3, rowH);
      }
    }
    return finalizeTexture(c, repeatX, repeatY, false);
  });

  return { map, bumpMap };
}

/** Cozy brick & chimney masonry */
export function getBrickTextures(repeatX = 2, repeatY = 3, sootDark = false) {
  const key = `${sootDark ? 'soot-' : ''}brick-${repeatX}-${repeatY}`;
  const map = getOrCreate(`${key}-map`, () => {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = sootDark ? '#1a1412' : '#4a3f37';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 12;
    const cols = 4;
    const rh = 512 / rows;
    const cw = 512 / cols;

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 4;
        const by = r * rh + 4;
        const v = hash2(r * 23 + col * 41);
        if (sootDark) {
          const base = Math.floor(42 + v * 34);
          ctx.fillStyle = `rgb(${base + 14}, ${base + 2}, ${base - 4})`;
        } else {
          const rr = Math.floor(118 + v * 46);
          const gg = Math.floor(54 + v * 28);
          const bb = Math.floor(44 + v * 20);
          ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        }
        ctx.beginPath();
        ctx.roundRect(bx, by, cw - 8, rh - 8, 5);
        ctx.fill();

        // Subtle weathering specks
        for (let s = 0; s < 14; s++) {
          ctx.fillStyle =
            s % 2 === 0 ? 'rgba(20,10,8,0.18)' : 'rgba(235,215,190,0.08)';
          ctx.fillRect(
            bx + hash2(r * 9 + s * 17 + col) * (cw - 14),
            by + hash2(r * 15 + s * 3 + col) * (rh - 12),
            6,
            4
          );
        }
      }
    }
    return finalizeTexture(c, repeatX, repeatY, true);
  });

  const bumpMap = getOrCreate(`${key}-bump`, () => {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#252525';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12;
    const cols = 4;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 4;
        const by = r * rh + 4;
        const v = Math.floor(180 + hash2(r * 23 + col * 41) * 50);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw - 8, rh - 8, 5);
        ctx.fill();
      }
    }
    return finalizeTexture(c, repeatX, repeatY, false);
  });

  return { map, bumpMap };
}

/** Hearth river-stone texture (soft organic Alpine masonry) */
export function getStoneTextures(repeatX = 2, repeatY = 2) {
  const map = getOrCreate(`stone-map-v2-${repeatX}-${repeatY}`, () => {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#3d3630';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      let x = -((r % 2) * 52 + hash2(r * 13.7) * 28);
      let col = 0;
      while (x < 540) {
        const w = 78 + hash2(r * 31 + col * 19) * 68;
        const v = hash2(r * 17 + col * 43);
        const rr = Math.floor(88 + v * 34);
        const gg = Math.floor(78 + v * 28);
        const bb = Math.floor(68 + v * 24);
        const grad = ctx.createRadialGradient(
          x + w * 0.42,
          y + rh * 0.35,
          4,
          x + w * 0.5,
          y + rh * 0.5,
          w * 0.65
        );
        grad.addColorStop(0, `rgb(${rr + 14},${gg + 12},${bb + 10})`);
        grad.addColorStop(1, `rgb(${rr - 12},${gg - 12},${bb - 11})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, w - 8, rh - 8, 16);
        ctx.fill();

        // Gentle mineral grain
        for (let s = 0; s < 10; s++) {
          ctx.fillStyle = s % 2 === 0 ? 'rgba(255,240,220,0.04)' : 'rgba(20,16,14,0.08)';
          ctx.fillRect(
            x + 10 + hash2(r * 7 + col * 11 + s * 5) * (w - 22),
            y + 10 + hash2(r * 19 + col * 3 + s * 9) * (rh - 20),
            6,
            4
          );
        }
        x += w;
        col++;
      }
    }
    return finalizeTexture(c, repeatX, repeatY, true);
  });

  return { map, bumpMap: map };
}

/** Woven crimson & gold heirloom Christmas rug */
export function getRugTexture(): THREE.CanvasTexture {
  return getOrCreate('heirloom-rug', () => {
    const [c, ctx] = createCanvas(512, 384);
    // Deep crimson field
    ctx.fillStyle = '#5c141d';
    ctx.fillRect(0, 0, 512, 384);

    // Subtle fabric weave
    ctx.fillStyle = 'rgba(255,220,175,0.04)';
    for (let y = 0; y < 384; y += 4) ctx.fillRect(0, y, 512, 1);
    for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 384);

    // Outer cream/gold borders
    ctx.strokeStyle = '#d7b269';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 512 - 36, 384 - 36);

    ctx.strokeStyle = '#183d2e';
    ctx.lineWidth = 18;
    ctx.strokeRect(38, 38, 512 - 76, 384 - 76);

    ctx.strokeStyle = '#e7c985';
    ctx.lineWidth = 4;
    ctx.strokeRect(54, 54, 512 - 108, 384 - 108);

    // Diamond Nordic border motifs
    ctx.fillStyle = '#ead092';
    for (let x = 76; x < 440; x += 28) {
      drawDiamond(ctx, x, 38, 6);
      drawDiamond(ctx, x, 384 - 38, 6);
    }
    for (let y = 70; y < 320; y += 28) {
      drawDiamond(ctx, 38, y, 6);
      drawDiamond(ctx, 512 - 38, y, 6);
    }

    // Center medallion
    ctx.save();
    ctx.translate(256, 192);
    ctx.fillStyle = '#1b4130';
    ctx.beginPath();
    ctx.ellipse(0, 0, 96, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dfb96e';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#7b1c26';
    ctx.beginPath();
    ctx.ellipse(0, 0, 64, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2d99d';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 8-point star
    ctx.fillStyle = '#ebd08f';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(7, -8);
      ctx.lineTo(0, 0);
      ctx.lineTo(-7, -8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    return finalizeTexture(c, 1, 1, true);
  });
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
}

/** Gift wrap textures for each festive pattern */
export function getGiftWrapTexture(
  wrapColor: string,
  accentColor: string,
  pattern: 'stripe' | 'plaid' | 'dots' | 'stars' | 'velvet'
): THREE.CanvasTexture {
  return getOrCreate(`gift-${wrapColor}-${accentColor}-${pattern}`, () => {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = wrapColor;
    ctx.fillRect(0, 0, 256, 256);

    if (pattern === 'stripe') {
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 10;
      for (let i = -256; i < 512; i += 36) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 256, 256);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 4;
      for (let i = -256; i < 512; i += 36) {
        ctx.beginPath();
        ctx.moveTo(i + 16, 0);
        ctx.lineTo(i + 272, 256);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (pattern === 'plaid') {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 256; i += 64) {
        ctx.fillRect(i, 0, 20, 256);
        ctx.fillRect(0, i, 256, 20);
      }
      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.55;
      for (let i = 32; i < 256; i += 64) {
        ctx.fillRect(i, 0, 4, 256);
        ctx.fillRect(0, i, 256, 4);
      }
      ctx.globalAlpha = 1;
    } else if (pattern === 'dots') {
      ctx.fillStyle = accentColor;
      for (let y = 16; y < 256; y += 36) {
        for (let x = 16; x < 256; x += 36) {
          const shift = Math.floor(y / 36) % 2 === 0 ? 0 : 18;
          ctx.beginPath();
          ctx.arc((x + shift) % 256, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (pattern === 'stars') {
      ctx.fillStyle = accentColor;
      for (let i = 0; i < 24; i++) {
        const x = hash2(i * 19.3) * 240 + 8;
        const y = hash2(i * 37.1) * 240 + 8;
        const r = 6 + hash2(i * 7.7) * 5;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(hash2(i) * Math.PI);
        ctx.beginPath();
        for (let p = 0; p < 4; p++) {
          const a = (p * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.35, Math.sin(a + Math.PI / 4) * r * 0.35);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Velvet subtle sheen noise
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle =
          i % 2 === 0 ? 'rgba(255,220,170,0.05)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(hash2(i * 13) * 256, hash2(i * 29) * 256, 4, 4);
      }
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      for (let i = 0; i < 256; i += 48) {
        ctx.beginPath();
        ctx.arc(i, i, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    return finalizeTexture(c, 1, 1, true);
  });
}

/** Knitted wool pattern for Christmas stockings & blankets */
export function getKnitTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  return getOrCreate(`knit-${colorA}-${colorB}`, () => {
    const [c, ctx] = createCanvas(128, 128);
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      const band = (y / 8) % 4 === 0;
      ctx.strokeStyle = band ? colorB : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      for (let x = 0; x < 128; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y + 6);
        ctx.lineTo(x + 8, y);
        ctx.stroke();
      }
    }
    return finalizeTexture(c, 2, 2, true);
  });
}

/** Painted winter landscape art for frame above mantle */
export function getWinterPaintingTexture(): THREE.CanvasTexture {
  return getOrCreate('winter-painting', () => {
    const [c, ctx] = createCanvas(512, 320);
    const sky = ctx.createLinearGradient(0, 0, 0, 210);
    sky.addColorStop(0, '#0f1f3d');
    sky.addColorStop(0.55, '#2b476b');
    sky.addColorStop(1, '#d2b48c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 320);

    // Soft moon
    const moon = ctx.createRadialGradient(360, 74, 4, 360, 74, 54);
    moon.addColorStop(0, '#fff7dc');
    moon.addColorStop(0.4, 'rgba(255,241,196,0.65)');
    moon.addColorStop(1, 'rgba(255,241,196,0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(360, 74, 54, 0, Math.PI * 2);
    ctx.fill();

    // Distant mountains
    ctx.fillStyle = '#334866';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.lineTo(100, 125);
    ctx.lineTo(220, 185);
    ctx.lineTo(340, 118);
    ctx.lineTo(445, 168);
    ctx.lineTo(512, 132);
    ctx.lineTo(512, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();

    // Rolling snow hills
    ctx.fillStyle = '#dce7f2';
    ctx.beginPath();
    ctx.moveTo(0, 224);
    ctx.quadraticCurveTo(160, 182, 310, 232);
    ctx.quadraticCurveTo(430, 198, 512, 222);
    ctx.lineTo(512, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();

    // Cozy cottage silhouette
    ctx.fillStyle = '#4f3524';
    ctx.fillRect(218, 198, 54, 34);
    ctx.fillStyle = '#edf3f8';
    ctx.beginPath();
    ctx.moveTo(208, 200);
    ctx.lineTo(245, 174);
    ctx.lineTo(282, 200);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffcf6e';
    ctx.fillRect(228, 210, 11, 11);
    ctx.fillRect(251, 210, 11, 11);

    // Stylized pine trees
    const drawPine = (x: number, y: number, s: number) => {
      ctx.fillStyle = '#152d26';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y - s * (0.95 - i * 0.22));
        ctx.lineTo(x - s * (0.34 - i * 0.05), y - s * (0.28 - i * 0.14));
        ctx.lineTo(x + s * (0.34 - i * 0.05), y - s * (0.28 - i * 0.14));
        ctx.closePath();
        ctx.fill();
      }
    };
    drawPine(82, 240, 82);
    drawPine(124, 248, 60);
    drawPine(395, 245, 76);
    drawPine(440, 250, 56);

    // Fine snow dots
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc(hash2(i * 5.2) * 512, hash2(i * 9.8) * 300, 1 + hash2(i) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    return finalizeTexture(c, 1, 1, true);
  });
}

/** Soft circular glowing snowflake/bokeh sprite texture */
export function getSoftGlowTexture(): THREE.CanvasTexture {
  return getOrCreate('soft-glow-sprite', () => {
    const [c, ctx] = createCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,250,240,0.85)');
    g.addColorStop(0.65, 'rgba(220,235,255,0.24)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  });
}

/** Soft crystalline sparkle star sprite */
export function getSparkleTexture(): THREE.CanvasTexture {
  return getOrCreate('sparkle-sprite', () => {
    const [c, ctx] = createCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 24);
    g.addColorStop(0, 'rgba(255,248,215,1)');
    g.addColorStop(0.35, 'rgba(255,214,115,0.65)');
    g.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = 'rgba(255,252,235,0.95)';
    ctx.beginPath();
    ctx.moveTo(32, 4);
    ctx.lineTo(35, 29);
    ctx.lineTo(60, 32);
    ctx.lineTo(35, 35);
    ctx.lineTo(32, 60);
    ctx.lineTo(29, 35);
    ctx.lineTo(4, 32);
    ctx.lineTo(29, 29);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  });
}

/** Subtle frosted wallpaper / wainscoting tone for cozy room walls */
export function getWallPlasterTexture(): THREE.CanvasTexture {
  return getOrCreate('wall-plaster', () => {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#243638';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255,235,200,0.025)' : 'rgba(8,14,18,0.04)';
      ctx.fillRect(hash2(i * 7.1) * 256, hash2(i * 19.3) * 256, 8, 8);
    }
    return finalizeTexture(c, 3, 2, true);
  });
}

/** Sparkling snow bump texture */
export function getSnowBumpTexture(): THREE.CanvasTexture {
  return getOrCreate('snow-bump', () => {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      const v = Math.floor(110 + hash2(i * 17.3) * 145);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      const r = 1 + hash2(i * 3.1) * 2.5;
      ctx.beginPath();
      ctx.arc(hash2(i * 9.7) * 256, hash2(i * 23.1) * 256, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return finalizeTexture(c, 12, 12, false);
  });
}

export function disposeAllProceduralTextures() {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}

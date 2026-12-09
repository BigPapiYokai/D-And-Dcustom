// Procedural battle-map generator: describe a place ("goblin cave with a
// pool", "forest ambush", "tavern brawl") and get a gridded map image for it.
// Output is an 800x800 SVG (20x20 cells of 40px, matching MapGrid) returned
// as a data URL ready to use as a page background. Everything is snapped to
// the 40px cell grid so movement squares line up with the drawing.

const SIZE = 800;
const CELL = 40;
const CELLS = 20;

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function detectBiome(promptText) {
  const p = (promptText || '').toLowerCase();
  if (/tavern|inn\b|innkeep|bar\b|pub\b/.test(p)) return 'tavern';
  if (/forest|woods|jungle|grove|thicket/.test(p)) return 'forest';
  if (/cave|cavern|grotto|underdark/.test(p)) return 'cave';
  if (/desert|sand|dune|oasis|badlands/.test(p)) return 'desert';
  if (/snow|tundra|frost|ice|glacier/.test(p)) return 'snow';
  if (/swamp|bog|marsh|fen\b/.test(p)) return 'swamp';
  if (/town|village|city|hamlet|market square/.test(p)) return 'town';
  if (/castle|fort|keep|tower|bastion/.test(p)) return 'castle';
  if (/ship|boat|deck|pirate|galley/.test(p)) return 'ship';
  if (/mountain|peak|cliff|highland/.test(p)) return 'mountain';
  return 'dungeon';
}

export function generateMapBackground(promptText, seed) {
  const biome = detectBiome(promptText);
  const seedNum = (seed !== undefined ? seed : hashSeed(promptText || biome)) >>> 0;
  const R = mulberry32(seedNum);
  const ri = (min, max) => min + Math.floor(R() * (max - min + 1));
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const cell = () => ri(0, CELLS - 1);

  const el = [];
  const rect = (x, y, w, h, fill, extra = '') =>
    el.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`);
  const circle = (cx, cy, r, fill, extra = '') =>
    el.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`);
  const ellipse = (cx, cy, rx, ry, fill, extra = '') =>
    el.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`);
  const line = (x1, y1, x2, y2, stroke, w = 2) =>
    el.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}"/>`);
  const poly = (pts, fill, extra = '') =>
    el.push(`<polygon points="${pts}" fill="${fill}" ${extra}/>`);
  const gridOverlay = () => {
    let g = '';
    for (let i = 0; i <= CELLS; i++) {
      const strong = i % 5 === 0;
      const p = i * CELL;
      g += `<line x1="${p}" y1="0" x2="${p}" y2="${SIZE}" stroke="rgba(230,210,160,${strong ? 0.5 : 0.22})" stroke-width="${strong ? 2 : 1}"/>`;
      g += `<line x1="0" y1="${p}" x2="${SIZE}" y2="${p}" stroke="rgba(230,210,160,${strong ? 0.5 : 0.22})" stroke-width="${strong ? 2 : 1}"/>`;
    }
    el.push(g);
  };
  const barrel = (cx, cy) => {
    circle(cx, cy, 15, '#7a5327');
    circle(cx, cy, 15, 'none', 'stroke="#4a3113" stroke-width="3"');
    line(cx - 13, cy - 6, cx + 13, cy - 6, '#4a3113', 2);
    line(cx - 13, cy + 6, cx + 13, cy + 6, '#4a3113', 2);
  };
  const crate = (cx, cy) => {
    rect(cx - 18, cy - 18, 36, 36, '#8a6a3b', 'stroke="#5d441f" stroke-width="3"');
    line(cx - 18, cy - 18, cx + 18, cy + 18, '#5d441f', 3);
    line(cx + 18, cy - 18, cx - 18, cy + 18, '#5d441f', 3);
  };
  const tree = (cx, cy, s = 1) => {
    rect(cx - 4 * s, cy + 6 * s, 8 * s, 16 * s, '#5d4020');
    circle(cx, cy - 8 * s, 20 * s, '#27511f');
    circle(cx - 12 * s, cy + 2 * s, 14 * s, '#2f6126');
    circle(cx + 12 * s, cy + 2 * s, 14 * s, '#234a1c');
  };
  const pineSnow = (cx, cy) => {
    poly(`${cx},${cy - 34} ${cx - 22},${cy + 6} ${cx + 22},${cy + 6}`, '#1f4433');
    poly(`${cx},${cy - 34} ${cx - 11},${cy - 10} ${cx + 11},${cy - 10}`, '#eef3f6');
    rect(cx - 3, cy + 4, 6, 12, '#4a3320');
  };
  const rock = (cx, cy, s = 1) => {
    poly(`${cx - 16 * s},${cy + 8 * s} ${cx - 6 * s},${cy - 12 * s} ${cx + 10 * s},${cy - 8 * s} ${cx + 17 * s},${cy + 9 * s}`, '#6f6a63', 'stroke="#454038" stroke-width="2"');
  };

  if (biome === 'dungeon' || biome === 'cave') {
    const isCave = biome === 'cave';
    rect(0, 0, SIZE, SIZE, isCave ? '#232028' : '#2e2822');
    // stone tile variation
    for (let i = 0; i < 90; i++) {
      rect(cell() * CELL, cell() * CELL, CELL, CELL, pick(['rgba(255,255,255,0.03)', 'rgba(0,0,0,0.08)']));
    }
    // rooms
    const rooms = [];
    const roomCount = ri(3, 5);
    for (let i = 0; i < roomCount; i++) {
      const w = ri(3, 6) * CELL;
      const h = ri(3, 5) * CELL;
      const x = ri(0, Math.max(0, CELLS - w / CELL - 1)) * CELL;
      const y = ri(0, Math.max(0, CELLS - h / CELL - 1)) * CELL;
      rooms.push({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 });
    }
    // corridors first (under room floors edges fine)
    for (let i = 1; i < rooms.length; i++) {
      const a = rooms[i - 1];
      const b = rooms[i];
      rect(Math.min(a.cx, b.cx) - 20, a.cy - 20, Math.abs(b.cx - a.cx) + 40, 40, isCave ? '#3a3540' : '#453b30');
      rect(b.cx - 20, Math.min(a.cy, b.cy) - 20, 40, Math.abs(b.cy - a.cy) + 40, isCave ? '#3a3540' : '#453b30');
    }
    for (const r of rooms) {
      rect(r.x, r.y, r.w, r.h, isCave ? '#353039' : '#4d4335', `stroke="${isCave ? '#141118' : '#171310'}" stroke-width="7"`);
      // pillars
      circle(r.x + 40, r.y + 40, 13, '#5d5344', 'stroke="#2c251c" stroke-width="3"');
      circle(r.x + r.w - 40, r.y + r.h - 40, 13, '#5d5344', 'stroke="#2c251c" stroke-width="3"');
      // rug in some rooms
      if (R() > 0.45) {
        rect(r.x + 40, r.y + r.h / 2 - 30, Math.max(80, r.w - 120), 60, '#7d2a2a', 'opacity="0.85" stroke="#c9a227" stroke-width="3"');
      }
      // props
      const props = ri(1, 3);
      for (let k = 0; k < props; k++) {
        const px = r.x + ri(1, Math.max(1, r.w / CELL - 1)) * CELL - 20;
        const py = r.y + ri(1, Math.max(1, r.h / CELL - 1)) * CELL - 20;
        const which = pick(['barrel', 'crate', 'chest', 'torch']);
        if (which === 'barrel') barrel(px, py);
        else if (which === 'crate') crate(px, py);
        else if (which === 'chest') {
          rect(px - 20, py - 12, 40, 24, '#6b4a1f', 'stroke="#2e1f08" stroke-width="3"');
          rect(px - 20, py - 20, 40, 10, '#8a5f27', 'stroke="#2e1f08" stroke-width="3"');
          rect(px - 4, py - 8, 8, 12, '#c9a227');
        } else {
          circle(px, py, 7, '#ff9a2e');
          circle(px, py, 13, 'rgba(255,154,46,0.35)');
        }
      }
    }
    if (isCave) {
      // pool + crystals + stalactites
      ellipse(400, 420, 150, 80, '#274b5e');
      ellipse(400, 420, 110, 55, '#32617a');
      for (let i = 0; i < 7; i++) {
        const cx = cell() * CELL + 20;
        poly(`${cx},${ri(0, 90)} ${cx - 14},${ri(60, 140)} ${cx + 14},${ri(60, 140)}`, 'rgba(190,185,200,0.5)');
      }
      for (let i = 0; i < 5; i++) {
        const cx = cell() * CELL + 20;
        const cy = cell() * CELL + 20;
        poly(`${cx},${cy - 22} ${cx - 12},${cy + 16} ${cx + 12},${cy + 16}`, pick(['#7fd4e8', '#b48ce8', '#8ce8c0']), 'opacity="0.85"');
      }
    }
  } else if (biome === 'forest') {
    rect(0, 0, SIZE, SIZE, '#2e4a26');
    for (let i = 0; i < 70; i++) {
      ellipse(cell() * CELL + 20, cell() * CELL + 20, ri(20, 70), ri(14, 45), pick(['rgba(20,50,16,0.35)', 'rgba(90,140,60,0.28)', 'rgba(140,170,80,0.18)']));
    }
    // winding dirt path (left -> right)
    let py = ri(6, 13);
    const pathCells = new Set();
    for (let x = 0; x < CELLS; x++) {
      if (x > 0 && R() > 0.55) py = Math.max(1, Math.min(CELLS - 2, py + (R() > 0.5 ? 1 : -1)));
      pathCells.add(`${x},${py}`);
      circle(x * CELL + 20, py * CELL + 20, 24, '#8a6f47');
      circle(x * CELL + 20, py * CELL + 20, 15, '#9d8058');
    }
    for (let i = 0; i < 30; i++) {
      const cx = cell() * CELL + 20;
      const cy = cell() * CELL + 20;
      tree(cx, cy, 0.9 + R() * 0.5);
    }
    for (let i = 0; i < 12; i++) {
      const cx = cell() * CELL + 20;
      const cy = cell() * CELL + 20;
      if (R() > 0.5) rock(cx, cy, 0.8);
      else { circle(cx, cy, 12, '#3d6b30'); circle(cx - 10, cy + 4, 9, '#35652b'); }
    }
    // a stream if asked
    if (/river|stream|creek/.test((promptText || '').toLowerCase())) {
      let sy = ri(4, 15);
      for (let x = 0; x < CELLS; x++) {
        if (x > 0 && R() > 0.6) sy = Math.max(1, Math.min(CELLS - 2, sy + (R() > 0.5 ? 1 : -1)));
        ellipse(x * CELL + 20, sy * CELL + 20, 30, 20, '#3a6ea5');
      }
    }
  } else if (biome === 'tavern') {
    rect(0, 0, SIZE, SIZE, '#6b4a2b');
    for (let y = 0; y < SIZE; y += 40) rect(0, y, SIZE, 38, '#75532f');
    for (let i = 0; i < 26; i++) line(0, i * 32, SIZE, i * 32, 'rgba(40,24,8,0.35)', 2);
    // bar counter (top-left)
    rect(40, 40, 320, 80, '#4a3113', 'stroke="#241505" stroke-width="4"');
    rect(40, 40, 320, 22, '#8a6a3b');
    // fireplace (right wall)
    rect(700, 280, 70, 200, '#6f6a63', 'stroke="#3d3833" stroke-width="4"');
    circle(735, 380, 26, '#ff7a1e');
    circle(735, 380, 14, '#ffc23d');
    // tables + chairs + mugs
    const tables = 4 + ri(0, 2);
    for (let i = 0; i < tables; i++) {
      const tx = ri(1, 16) * CELL + 20;
      const ty = ri(4, 17) * CELL + 20;
      rect(tx - 55, ty - 35, 110, 70, '#7d5a33', 'stroke="#3d2710" stroke-width="3"');
      rect(tx - 55, ty - 35, 110, 18, '#93703f');
      circle(tx - 55, ty - 10, 11, '#5d4020');
      circle(tx + 55, ty + 50, 11, '#5d4020');
      circle(tx - 25, ty - 55, 11, '#5d4020');
      circle(tx + 25, ty + 12, 5, '#e8ddc0');
      circle(tx + 15, ty - 12, 5, '#e8ddc0');
    }
    barrel(80, 700);
    barrel(150, 640);
    rect(430, 600, 240, 120, '#7d2a2a', 'opacity="0.8"');
    rect(430, 600, 240, 120, 'none', 'stroke="#c9a227" stroke-width="3"');
  } else if (biome === 'desert') {
    rect(0, 0, SIZE, SIZE, '#d9b877');
    for (let i = 0; i < 40; i++) {
      ellipse(cell() * CELL, cell() * CELL, ri(50, 140), ri(16, 40), pick(['rgba(255,240,200,0.35)', 'rgba(180,140,80,0.30)']));
    }
    for (let i = 0; i < 10; i++) {
      const cx = cell() * CELL + 20;
      const cy = cell() * CELL + 20;
      rect(cx - 7, cy - 30, 14, 52, '#3e7a3a');
      rect(cx - 22, cy - 14, 10, 22, '#3e7a3a');
      rect(cx + 12, cy - 20, 10, 26, '#3e7a3a');
    }
    for (let i = 0; i < 8; i++) rock(cell() * CELL + 20, cell() * CELL + 20, 0.9);
    // bones
    const bx = cell() * CELL + 20;
    const by = cell() * CELL + 20;
    circle(bx, by, 12, '#e8e2d0');
    circle(bx - 4, by - 3, 3, '#2b2418');
    circle(bx + 4, by - 3, 3, '#2b2418');
    if (/oasis/.test((promptText || '').toLowerCase())) {
      ellipse(400, 400, 130, 80, '#3a7ca5');
      ellipse(400, 400, 90, 52, '#54a3c9');
      tree(280, 340, 1.2);
      tree(520, 450, 1.1);
    }
  } else if (biome === 'snow') {
    rect(0, 0, SIZE, SIZE, '#dde5ec');
    for (let i = 0; i < 50; i++) {
      ellipse(cell() * CELL, cell() * CELL, ri(40, 110), ri(16, 44), pick(['rgba(255,255,255,0.5)', 'rgba(170,190,210,0.35)']));
    }
    ellipse(560, 240, 120, 70, '#a8c8dd'); // frozen pond
    ellipse(560, 240, 70, 40, '#c4dcea');
    for (let i = 0; i < 16; i++) pineSnow(cell() * CELL + 20, cell() * CELL + 20);
    for (let i = 0; i < 8; i++) rock(cell() * CELL + 20, cell() * CELL + 20, 0.8);
    // footprint trail
    let py = ri(4, 15);
    for (let x = 0; x < CELLS; x++) {
      if (x > 0 && R() > 0.65) py = Math.max(1, Math.min(CELLS - 2, py + (R() > 0.5 ? 1 : -1)));
      ellipse(x * CELL + 14, py * CELL + 20, 7, 10, 'rgba(120,145,170,0.6)');
      ellipse(x * CELL + 28, py * CELL + 32, 7, 10, 'rgba(120,145,170,0.6)');
    }
  } else if (biome === 'swamp') {
    rect(0, 0, SIZE, SIZE, '#31402c');
    for (let i = 0; i < 14; i++) {
      ellipse(cell() * CELL, cell() * CELL, ri(40, 120), ri(24, 60), pick(['#22331f', '#2c4433', '#1d2c22']));
    }
    for (let i = 0; i < 12; i++) {
      const cx = cell() * CELL + 20;
      const cy = cell() * CELL + 20;
      line(cx, cy + 26, cx, cy - 30, '#3d332a', 7);
      line(cx, cy - 12, cx - 22, cy - 34, '#3d332a', 4);
      line(cx, cy - 18, cx + 20, cy - 40, '#3d332a', 4);
      circle(cx, cy - 34, 16, 'rgba(60,80,50,0.7)');
    }
    for (let i = 0; i < 26; i++) {
      const cx = cell() * CELL + 20;
      const cy = cell() * CELL + 20;
      line(cx, cy + 14, cx - 4, cy - 16, '#5d7a3a', 3);
      line(cx + 7, cy + 14, cx + 10, cy - 12, '#6d8a44', 3);
    }
    for (let i = 0; i < 18; i++) circle(cell() * CELL, cell() * CELL, 3, '#e8ff9a');
    // boardwalk
    let py = 10;
    for (let x = 0; x < CELLS; x++) {
      if (x > 2 && R() > 0.6) py = Math.max(2, Math.min(CELLS - 3, py + (R() > 0.5 ? 1 : -1)));
      rect(x * CELL, py * CELL + 8, 38, 24, '#7a5c38', 'stroke="#4a3517" stroke-width="2"');
    }
  } else if (biome === 'town') {
    rect(0, 0, SIZE, SIZE, '#4a6b35');
    for (let i = 0; i < 40; i++) ellipse(cell() * CELL, cell() * CELL, ri(24, 70), ri(14, 36), 'rgba(120,160,80,0.25)');
    // roads
    rect(0, 360, SIZE, 80, '#9d8058');
    rect(360, 0, 80, SIZE, '#9d8058');
    rect(360, 360, 80, 80, '#8a6f47');
    // well in square
    circle(400, 400, 26, '#8d8578', 'stroke="#4a443c" stroke-width="5"');
    circle(400, 400, 15, '#2c4a5e');
    const houses = 6;
    for (let i = 0; i < houses; i++) {
      const hx = ri(0, 15) * CELL + 20;
      const hy = pick([ri(0, 6), ri(13, 17)]) * CELL + 20;
      if (hx > 320 && hx < 480 && hy > 320 && hy < 480) continue;
      rect(hx - 45, hy - 15, 90, 70, pick(['#cbb98f', '#cdbb96', '#c4a87e', '#d8c8a8']));
      poly(`${hx - 58},${hy - 12} ${hx},${hy - 52} ${hx + 58},${hy - 12}`, pick(['#8a3b2a', '#6b4a2b', '#7d5a33']));
      rect(hx - 10, hy + 22, 20, 32, '#4a2f16');
      rect(hx - 32, hy + 8, 18, 18, '#ffe9a8', 'stroke="#4a2f16" stroke-width="2"');
      rect(hx + 16, hy + 8, 18, 18, '#ffe9a8', 'stroke="#4a2f16" stroke-width="2"');
    }
    if (/market|stall|fair/.test((promptText || '').toLowerCase())) {
      for (let i = 0; i < 4; i++) {
        const sx = 480 + i * 80;
        rect(sx - 30, 300, 60, 34, '#7a4a2a');
        poly(`${sx - 38},${300} ${sx},${268} ${sx + 38},${300}`, pick(['#b03a3a', '#3a6ea5', '#c9a227']));
      }
    }
  } else if (biome === 'castle') {
    rect(0, 0, SIZE, SIZE, '#5a5348');
    for (let x = 0; x < CELLS; x++) for (let y = 0; y < CELLS; y++) {
      if ((x + y) % 2 === 0) rect(x * CELL, y * CELL, CELL, CELL, 'rgba(255,255,255,0.04)');
    }
    // keep
    rect(300, 280, 200, 200, '#6f675c', 'stroke="#2c2822" stroke-width="8"');
    poly(`${300},${280} ${400},${210} ${500},${280}`, '#4a4238');
    rect(382, 410, 36, 70, '#241a10');
    rect(325, 315, 24, 30, '#ffe9a8');
    rect(452, 315, 24, 30, '#ffe9a8');
    // corner towers
    for (const [tx, ty] of [[70, 70], [730, 70], [70, 730], [730, 730]]) {
      circle(tx, ty, 52, '#6f675c', 'stroke="#2c2822" stroke-width="6"');
      circle(tx, ty, 30, '#7d766a');
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        rect(tx + Math.cos(ang) * 48 - 8, ty + Math.sin(ang) * 48 - 8, 16, 16, '#6f675c');
      }
    }
    // curtain walls
    rect(70, 52, 660, 24, '#6f675c');
    rect(70, 724, 660, 24, '#6f675c');
    rect(52, 70, 24, 660, '#6f675c');
    rect(724, 70, 24, 660, '#6f675c');
    // gate + path
    rect(360, 0, 80, 120, '#9d8058');
    rect(370, 640, 60, 160, '#9d8058');
    // banners
    rect(340, 230, 26, 70, '#8b1f1f');
    rect(434, 230, 26, 70, '#8b1f1f');
    if (/moat/.test((promptText || '').toLowerCase())) {
      rect(110, 110, 580, 580, 'none', 'stroke="#3a6ea5" stroke-width="26"');
    }
  } else if (biome === 'ship') {
    rect(0, 0, SIZE, SIZE, '#2c4a63');
    for (let i = 0; i < 24; i++) {
      const wx = cell() * CELL;
      const wy = cell() * CELL;
      poly(`${wx},${wy} ${wx + 26},${wy + 8} ${wx},${wy + 16}`, 'rgba(200,225,245,0.5)');
    }
    // deck
    rect(140, 120, 520, 560, '#8a6a3b', 'stroke="#4a3517" stroke-width="10"');
    for (let y = 160; y < 680; y += 40) line(140, y, 660, y, 'rgba(60,40,15,0.4)', 2);
    // mast + sail
    circle(400, 400, 18, '#5d4020');
    line(400, 180, 400, 620, '#5d4020', 6);
    poly(`${400},${210} ${400},${370} ${540},${290}`, '#e8ddc0');
    poly(`${400},${430} ${400},${580} ${530},${500}`, '#ddd0b2');
    // cannons + barrels + cargo
    for (const cy of [220, 320, 500, 590]) {
      rect(150, cy, 44, 20, '#3d3d3d');
      rect(606, cy, 44, 20, '#3d3d3d');
    }
    barrel(240, 620);
    barrel(560, 200);
    crate(250, 200);
    crate(555, 610);
  } else if (biome === 'mountain') {
    rect(0, 0, SIZE, SIZE, '#6f6a63');
    for (let i = 0; i < 30; i++) ellipse(cell() * CELL, cell() * CELL, ri(30, 90), ri(16, 40), 'rgba(0,0,0,0.10)');
    for (let i = 0; i < 7; i++) {
      const cx = ri(1, 18) * CELL + 20;
      const cy = ri(2, 15) * CELL + 20;
      const r = ri(70, 120);
      poly(`${cx},${cy - r} ${cx - r},${cy + r * 0.7} ${cx + r},${cy + r * 0.7}`, '#8d8578', 'stroke="#554e45" stroke-width="3"');
      poly(`${cx},${cy - r} ${cx - r * 0.38},${cy - r * 0.42} ${cx + r * 0.38},${cy - r * 0.42}`, '#eef3f6');
    }
    // switchback path
    let px = 0;
    let py = 720;
    for (let i = 0; i < 6; i++) {
      const nx = ri(1, 19) * CELL;
      const ny = Math.max(80, py - ri(80, 160));
      line(px, py, nx, ny, '#9d8058', 16);
      px = nx;
      py = ny;
    }
    for (let i = 0; i < 10; i++) pineSnow(cell() * CELL + 20, ri(14, 19) * CELL + 20);
  }

  gridOverlay();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${el.join('')}</svg>`;
  // Strict percent-encoding: encodeURIComponent alone leaves ( ) ' ! * ~
  // raw, and a raw ")" inside a CSS url(...) token terminates it early,
  // which makes the browser silently drop the whole background layer.
  const encoded = encodeURIComponent(svg).replace(
    /[!'()*]/g,
    (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()
  );
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SHEET = process.argv[2] || '/downloads/pathline-mark-sizes-66e9d5fd.png';
const OUT = path.join(__dirname, '../assets');
const BUILD = path.join(__dirname, '../build');

function alphaFromLuma(data, info, bbox) {
  const { width } = info; const C = info.channels;
  const w = bbox.width, h = bbox.height;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((bbox.top + y) * width + (bbox.left + x)) * C;
      const lum = (data[si] * 0.299 + data[si + 1] * 0.587 + data[si + 2] * 0.114);
      const a = Math.max(0, Math.min(255, Math.round((lum - 24) / (255 - 24) * 255)));
      const di = (y * w + x) * 4;
      out[di] = 255; out[di + 1] = 255; out[di + 2] = 255; out[di + 3] = a;
    }
  }
  return { buf: out, w, h };
}
function recolor(rgba, rgb) {
  const out = Buffer.from(rgba.buf);
  for (let i = 0; i < out.length; i += 4) { out[i] = rgb[0]; out[i + 1] = rgb[1]; out[i + 2] = rgb[2]; }
  return { buf: out, w: rgba.w, h: rgba.h };
}

(async () => {
  const { data, info } = await sharp(SHEET).raw().toBuffer({ resolveWithObject: true });
  // bbox of the large zoomed mark (left panel, x 60..420, y 550..770)
  let minX = 1e9, minY = 1e9, maxX = -1, maxY = -1;
  for (let y = 540; y < 790; y++) for (let x = 60; x < 430; x++) {
    const i = (y * info.width + x) * info.channels;
    if (data[i] > 150 && data[i + 1] > 150 && data[i + 2] > 150) {
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) throw new Error('mark not found');
  const bbox = { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  console.log('mark bbox', bbox);

  const white = alphaFromLuma(data, info, bbox);
  const pad = Math.round(Math.max(white.w, white.h) * 0.12);
  const side = Math.max(white.w, white.h) + pad * 2;
  const square = Buffer.alloc(side * side * 4);
  const ox = Math.round((side - white.w) / 2), oy = Math.round((side - white.h) / 2);
  for (let y = 0; y < white.h; y++) for (let x = 0; x < white.w; x++) {
    const si = (y * white.w + x) * 4, di = ((y + oy) * side + (x + ox)) * 4;
    square[di] = 255; square[di + 1] = 255; square[di + 2] = 255; square[di + 3] = white.buf[si + 3];
  }
  const base = sharp(square, { raw: { width: side, height: side, channels: 4 } });

  await base.clone().resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(OUT, 'mark-light.png'));
  const darkRgba = recolor({ buf: square, w: side, h: side }, [0x14, 0x14, 0x13]);
  await sharp(darkRgba.buf, { raw: { width: side, height: side, channels: 4 } }).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(OUT, 'mark-dark.png'));

  // app icon: charcoal rounded tile + mint mark
  const mintRgba = recolor({ buf: square, w: side, h: side }, [0x35, 0xE5, 0xB0]);
  const markPng = await sharp(mintRgba.buf, { raw: { width: side, height: side, channels: 4 } }).resize(300, 300, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const tile = Buffer.from('<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1C1C1A"/><stop offset="1" stop-color="#262623"/></linearGradient></defs><rect x="0" y="0" width="512" height="512" rx="116" fill="url(#g)"/><rect x="2" y="2" width="508" height="508" rx="114" fill="none" stroke="#35E5B0" stroke-opacity="0.18" stroke-width="3"/></svg>');
  const iconPng = await sharp(tile).composite([{ input: markPng, top: 106, left: 106 }]).png().toBuffer();
  fs.mkdirSync(BUILD, { recursive: true });
  fs.writeFileSync(path.join(BUILD, 'icon.png'), iconPng);

  // .ico with multiple sizes
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngs = [];
  for (const s of sizes) pngs.push(await sharp(iconPng).resize(s, s).png().toBuffer());
  const count = sizes.length;
  const header = Buffer.alloc(6 + count * 16);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(count, 4);
  let offset = header.length;
  const entries = [];
  sizes.forEach((s, i) => {
    const b = pngs[i];
    const e = Buffer.alloc(16);
    e.writeUInt8(s >= 256 ? 0 : s, 0); e.writeUInt8(s >= 256 ? 0 : s, 1);
    e.writeUInt8(0, 2); e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(b.length, 8); e.writeUInt32LE(offset, 12);
    offset += b.length; entries.push(e);
  });
  fs.writeFileSync(path.join(BUILD, 'icon.ico'), Buffer.concat([header, ...entries, ...pngs]));
  fs.writeFileSync(path.join(BUILD, 'icon-256.png'), pngs[pngs.length - 1]);
  console.log('wrote assets + build icons');
})().catch((e) => { console.error(e); process.exit(1); });

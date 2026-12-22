// Build a Windows .ico with uncompressed BMP entries (NSIS-friendly) from an SVG.
const sharp = require('sharp');
const fs = require('fs');
const sizes = [16, 24, 32, 48, 64, 128, 256];
(async () => {
  const svg = fs.readFileSync(process.argv[2] || 'build/icon.svg');
  const images = [];
  for (const s of sizes) {
    const { data } = await sharp(svg).resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // DIB: header 40 bytes + BGRA bottom-up + AND mask (1bpp, rows padded to 32 bits)
    const header = Buffer.alloc(40);
    header.writeUInt32LE(40, 0);
    header.writeInt32LE(s, 4);
    header.writeInt32LE(s * 2, 8);
    header.writeUInt16LE(1, 12);
    header.writeUInt16LE(32, 14);
    header.writeUInt32LE(0, 16);
    header.writeUInt32LE(s * s * 4 + Math.ceil(s / 32) * 4 * s, 20);
    const pixels = Buffer.alloc(s * s * 4);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const si = ((s - 1 - y) * s + x) * 4; // flip vertically
        const di = (y * s + x) * 4;
        pixels[di] = data[si + 2]; pixels[di + 1] = data[si + 1]; pixels[di + 2] = data[si]; pixels[di + 3] = data[si + 3];
      }
    }
    const maskRow = Math.ceil(s / 32) * 4;
    const mask = Buffer.alloc(maskRow * s, 0);
    images.push({ size: s, data: Buffer.concat([header, pixels, mask]) });
  }
  const count = images.length;
  const head = Buffer.alloc(6);
  const dir = Buffer.alloc(count * 16);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(count, 4);
  let offset = 6 + count * 16;
  const entries = [];
  let idx = 0;
  for (const img of images) {
    const e = dir.subarray(idx * 16, (idx + 1) * 16); idx++;
    e.writeUInt8(img.size >= 256 ? 0 : img.size, 0);
    e.writeUInt8(img.size >= 256 ? 0 : img.size, 1);
    e.writeUInt8(0, 2); e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(img.data.length, 8); e.writeUInt32LE(offset, 12);
    offset += img.data.length; entries.push(e);
  }
  fs.writeFileSync('build/icon.ico', Buffer.concat([head, dir, ...images.map((i) => i.data)]));
  console.log('wrote build/icon.ico', fs.statSync('build/icon.ico').size, 'bytes');
})();

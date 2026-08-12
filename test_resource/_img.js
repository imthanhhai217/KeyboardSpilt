/* Đọc/ghi PNG bằng zlib có sẵn của Node, không cần cài gì.
   Tách khỏi cut-by-geometry.js khi split-by-colour.js cần đúng bộ codec này —
   chép sang file thứ hai thì hai bản sẽ trôi khỏi nhau, mà lỗi codec ảnh thì
   biểu hiện ra là "phím cắt sai màu", rất khó lần ngược. */
const fs = require('fs'), path = require('path'), zlib = require('zlib');

/* ── PNG ──────────────────────────────────────────────────────────────── */
function readPNG(p){
  const buf = fs.readFileSync(p);
  let off = 8, W=0, H=0, bd=0, ct=0; const idat=[];
  while (off < buf.length){
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off+4, off+8);
    const data = buf.subarray(off+8, off+8+len);
    if (type === 'IHDR'){ W=data.readUInt32BE(0); H=data.readUInt32BE(4); bd=data[8]; ct=data[9]; }
    if (type === 'IDAT') idat.push(data);
    off += 12 + len;
  }
  if (bd !== 8) throw new Error('chỉ đọc được PNG 8-bit, ảnh này ' + bd);
  const ch = ct===2?3 : ct===6?4 : ct===0?1 : ct===4?2 : 0;
  if (!ch) throw new Error('colour type ' + ct + ' chưa hỗ trợ');
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = W*ch, out = Buffer.alloc(H*stride);
  let pos = 0;
  for (let y = 0; y < H; y++){
    const f = raw[pos++], line = raw.subarray(pos, pos+stride); pos += stride;
    const cur = out.subarray(y*stride, (y+1)*stride);
    const prev = y ? out.subarray((y-1)*stride, y*stride) : null;
    for (let i = 0; i < stride; i++){
      const a = i>=ch ? cur[i-ch] : 0, b = prev ? prev[i] : 0, c = (prev && i>=ch) ? prev[i-ch] : 0;
      let v = line[i];
      if (f===1) v += a; else if (f===2) v += b; else if (f===3) v += (a+b)>>1;
      else if (f===4){ const pp=a+b-c, pa=Math.abs(pp-a), pb=Math.abs(pp-b), pc=Math.abs(pp-c);
        v += (pa<=pb && pa<=pc) ? a : (pb<=pc ? b : c); }
      cur[i] = v & 255;
    }
  }
  // chuẩn hoá về RGB
  const rgb = Buffer.alloc(W*H*3);
  for (let i = 0; i < W*H; i++){
    if (ch >= 3){ rgb[i*3]=out[i*ch]; rgb[i*3+1]=out[i*ch+1]; rgb[i*3+2]=out[i*ch+2]; }
    else { rgb[i*3]=rgb[i*3+1]=rgb[i*3+2]=out[i*ch]; }
  }
  return { W, H, rgb };
}
const crcT = (() => { const t = new Int32Array(256);
  for (let n=0;n<256;n++){ let c=n; for (let k=0;k<8;k++) c = c&1 ? 0xEDB88320 ^ (c>>>1) : c>>>1; t[n]=c; }
  return t; })();
const crc = b => { let c = -1; for (let i=0;i<b.length;i++) c = crcT[(c ^ b[i]) & 255] ^ (c>>>8); return (c ^ -1) >>> 0; };
function chunk(type, data){
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const cc = Buffer.alloc(4); cc.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, cc]);
}
function writePNG(file, W, H, px, ch){        // ch = 3 (RGB) hoặc 4 (RGBA)
  const stride = W*ch, raw = Buffer.alloc(H*(stride+1));
  for (let y = 0; y < H; y++){
    raw[y*(stride+1)] = 0;
    px.copy(raw, y*(stride+1)+1, y*stride, (y+1)*stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = ch === 4 ? 6 : 2;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]));
}

/* Ảnh model trả về không phải lúc nào cũng PNG. Bộ đọc PNG thuần zlib ở trên
   giữ nguyên vì nó không cần cài gì; định dạng khác thì mượn Chrome decode —
   cùng con đường mà detect-frame.js / make-frame.js đang đi. */
function readImage(p){
  if (/\.png$/i.test(p)) return readPNG(p);
  const { execFileSync } = require('child_process');
  const out = execFileSync(process.execPath,
    [path.join(__dirname, '_decode.js'), p], { maxBuffer: 1 << 30 });
  const W = out.readUInt32LE(0), H = out.readUInt32LE(4);
  return { W, H, rgb: out.subarray(8) };
}


module.exports = { readPNG, writePNG, readImage };

#!/usr/bin/env node
/* Cắt phím bằng HÌNH HỌC ĐÃ BIẾT, không dò.

   Luồng vẽ đè có một thứ mà luồng sinh-mới không có: toạ độ 53 phím đã nằm sẵn
   trong `template-geometry.json`, và khung được dựng từ chính nó bằng một công
   thức đóng. Nên biên dạng phím không phải thứ phải đoán từ pixel — nó tính ra
   được:

       bx = x + trim, bw = w - 2·trim, r = min(bw,bh)·0.18
       thuộc phím  ⇔  sdRound(px, py, bx, by, bw, bh, r) < 0

   Không ngưỡng, không flood-fill, không phải tách chân vát khỏi bóng đổ. Pixel
   ngoài SDF thì không bao giờ được lấy, ở đó có bóng hay quầng cũng không đổi
   kết quả — câu hỏi "bóng đậm thì tách kiểu gì" biến mất chứ không phải được
   giải.

   ĐỔI LẠI PHẢI KIỂM TIỀN ĐỀ. Tất cả chỉ đúng nếu model không xê dịch gì. Tin
   suông thì lặng lẽ cắt lệch cả 53 phím mà không ai biết, tệ hơn hẳn dò sai —
   dò sai thì nhìn overlay là thấy.

   Phép kiểm phải đo ĐÚNG THỨ CẦN BIẾT, và chỗ này dễ hụt. Thước đầu tiên tôi
   dựng là "vành ngoài khuôn có còn pixel phím không"; nó chấm trượt `1.png` —
   đúng cái ảnh mà file geometry được dump ra từ đó. Lý do: `trim` cố ý co khuôn
   VÀO TRONG thân phím thật để nới khe cho khung tổng hợp, nên ở ảnh thật vành
   ngoài khuôn vẫn là phím, đúng thiết kế chứ không phải lệch.

   Thước đúng là KHOẢNG LỆCH giữa mép khuôn và mép phím thật, đo bằng cách bắn
   tia ngang/dọc trong lòng từng phím rồi tìm chỗ pixel thôi là phím:

     lệch > 0  phím thò RA NGOÀI khuôn   (khớp thì ≈ trim, vì trim co khuôn vào)
     lệch < 0  khuôn thò ra ngoài phím   (luôn là dấu hiệu xấu)

   Khớp thì trung vị ≈ trim và ĐỘ TÁN nhỏ. Lệch bố cục thì trung vị trôi và độ
   tán bung ra — chính độ tán mới là thứ tố cáo, không phải trị tuyệt đối.

   Dùng:  node test_resource/cut-by-geometry.js <ảnh.png> [--out thư_mục]
*/
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n);
  return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; };
const SRC = process.argv[2];
if (!SRC){ console.error('thiếu đường dẫn ảnh'); process.exit(1); }
const OUT = arg('out', path.join(__dirname, 'output'));
const GEOF = path.resolve(arg('geo', path.join(__dirname, 'frame-4-geometry.json')));
/* TRIM là TỈ LỆ cạnh ngắn của phím, không phải pixel — ảnh model trả về to nhỏ
   tuỳ lượt, một con số pixel cố định thì ở ảnh 1024px co nhiều gấp đôi ảnh
   2048px. Dấu dương co khuôn VÀO trong, âm nới RA ngoài.
   Mặc định 0: hộp trong `frame-*-geometry.json` đã ôm sát mép phím thật (dò
   bằng máy dò trên ảnh gốc, không phải hộp phình như geometry desktop cũ), nên
   không có gì để co. Lẹm viền thì cho số ÂM nhỏ, ví dụ --trim -0.01. */
const TRIM = parseFloat(arg('trim', '0'));
const PAD  = parseInt(arg('pad', '10'), 10);

const { readPNG, writePNG, readImage } = require('./_img.js');

const { sdRound, SUB, srgb2lin, lin2srgb } = require('./_geo.js');

/* ── chạy ─────────────────────────────────────────────────────────────── */
const img = readImage(SRC);
const geoRaw = JSON.parse(fs.readFileSync(GEOF, 'utf8'));

/* Hai dạng file hình học cùng tồn tại trong repo:
     - TỈ LỆ (`frame-*-geometry.json`): x,y,w,h là 0..1, kèm `aspect`. Đây là
       dạng dùng cho luồng hiện tại, vì ảnh model trả về không bao giờ đúng
       kích thước mình chọn — Gemini trả 1024px hay 2048px là tuỳ tham số, mà
       bắt buộc trùng khít pixel thì luồng gãy ngay ở bước đầu.
     - PIXEL (`template-geometry.json`, có `w`/`h`): dạng cũ, chỉ đúng cho đúng
       một ảnh. Vẫn đọc được để không phá luồng desktop cũ.
   Quy hết về pixel của ẢNH ĐANG CẮT rồi phần dưới không cần biết dạng nào. */
const normalized = geoRaw.keys.length > 0 && geoRaw.w === undefined;
const RADIUS = geoRaw.radiusRatio ?? 0.18;
if (normalized){
  const ar = img.W / img.H, want = geoRaw.aspect;
  const off = Math.abs(ar - want) / want;
  if (off > 0.02){
    console.error(`KHÔNG DÙNG ĐƯỢC: ảnh tỉ lệ ${ar.toFixed(3)}, khung ${want.toFixed(3)} — lệch ${(off*100).toFixed(1)}%.`);
    console.error('Model đã crop/pad ảnh. Hình học chỉ có nghĩa khi tỉ lệ khớp;');
    console.error('co giãn phi tỉ lệ để ép cho vừa thì mọi phím lệch một ít, cắt ra hỏng hết.');
    process.exit(2);
  }
}
const geo = { keys: geoRaw.keys.map(k => normalized
  ? { row: k.row, label: k.label, x: k.x*img.W, y: k.y*img.H, w: k.w*img.W, h: k.h*img.H }
  : k) };

// màu nền = trung vị vành ngoài 0.4%
const bg = (() => {
  const t = Math.max(2, Math.round(Math.min(img.W, img.H) * 0.004)), s = [[],[],[]];
  for (let y = 0; y < img.H; y++) for (let x = 0; x < img.W; x++){
    if (x >= t && x < img.W-t && y >= t && y < img.H-t) continue;
    const i = (y*img.W + x)*3;
    s[0].push(img.rgb[i]); s[1].push(img.rgb[i+1]); s[2].push(img.rgb[i+2]);
  }
  return s.map(a => { a.sort((p,q) => p-q); return a[a.length >> 1]; });
})();
const dist = i => Math.hypot(img.rgb[i]-bg[0], img.rgb[i+1]-bg[1], img.rgb[i+2]-bg[2]);

console.log(`ảnh   ${path.basename(SRC)}  ${img.W}×${img.H}`);
console.log(`nền   rgb(${bg.join(',')})`);
console.log(`khuôn ${geo.keys.length} phím từ ${path.basename(GEOF)}` +
            ` (${normalized ? 'tỉ lệ' : 'pixel'}), trim ${TRIM} × cạnh ngắn` +
            `, bo góc ${(RADIUS*100).toFixed(1)}%\n`);

fs.mkdirSync(OUT, { recursive: true });
const base = path.basename(SRC, path.extname(SRC));
const keyDir = path.join(OUT, base + '-keys');

// ngưỡng "là phím" cho bước chấm điểm: nửa đường tới độ lệch điển hình
const CAPD = 20;   // "là phím": xa nền hơn 20 — chân vát đạt, bóng đổ (Δ 2…11) thì không
const RING = 14;

const report = [], crops = [];
const overlay = Buffer.from(img.rgb);           // để vẽ đường biên khuôn lên

geo.keys.forEach((k, idx) => {
  const t  = TRIM * Math.min(k.w, k.h);          // tỉ lệ → pixel của chính ảnh này
  const bx = k.x + t, by = k.y + t;
  const bw = k.w - t*2, bh = k.h - t*2;
  const r  = Math.min(bw, bh) * RADIUS;

  const x0 = Math.max(0, Math.floor(bx) - PAD), y0 = Math.max(0, Math.floor(by) - PAD);
  const x1 = Math.min(img.W, Math.ceil(bx+bw) + PAD), y1 = Math.min(img.H, Math.ceil(by+bh) + PAD);
  const cw = x1-x0, ch = y1-y0;
  const out = Buffer.alloc(cw*ch*4);

  let inTot = 0, inCap = 0;
  for (let y = y0; y < y1; y++){
    for (let x = x0; x < x1; x++){
      let hit = 0;
      for (const [sx, sy] of SUB) if (sdRound(x+sx, y+sy, bx, by, bw, bh, r) < 0) hit++;
      const cov = hit / SUB.length;
      const si = (y*img.W + x)*3, oi = ((y-y0)*cw + (x-x0))*4;
      out[oi] = img.rgb[si]; out[oi+1] = img.rgb[si+1]; out[oi+2] = img.rgb[si+2];
      out[oi+3] = Math.round(cov * 255);
      if (cov > 0.9){ inTot++; if (dist(si) > CAPD) inCap++; }
    }
  }

  /* Khoảng lệch mép khuôn ↔ mép phím. Bắn tia từ trong lòng phím ra bốn phía,
     tại nhiều vị trí dọc mỗi cạnh, tránh bốn góc bo (0.25…0.75 chiều cạnh). */
  const isCap = (x, y) => x >= 0 && y >= 0 && x < img.W && y < img.H
                       && dist((Math.round(y)*img.W + Math.round(x))*3) > CAPD;
  const offs = [];
  const IN = 5;                                       // xuất phát 5px phía trong mép khuôn
  const march = (ex, ey, dx, dy) => {
    const sx = ex - dx*IN, sy = ey - dy*IN;
    if (!isCap(sx, sy)) return;                       // ngay trong mép đã không phải phím → phủ sẽ tố
    for (let t = 0; t <= RING*2; t++){
      if (!isCap(sx + dx*t, sy + dy*t)){ offs.push(t - IN); return; }
    }
  };
  for (let f = 0.25; f <= 0.7501; f += 0.125){        // tránh bốn góc bo
    const px = bx + bw*f, py = by + bh*f;
    march(px, by,       0, -1);                       // mép trên
    march(px, by + bh,  0, +1);                       // mép dưới
    march(bx,      py, -1,  0);                       // mép trái
    march(bx + bw, py, +1,  0);                       // mép phải
  }
  // khử ám nền ở dải bán trong suốt: src = phím·a + nền·(1−a) ⇒ phím = (src − nền(1−a))/a
  for (let p = 0; p < cw*ch; p++){
    const a = out[p*4+3] / 255;
    if (a > 0.02 && a < 0.98)
      for (let c = 0; c < 3; c++){
        const lin = (srgb2lin(out[p*4+c]) - srgb2lin(bg[c])*(1-a)) / a;
        out[p*4+c] = lin2srgb(Math.max(0, Math.min(1, lin)));
      }
  }
  /* GIỮ TRONG BỘ NHỚ, CHƯA GHI. Bản đầu ghi thẳng ra đĩa trong vòng lặp này rồi
     mới in phán quyết ở cuối — nên ảnh không khớp vẫn để lại 53 file lệch trong
     thư mục, cảnh báo thì nằm ở stdout. Ai mở thư mục trước thì dính trọn. Kiểm
     mà vẫn xuất hàng hỏng thì bằng không kiểm. */
  crops.push({ idx, cw, ch, out });

  const so = [...offs].sort((a,b) => a-b);
  report.push({ idx, row: k.row, cov: inCap/inTot,
    off: so.length ? so[so.length>>1] : NaN,
    spread: so.length > 3 ? so[Math.round(so.length*0.9)] - so[Math.round(so.length*0.1)] : NaN });

  // vẽ biên khuôn lên overlay, màu đỏ
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++){
    const sd = Math.abs(sdRound(x+0.5, y+0.5, bx, by, bw, bh, r));
    if (sd < 1.2){ const o = (y*img.W + x)*3; overlay[o]=255; overlay[o+1]=32; overlay[o+2]=32; }
  }
});
writePNG(path.join(OUT, base + '-geo-overlay.png'), img.W, img.H, overlay, 3);

/* ── báo cáo kiểm tiền đề ─────────────────────────────────────────────── */
const med = a => { const s = [...a].sort((x,y)=>x-y); return s[s.length>>1]; };
const pct = v => (v*100).toFixed(1) + '%';
const covs = report.map(r => r.cov);
const offs = report.map(r => r.off).filter(v => !isNaN(v));
const offMed = med(offs);
const so = [...offs].sort((a,b)=>a-b);
const offSpread = so[Math.round(so.length*0.9)] - so[Math.round(so.length*0.1)];

/* Chấm theo ĐỘ ĐỒNG ĐỀU, không theo một trị kỳ vọng cứng. Lệch mép tuyệt đối
   phụ thuộc nguồn ảnh: khung tổng hợp được vẽ bằng chính `trim` nên mép phím
   trùng mép khuôn (≈0), còn ảnh thật thì phím lấp đầy hộp chưa co (≈+trim).
   Cả hai đều khớp. Thứ tố cáo bố cục bị nắn là các phím lệch KHÁC NHAU. */
console.log('kiểm khớp khuôn ↔ ảnh');
console.log(`  phủ trong khuôn      trung vị ${pct(med(covs))}   thấp nhất ${pct(Math.min(...covs))}`);
console.log(`  lệch mép             trung vị ${offMed >= 0 ? '+' : ''}${offMed}px   tán giữa các phím ${offSpread}px`);

const bad = report.filter(r => r.cov < 0.97 || isNaN(r.off)
                              || Math.abs(r.off - offMed) > 4 || r.spread > 6)
                  .sort((a,b) => Math.abs(b.off-offMed) - Math.abs(a.off-offMed));
/* Phán quyết dựa vào hai thống kê TOÀN CỤC, không vào số phím bị gắn cờ. Một
   hai phím lệch lẻ tẻ là chuyện bình thường ở ảnh vẽ tay/model sinh — mép phím
   không thẳng tuyệt đối. Bố cục bị nắn thì độ tán bung ra trên cả bàn phím. */
const minCov = Math.min(...covs);
const ok = offSpread <= 4 && minCov >= 0.97;
const line = r => `     #${String(r.idx).padStart(2)} hàng ${r.row}  phủ ${pct(r.cov).padStart(6)}` +
  `  lệch ${isNaN(r.off) ? '  n/a' : ((r.off>=0?'+':'') + r.off).padStart(5)}px` +
  `  tán trong phím ${isNaN(r.spread) ? 'n/a' : r.spread + 'px'}`;
if (ok){
  console.log(`\n  → KHỚP. Lệch mép đồng đều trên cả ${report.length} phím, cắt theo hình học là hợp lệ.`);
  if (bad.length){
    console.log(`     (${bad.length} phím hơi lệch, không đủ để bác — soi nếu mép xấu:)`);
    bad.slice(0, 5).forEach(r => console.log(line(r)));
  }
} else {
  console.log(`\n  → KHÔNG KHỚP. ${bad.length}/${report.length} phím lệch khỏi khuôn:`);
  bad.slice(0, 10).forEach(r => console.log(line(r)));
  if (bad.length > 10) console.log(`     … và ${bad.length-10} phím nữa`);
  console.log('  → ảnh này không vẽ đè đúng khung. Phím cắt ra sẽ lệch.');
}

/* ── ghi phím: CHỈ khi đạt ────────────────────────────────────────────────
   Không đạt thì xoá luôn thư mục phím cũ. Bỏ lại kết quả của lần chạy trước
   còn nguy hơn không có gì: nó vẫn 53 file, vẫn đúng tên, chỉ sai nội dung. */
const FORCE = process.argv.includes('--force');
if (ok || FORCE){
  fs.mkdirSync(keyDir, { recursive: true });
  for (const f of fs.readdirSync(keyDir)) fs.unlinkSync(path.join(keyDir, f));
  crops.forEach(c => writePNG(path.join(keyDir, String(c.idx).padStart(2,'0') + '.png'),
                              c.cw, c.ch, c.out, 4));
  console.log(`\nphím  → ${keyDir}${FORCE && !ok ? '   ⚠ ghi vì --force, phím LỆCH' : ''}`);
} else {
  if (fs.existsSync(keyDir)){
    for (const f of fs.readdirSync(keyDir)) fs.unlinkSync(path.join(keyDir, f));
    fs.rmdirSync(keyDir);
    console.log(`\nphím  → KHÔNG ghi. Đã xoá ${keyDir} (kết quả lần chạy trước, lệch).`);
  } else {
    console.log('\nphím  → KHÔNG ghi.');
  }
  console.log('        Muốn ghi để soi thì thêm --force.');
}
console.log(`kiểm  → ${path.join(OUT, base + '-geo-overlay.png')}`);
process.exit(ok ? 0 : 1);

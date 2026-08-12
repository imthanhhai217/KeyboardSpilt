#!/usr/bin/env node
/* Cắt phím bằng KHOÁ MÀU: đọc vị trí phím từ vòng dấu magenta mà `make-frame.js
   --guide` đã vẽ sẵn vào khung và model được yêu cầu giữ nguyên.

   VÌ SAO KHÔNG DÙNG MÁY DÒ THEO NGƯỠNG. Máy dò cũ chấm theo khoảng cách tới
   nền, nên BÓNG ĐỔ — vốn tối hơn nền — bị tính vào phím và hộp phình ra. Đo
   trên ảnh có bóng đổ mềm chếch dưới-phải:

       máy dò theo khoảng cách tới nền   lệch hộp 6.6px, đỉnh 12px
       khoá màu, vòng dấu nằm trong khe  lệch hộp 0.2px

   Bóng đổ là XÁM. Nó không bao giờ magenta, nên không có đường nào lọt vào mặt
   nạ. Kể cả khi bóng phủ đè lên vòng dấu: magenta ở 45% bóng vẫn còn R và B
   trội hẳn G, vẫn bắt được.

   VÌ SAO VÒNG NẰM TRONG KHE, KHÔNG ĐÈ LÊN PHÍM. Vẽ đè lên phím thì cắt xong
   phím dính một vành magenta, gỡ ra là lẹm vào thân phím. Vòng nằm trong khe
   thì mép TRONG của nó chính là mép phím: lấy lòng vòng ra là được đúng phím,
   không dính màu dấu, không lẹm. Và vòng nằm ở nền — phần bị vứt đi khi cắt —
   nên nó không tốn gì cho sản phẩm cuối.

   KHOÁ MÀU CHO VỊ TRÍ, SDF CHO MÉP. Vùng lòng vòng là mặt nạ nhị phân, cắt
   thẳng theo nó thì mép răng cưa. Nên nó chỉ dùng để ĐO ra hộp phím, còn mép
   thì dựng lại bằng SDF chữ nhật bo góc với lấy mẫu phụ — cùng đường mà
   cut-by-geometry.js đi, nên chất lượng mép y hệt.

   Dùng:
     node test_resource/split-by-colour.js <ảnh model trả về>
     node test_resource/split-by-colour.js <ảnh> --key '#FF00FF' --tol 45
     node test_resource/split-by-colour.js <ảnh> --trim -0.004     # nới nếu lẹm viền
*/
const fs = require('fs'), path = require('path');
const { writePNG, readImage } = require('./_img.js');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n);
  return i > 0 && process.argv[i+1] ? process.argv[i+1] : d; };
const SRC = process.argv[2];
if (!SRC){ console.error('thiếu đường dẫn ảnh'); process.exit(1); }

const OUT  = arg('out', path.join(__dirname, 'output'));
const GEOF = path.resolve(arg('geo', path.join(__dirname, 'frame-4-geometry.json')));
const KEY  = arg('key', '#FF00FF');
/* Ngưỡng "là màu dấu": hai kênh mạnh của màu dấu phải vượt kênh yếu chừng này.
   Phát biểu theo HIỆU GIỮA CÁC KÊNH chứ không theo khoảng cách RGB tới màu dấu,
   vì bóng đổ và nén JPEG làm magenta tối đi và nhạt đi rất nhiều — khoảng cách
   thì trôi theo, còn "R và B đều vượt hẳn G" thì vẫn đúng. */
const TOL  = parseFloat(arg('tol', '45'));
/* Hai kiểu dấu, và kiểu thứ hai ra đời vì kiểu thứ nhất CHẾT trên ảnh thật.

   `ring`  — vòng mảnh quanh mỗi phím. Đo trên ảnh tổng hợp thì hoàn hảo (lệch
             0.2px), nhưng model thật KHÔNG GIỮ: nó đọc vòng như hoạ tiết trang
             trí rồi vẽ lại thành mấy dấu `+` rải rác trong khe. Một chi tiết
             mảnh, lặp 33 lần, không mang nghĩa gì với model — nó "dọn dẹp" là
             chuyện phải xảy ra.

   `bg`    — nguyên NỀN là màu khoá. Đây là thứ model có mọi lý do để giữ: nó
             không phải chi tiết mà là "màu nền của ảnh", và prompt vốn đã bắt
             giữ nguyên nền. Đúng nguyên lý phông xanh của điện ảnh.
             Bóng đổ đổ lên nền magenta thì thành magenta TỐI, vẫn magenta —
             nên vẫn bị loại khỏi phím, đúng thứ cần. */
let MODE = arg('mode', 'auto');
const TRIM = parseFloat(arg('trim', '0'));   // tỉ lệ cạnh ngắn; âm = nới khuôn ra
/* Lùi khuôn vào INSET pixel, tính bằng PIXEL TUYỆT ĐỐI chứ không theo tỉ lệ.
   Dải pha giữa vòng dấu và phím rộng 1-2px bất kể ảnh to nhỏ — nó là sản phẩm
   của khử răng cưa và nén JPEG, không phải của bố cục, nên không co giãn theo
   kích thước ảnh.
   Vì sao phải lùi: bước khử ám nền giả định pixel bán trong suốt = phím pha với
   NỀN XÁM, nhưng ngay sát vòng dấu nó pha với MAGENTA. Phép khử làm sai chỗ đó
   và để lại một vành hồng quanh mép phím — nhìn thấy rõ trên phím cắt ra. Lùi
   khuôn qua hết dải pha thì mọi pixel mà mặt nạ chạm tới đều là phím thuần, và
   vành hồng biến mất chứ không phải mờ đi. */
const INSET = parseFloat(arg('inset', '2'));
/* Lề quanh phím trong file PNG xuất ra. Để 3 chứ không phải 2 vì mép phím có
   một pixel bán trong suốt (khử răng cưa) — đo thật: pad 2 chỉ còn 1px trong
   suốt hoàn toàn, pad 3 cho đúng 2px, pad 4 cho 3px. */
const PAD  = parseInt(arg('pad', '3'), 10);
/* Tắt khử ám nền + khử hắt màu. Chỉ để GỠ LỖI: chạy hai lượt có/không rồi đo
   ám màu ở vành ngoài là biết hai bước đó đang gánh bao nhiêu, thay vì nhìn
   ảnh rồi đoán. Đừng dùng để xuất hàng. */
const RAW  = process.argv.includes('--raw');

const hex2rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2), 16));
const KEYC = hex2rgb(KEY);
// hai kênh mạnh và một kênh yếu của màu dấu, suy ra từ chính màu đó
const weak = KEYC.indexOf(Math.min(...KEYC));
const strong = [0,1,2].filter(i => i !== weak);

const { sdRound, SUB, srgb2lin, lin2srgb } = require('./_geo.js');

/* ── đọc ảnh + mặt nạ màu dấu ─────────────────────────────────────────────── */
const img = readImage(SRC);
const { W, H, rgb } = img;
const N = W*H;
const geo = JSON.parse(fs.readFileSync(GEOF, 'utf8'));
const RADIUS = geo.radiusRatio ?? 0.18;
const truth = geo.keys.map(k => ({ row: k.row, label: k.label,
  x: k.x*W, y: k.y*H, w: k.w*W, h: k.h*H }));

/* HAI ngưỡng, không phải một. `mark` (chặt) dùng để TÌM vòng — lỏng quá thì
   phím màu ấm cũng lọt vào. `taint` (lỏng, 35% ngưỡng chặt) dùng để định MÉP
   TRONG của vòng.
   Vì sao phải tách: giữa vòng magenta và mặt phím luôn có một dải pixel PHA
   (khử răng cưa, cộng nhoè do nén JPEG). Dải đó ám tím nhưng chưa đủ tím để
   qua ngưỡng chặt, nên nếu chỉ có một ngưỡng thì nó bị tính vào lòng phím và
   phím cắt ra hiện nguyên một VÀNH HỒNG quanh mép — đã thấy tận mắt trước khi
   sửa. Lấy lòng theo ngưỡng lỏng thì mép trong lùi vào qua hết dải pha. */
const mark = new Uint8Array(N), taint = new Uint8Array(N);
let nMark = 0;
const TOL_L = TOL * 0.35;
for (let i = 0, j = 0; i < N; i++, j += 3){
  const a = rgb[j+strong[0]], b = rgb[j+strong[1]], c = rgb[j+weak];
  if (a - c > TOL && b - c > TOL && Math.min(a,b) > 60){ mark[i] = 1; nMark++; }
  if (a - c > TOL_L && b - c > TOL_L) taint[i] = 1;
}

/* Tự nhận chế độ theo DIỆN TÍCH magenta — hai kiểu khung tự phân biệt được:
   nền khoá màu phủ ~35% ảnh, vòng dấu chỉ ~7%. Bắt người dùng nhớ --mode là
   một cái bẫy: quên cờ trên ảnh nền magenta thì cả cái nền thành một "vòng"
   khổng lồ và chẩn đoán lạc đề sang "thiếu 32 phím". */
if (MODE === 'auto') MODE = nMark > N * 0.15 ? 'bg' : 'ring';

console.log(`ảnh   ${path.basename(SRC)}  ${W}×${H}  chế độ ${MODE}`);
console.log(`dấu   ${KEY}  ${(nMark/N*100).toFixed(2)}% diện tích ảnh  (ngưỡng lệch kênh ${TOL})`);

if (nMark < N * 0.0005){
  /* Không có magenta nào — ảnh sinh từ khung xám thường. Thay vì bắt người
     dùng biết tên script thứ hai, chuyển thẳng cho cut-by-geometry.js: cùng
     một lệnh cắt được mọi loại khung, người dùng không phải nhớ khung nào đi
     với script nào. */
  console.log('      không có magenta — chuyển sang cắt theo hình học đã biết (cut-by-geometry.js)\n');
  const { spawnSync } = require('child_process');
  const pass = [];
  for (const f of ['out','geo','trim','pad']){
    const i = process.argv.indexOf('--' + f);
    if (i > 0 && process.argv[i+1]) pass.push('--' + f, process.argv[i+1]);
  }
  if (process.argv.includes('--force')) pass.push('--force');
  const r = spawnSync(process.execPath,
    [require('path').join(__dirname, 'cut-by-geometry.js'), SRC, ...pass],
    { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}

/* ── chế độ khoá NỀN: phím = mọi thứ KHÔNG phải màu khoá ──────────────────── */
/* Khai báo dùng chung cho cả hai chế độ. Bọc chúng vào trong nhánh `ring` thì
   nhánh `bg` chạy trước sẽ chạm `found` lúc nó còn trong vùng chết — script
   chết ngay sau dòng in mặt nạ, im lặng như thể không có gì. */
const stack = new Int32Array(N);
function flood(seed, test, seen, id){
  let sp = 0; stack[sp++] = seed; seen[seed] = id;
  let x0 = W, y0 = H, x1 = -1, y1 = -1, area = 0;
  while (sp){
    const i = stack[--sp], x = i % W, y = (i/W)|0;
    area++;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
    const nb = [x > 0 ? i-1 : -1, x < W-1 ? i+1 : -1, y > 0 ? i-W : -1, y < H-1 ? i+W : -1];
    for (const j of nb) if (j >= 0 && test(j) && !seen[j]){ seen[j] = id; stack[sp++] = j; }
  }
  return { x: x0, y: y0, w: x1-x0+1, h: y1-y0+1, area };
}
const rings = [], found = [], broken = [];

if (MODE === 'bg'){
  const stack2 = new Int32Array(N), seen = new Int32Array(N), caps = [];
  for (let s0 = 0; s0 < N; s0++){
    if (taint[s0] || seen[s0]) continue;
    let sp = 0; stack2[sp++] = s0; seen[s0] = caps.length + 1;
    let x0=W, y0=H, x1=-1, y1=-1, a0=0;
    while (sp){
      const i = stack2[--sp], x = i % W, y = (i/W)|0; a0++;
      if (x<x0)x0=x; if (x>x1)x1=x; if (y<y0)y0=y; if (y>y1)y1=y;
      const nb=[x>0?i-1:-1, x<W-1?i+1:-1, y>0?i-W:-1, y<H-1?i+W:-1];
      for (const j of nb) if (j>=0 && !taint[j] && !seen[j]){ seen[j]=caps.length+1; stack2[sp++]=j; }
    }
    if (a0 > N*0.0005 && x1-x0 > 8 && y1-y0 > 8)
      caps.push({ x:x0, y:y0, w:x1-x0+1, h:y1-y0+1, area:a0 });
  }
  found.push(...caps);
  console.log(`nền   khoá màu nền: ${caps.length} vùng không-phải-nền`);

  /* CẢNH BÁO bóng xám đục, không tự sửa. Lỗ hổng của khoá nền: bóng đổ kiểu
     nhân màu làm nền thành magenta tối — vẫn magenta, vẫn bị loại đúng; nhưng
     bóng vẽ bằng XÁM ĐỤC đè lên nền thì không phải magenta, bị tính vào phím
     và hộp phình ra ôm cả bóng. Vì mọi hộp phình giống nhau nên độ tán không
     tố cáo được — phải soi trực tiếp.
     Không tự cắt bỏ, vì màu đơn thuần không phân biệt nổi "dải xám là bóng"
     với "phím màu xám" — cắt mù thì phím xám thật bị lẹm oan. Chỉ đo và báo:
     vành 3px trong mép hộp mà vừa XA màu lõi phím vừa GẦN vô sắc thì khả năng
     cao là bóng dính vào hộp. */
  let shadowy = 0;
  for (const b of caps){
    const core = [[],[],[]];
    for (let y = b.y + (b.h*0.3|0); y < b.y + b.h*0.7; y += 2)
      for (let x = b.x + (b.w*0.3|0); x < b.x + b.w*0.7; x += 2){
        const i = (y*W+x)*3; core[0].push(rgb[i]); core[1].push(rgb[i+1]); core[2].push(rgb[i+2]);
      }
    const cc = core.map(a2 => { a2.sort((u,v)=>u-v); return a2[a2.length>>1]; });
    let sus = 0, tot = 0;
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++){
      const edge = x < b.x+3 || x >= b.x+b.w-3 || y < b.y+3 || y >= b.y+b.h-3;
      if (!edge) continue;
      const i = (y*W+x)*3; tot++;
      const dCore = Math.hypot(rgb[i]-cc[0], rgb[i+1]-cc[1], rgb[i+2]-cc[2]);
      const spread = Math.max(rgb[i],rgb[i+1],rgb[i+2]) - Math.min(rgb[i],rgb[i+1],rgb[i+2]);
      if (dCore > 100 && spread < 35) sus++;
    }
    if (tot && sus / tot > 0.15) shadowy++;
  }
  if (shadowy)
    console.log(`  ⚠  ${shadowy}/${caps.length} hộp có dải xám vô sắc dính mép — nghi model vẽ bóng` +
                ` XÁM ĐỤC lên nền magenta (hộp sẽ ôm cả bóng). Soi *-colour-overlay.png trước khi dùng.`);
}

/* ── vòng dấu → hộp phím ──────────────────────────────────────────────────── */
if (MODE === 'ring'){
const seenMark = new Int32Array(N);
for (let s = 0; s < N; s++){
  if (!mark[s] || seenMark[s]) continue;
  const b = flood(s, j => mark[j], seenMark, rings.length + 1);
  if (b.area > N*0.00003 && b.w > 8 && b.h > 8) rings.push(b);
}

/* Hộp phím = LÒNG vòng, loang từ tâm vòng qua pixel không-phải-dấu.
   Vòng HỞ thì phép loang thoát ra nền và trùm cả ảnh — bắt bằng cách so diện
   tích loang với hộp của chính vòng đó. Đây chính là kiểu hỏng phải bắt cho
   được: model vẽ đứt một đoạn vòng thì hai phím dính làm một, mà nếu không
   kiểm thì nó ra một file phím to gấp đôi trông vẫn "bình thường". */
const seenIn = new Int32Array(N);
rings.forEach((g, gi) => {
  const cx = Math.round(g.x + g.w/2), cy = Math.round(g.y + g.h/2);
  const seed = cy*W + cx;
  if (taint[seed] || seenIn[seed]) return;
  const b = flood(seed, j => !taint[j], seenIn, gi + 1);
  if (b.area > g.w * g.h * 1.05){ broken.push(gi); return; }   // loang thoát ra ngoài
  found.push(b);
});

}   // hết nhánh MODE === 'ring'

/* ── từ LÒNG VÒNG tới MÉP PHÍM THẬT ───────────────────────────────────────
   Bản đầu coi mép trong của vòng LÀ mép phím. Ảnh model thật bác điều đó: model
   giữ vòng đúng chỗ nhưng vẽ phím NHỎ LẠI, chừa một dải nền xám giữa vòng và
   mép phím. Cắt theo lòng vòng thì mỗi phím dính một viền xám quanh mép.

   Nên vòng đổi vai: nó không còn là thước đo mép phím, mà là CỬA SỔ chắc chắn
   chứa đúng một phím. Trong cửa sổ đó thì bài toán dễ hẳn — chỉ có một phím,
   nền quanh nó đồng nhất, và bóng đổ tuy tối hơn nền nhưng vẫn gần nền hơn hẳn
   so với mặt phím. Ngưỡng đặt ở 45% khoảng cách xa nhất trong cửa sổ tách được
   phím khỏi bóng mà không cần biết màu phím là gì.

   Vòng vẫn là thứ làm việc này chạy được: nếu dò trên cả ảnh thì bóng của phím
   này chạm phím kia và hai phím gộp làm một — đúng lỗi đang muốn tránh. Bị nhốt
   trong cửa sổ thì bóng không đi đâu được. */
function capBoxInside(win){
  const x0 = Math.max(0, win.x), y0 = Math.max(0, win.y);
  const x1 = Math.min(W-1, win.x + win.w - 1), y1 = Math.min(H-1, win.y + win.h - 1);
  /* Dùng nền TOÀN CỤC, không lấy mẫu trong cửa sổ. Bản đầu lấy trung vị vành
     trong của cửa sổ, tưởng là "chỗ chắc chắn không phải phím" — sai hẳn khi
     phím LẤP KÍN vòng, vì lúc đó trong cửa sổ không có nền nào để lấy mẫu và
     nó lấy trúng màu phím. Hậu quả: bản đồ khoảng cách đảo ngược, hộp phím co
     lại còn một mẩu, script báo "khe 184px" trên đúng cái ảnh hoàn hảo. */
  const bg = BG;

  const ww = x1-x0+1, hh = y1-y0+1;
  const dm = new Float32Array(ww*hh);
  const all = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++){
    const i = (y*W+x)*3;
    const d = Math.hypot(rgb[i]-bg[0], rgb[i+1]-bg[1], rgb[i+2]-bg[2]);
    dm[(y-y0)*ww + (x-x0)] = d; all.push(d);
  }
  all.sort((a,b)=>a-b);
  const dmax = all[Math.floor(all.length*0.95)];
  const th = Math.max(25, dmax * 0.45);   // bóng đổ nằm dưới, mặt phím nằm trên

  // thành phần liên thông lớn nhất — bỏ đốm nhiễu và mẩu vòng lọt vào
  const seen = new Uint8Array(ww*hh), st = new Int32Array(ww*hh);
  let best = null;
  for (let s = 0; s < ww*hh; s++){
    if (seen[s] || dm[s] <= th) continue;
    let sp = 0; st[sp++] = s; seen[s] = 1;
    let a0=ww, b0=hh, a1=-1, b1=-1, n=0;
    while (sp){
      const i = st[--sp], x = i%ww, y = (i/ww)|0; n++;
      if (x<a0)a0=x; if (x>a1)a1=x; if (y<b0)b0=y; if (y>b1)b1=y;
      const nb=[x>0?i-1:-1, x<ww-1?i+1:-1, y>0?i-ww:-1, y<hh-1?i+ww:-1];
      for (const j of nb) if (j>=0 && !seen[j] && dm[j] > th){ seen[j]=1; st[sp++]=j; }
    }
    if (!best || n > best.n) best = { x:a0+x0, y:b0+y0, w:a1-a0+1, h:b1-b0+1, n };
  }
  return best;
}

/* Nền toàn cục: trung vị vành ngoài ảnh, bỏ pixel màu dấu. Vành ngoài luôn là
   nền — phím không bao giờ chạm sát mép ảnh. */
const BG = (() => {
  const t = Math.max(2, Math.round(Math.min(W, H) * 0.006)), s3 = [[],[],[]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
    if (x >= t && x < W-t && y >= t && y < H-t) continue;
    if (taint[y*W + x]) continue;
    const i = (y*W + x)*3; s3[0].push(rgb[i]); s3[1].push(rgb[i+1]); s3[2].push(rgb[i+2]);
  }
  return s3.map(a => { a.sort((p,q)=>p-q); return a[a.length >> 1]; });
})();

const gaps = [];
for (let i = 0; MODE === 'ring' && i < found.length; i++){
  const cap = capBoxInside(found[i]);
  if (!cap) continue;
  gaps.push(Math.max(cap.x - found[i].x, cap.y - found[i].y,
                     (found[i].x + found[i].w) - (cap.x + cap.w),
                     (found[i].y + found[i].h) - (cap.y + cap.h)));
  cap.measured = true;   // hộp này là mép phím ĐO ĐƯỢC, không phải lòng vòng
  found[i] = cap;
}

/* ── ghép hộp đo được với hình học đã biết ───────────────────────────────── */
const used = new Set();
const pairs = truth.map(t => {
  const tc = [t.x + t.w/2, t.y + t.h/2];
  let best = -1, bd = Infinity;
  found.forEach((f, i) => {
    if (used.has(i)) return;
    const d = Math.hypot(f.x + f.w/2 - tc[0], f.y + f.h/2 - tc[1]);
    if (d < bd){ bd = d; best = i; }
  });
  if (best >= 0) used.add(best);
  return { t, f: best >= 0 ? found[best] : null, d: bd };
});

const matched = pairs.filter(p => p.f);
/* Chấm theo ĐỘ TÁN, không theo trị tuyệt đối. Model vẽ phím nhỏ đều 4px mỗi bên
   thì mọi phím lệch như nhau — cắt vẫn ra đúng phím, chỉ là phím thật nhỏ hơn
   khung một chút, và đó là thứ mình cắt chứ không phải thứ mình muốn ép. Bác ở
   đây là bác oan và người dùng không nhận được gì.
   Thứ thật sự tố cáo bố cục bị nắn là các phím lệch KHÁC NHAU: phím này trôi
   sang trái, phím kia phình ra. Nên đo p90−p10 của độ lệch CÓ DẤU trên từng
   chiều, và chỉ dùng trị tuyệt đối để cảnh báo chứ không để phán quyết. */
const signed = k => matched.map(p => p.f[k] - p.t[k]).sort((a,b)=>a-b);
const spreadOf = k => { const a = signed(k); return a.length > 3
  ? a[Math.round(a.length*0.9)] - a[Math.round(a.length*0.1)] : 0; };
const devSpread = Math.max(...['x','y','w','h'].map(spreadOf));
const devs = matched.flatMap(p => ['x','y','w','h'].map(k => Math.abs(p.f[k] - p.t[k])));
const devMean = devs.length ? devs.reduce((a,b)=>a+b,0)/devs.length : NaN;
const devMax  = devs.length ? Math.max(...devs) : NaN;

if (MODE === 'ring')
  console.log(`vòng  ${rings.length} vòng, ${found.length} vòng kín${broken.length ? `, ${broken.length} vòng HỞ` : ''}`);
if (gaps.length){
  const g = gaps.slice().sort((a,b)=>a-b);
  console.log(`hở    khe giữa vòng dấu và mép phím: trung vị ${g[g.length>>1]}px, lớn nhất ${g[g.length-1]}px` +
              (g[g.length>>1] > 2 ? '  ← model vẽ phím nhỏ hơn khung' : ''));
}
console.log(`khớp  ${matched.length}/${truth.length} phím ghép được với ${path.basename(GEOF)}`);
console.log(`lệch  so với hình học đã biết: TB ${devMean.toFixed(1)}px, lớn nhất ${devMax.toFixed(0)}px` +
            `  |  ĐỘ TÁN giữa các phím ${devSpread.toFixed(0)}px  ← đây mới là thước phán quyết`);

/* Ngưỡng phán quyết theo TỈ LỆ ảnh, không theo pixel — ảnh 1024px và 2048px thì
   cùng một sai lệch hình học cho ra số pixel gấp đôi nhau. 1% bề rộng phím là
   chỗ mà mép cắt bắt đầu nhìn thấy được. */
const tolPx = Math.max(3, truth[0].w * 0.06);
const ok = matched.length === truth.length && !broken.length
        && (MODE === 'bg' || rings.length === truth.length) && devSpread <= tolPx;

/* ── cắt ──────────────────────────────────────────────────────────────────── */
const base = path.basename(SRC, path.extname(SRC));
const keyDir = path.join(OUT, base + '-keys');
fs.mkdirSync(OUT, { recursive: true });

const overlay = Buffer.from(rgb);
const crops = [];
pairs.forEach((p, idx) => {
  if (!p.f) return;
  /* INSET chỉ dành cho hộp suy từ mặt nạ màu (lòng vòng, vùng không-magenta) —
     ở đó còn dải pha 1-2px phải lùi qua. Hộp đã ĐO mép thật thì chính là mép
     phím; lùi thêm là lẹm 2px vào thân phím, co thừa không đổi lấy gì. */
  const t = TRIM * Math.min(p.f.w, p.f.h) + (p.f.measured ? 0 : INSET);
  const bx = p.f.x + t, by = p.f.y + t, bw = p.f.w - t*2, bh = p.f.h - t*2;
  const r = Math.min(bw, bh) * RADIUS;

  const x0 = Math.max(0, Math.floor(bx) - PAD), y0 = Math.max(0, Math.floor(by) - PAD);
  const x1 = Math.min(W, Math.ceil(bx+bw) + PAD), y1 = Math.min(H, Math.ceil(by+bh) + PAD);
  const cw = x1-x0, ch = y1-y0;
  const out = Buffer.alloc(cw*ch*4);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++){
    let hit = 0;
    for (const [sx, sy] of SUB) if (sdRound(x+sx, y+sy, bx, by, bw, bh, r) < 0) hit++;
    const si = (y*W + x)*3, oi = ((y-y0)*cw + (x-x0))*4;
    out[oi] = rgb[si]; out[oi+1] = rgb[si+1]; out[oi+2] = rgb[si+2];
    out[oi+3] = Math.round(hit / SUB.length * 255);
  }
  /* Khử ám nền ở dải bán trong suốt: src = phím·a + nền·(1−a) ⇒ phím = (src −
     nền(1−a))/a. Phép này chỉ đúng nếu `nền` LÀ MÀU NỀN THẬT.

     Đây là chỗ đã sai và sai lặng lẽ. Bản trước lấy mẫu nền quanh phím rồi BỎ
     mọi pixel "màu dấu" — hợp lý ở chế độ vòng, nơi màu dấu chỉ là cái vòng
     mảnh. Nhưng ở chế độ khoá NỀN thì cả cái nền là màu dấu, nên vòng lấy mẫu
     bỏ sạch, rơi về xám mặc định, và phép khử đi trừ MÀU XÁM trong khi mép phím
     thực ra pha với MAGENTA. Magenta ở lại nguyên → viền hồng quanh mọi phím
     xuất ra. Ảnh tổng hợp mép sắc không lộ ra; ảnh model mép mềm thì lộ rõ.

     Nên vị từ lấy mẫu phải theo CHẾ ĐỘ: khoá nền thì nền CHÍNH LÀ pixel màu
     dấu; khoá vòng thì nền là pixel không phải màu dấu. */
  const wantTaint = MODE === 'bg';
  /* Khoảng lấy mẫu ra ngoài mép phím phải ĐỘC LẬP với PAD. Bản trước lấy
     PAD*0.6, mà PAD là lề trong suốt của file xuất — hạ PAD xuống 2px là chỗ
     lấy mẫu tụt vào đúng dải pha, đo ra "nền" lẫn màu phím và phép khử sai
     tiếp. Hai đại lượng không liên quan gì nhau thì đừng buộc vào nhau. */
  /* Nới dần khoảng lấy mẫu. Một khoảng cố định không dùng được cho cả hai chế
     độ: ở chế độ vòng, 4% cạnh phím rơi ĐÚNG vào vòng magenta nên không lấy
     được pixel nền nào; ra xa hơn mới tới nền thật. Ở chế độ khoá nền thì
     ngược lại, gần là được ngay. Nên thử từ gần ra xa và dừng khi đủ mẫu. */
  const ring = [];
  for (const frac of [0.04, 0.10, 0.16, 0.24]){
    const SAMP = Math.max(3, Math.round(Math.min(bw, bh) * frac));
    for (let f = 0.15; f <= 0.86; f += 0.1){
      for (const [x, y] of [[bx + bw*f, by - SAMP], [bx + bw*f, by + bh + SAMP],
                            [bx - SAMP, by + bh*f], [bx + bw + SAMP, by + bh*f]]){
        const xi = Math.round(x), yi = Math.round(y);
        if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
        if (!!taint[yi*W + xi] !== wantTaint) continue;
        ring.push([rgb[(yi*W+xi)*3], rgb[(yi*W+xi)*3+1], rgb[(yi*W+xi)*3+2]]);
      }
    }
    if (ring.length >= 8) break;
  }
  if (!ring.length){
    console.error(`\nKHÔNG ĐO ĐƯỢC MÀU NỀN quanh phím #${idx}. Không khử ám nền mù —` +
                  ` trừ sai màu còn tệ hơn không trừ. Kiểm lại --mode.`);
    process.exit(3);
  }
  const bgl = [0,1,2].map(c => { const a = ring.map(v => v[c]).sort((u,v)=>u-v);
    return a[a.length>>1]; });
  /* ── alpha ─────────────────────────────────────────────────────────────
     Ở chế độ khoá NỀN, alpha KHÔNG lấy từ SDF mà lấy từ chính màu nền — đúng
     cách phông xanh của điện ảnh làm.

     Vì sao bắt buộc: SDF cho mép SẮC, còn mép phím trong ảnh model MỀM, rộng
     vài pixel. Hai thứ đó không khớp nhau, nên khử ám nền chạy với alpha sai và
     nó không những không gỡ được hồng mà còn BƠM NGƯỢC magenta vào: đo thật,
     ám hồng vành ngoài từ p99=10 vọt lên p99=87. Alpha đúng thì phép khử mới có
     nghĩa — công thức phím = (src − nền(1−a))/a giả định a là alpha THẬT.

     SDF vẫn còn việc: nó chặn biên để không nuốt phím bên cạnh. Alpha cuối là
     giá trị nhỏ hơn giữa hai thứ. */
  if (MODE === 'bg' && !RAW){
    const val = i => Math.min(rgb[i+strong[0]], rgb[i+strong[1]]) - rgb[i+weak];
    const bgVal = Math.min(bgl[strong[0]], bgl[strong[1]]) - bgl[weak];
    // "phím thuần" đo ở lõi, nơi SDF chắc chắn không dính nền
    const inner = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
      if (sdRound(x+.5, y+.5, bx + bw*0.2, by + bh*0.2, bw*0.6, bh*0.6,
                  Math.min(bw,bh)*0.1) < 0) inner.push(val((y*W+x)*3));
    inner.sort((u,v)=>u-v);
    const capVal = inner.length ? inner[inner.length>>1] : bgVal - 60;
    const span = Math.max(20, bgVal - capVal);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++){
      const oi = ((y-y0)*cw + (x-x0))*4;
      if (!out[oi+3]) continue;
      // 0 ở màu nền thuần, 1 ở màu phím thuần, dốc tuyến tính ở giữa
      const a = Math.max(0, Math.min(1, (bgVal - val((y*W+x)*3)) / span));
      out[oi+3] = Math.min(out[oi+3], Math.round(a * 255));
    }
  }

  /* ── gỡ màu nền khỏi dải mép ────────────────────────────────────────────
     Hai cách, và chế độ khoá NỀN phải dùng cách thứ hai.

     (1) Khử ám nền bằng đại số: phím = (src − nền(1−a))/a. Đúng khi alpha
         chính xác, và nó là cách duy nhất giữ được chuyển màu thật ở mép. Dùng
         cho nền xám.

     (2) Kéo màu từ trong ra: mỗi pixel dải mép lấy màu của pixel ĐẶC gần nhất,
         chỉ giữ lại alpha của chính nó. Không có phép chia nên không có đường
         nào sinh artifact, và magenta không thể sống sót vì mọi màu xuất ra đều
         đến từ lòng phím.

     Vì sao khoá nền phải dùng (2): thử (1) hai lần với magenta, đo bằng ám hồng
     vành ngoài (p99), cả hai lần đều LÀM TỆ ĐI chứ không sửa được — 10 → 87 khi
     alpha lấy từ SDF, 10 → 72 khi alpha lấy từ chính màu. Nền magenta lệch quá
     xa màu phím nên chỉ cần alpha sai vài phần trăm là phép chia thổi sai số
     lên thành mảng màu thấy rõ. Nền xám thì không có vấn đề đó vì nó nằm giữa
     thang màu. */
  if (MODE === 'bg' && !RAW){
    const src = Buffer.from(out);
    const R = 6;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++){
      const oi = (y*cw + x)*4;
      if (!src[oi+3] || src[oi+3] >= 250) continue;
      let bx2 = -1, by2 = -1, bd = Infinity;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++){
        const xx = x+dx, yy = y+dy;
        if (xx < 0 || yy < 0 || xx >= cw || yy >= ch) continue;
        if (src[(yy*cw + xx)*4 + 3] < 250) continue;
        const d = dx*dx + dy*dy;
        if (d < bd){ bd = d; bx2 = xx; by2 = yy; }
      }
      if (bx2 < 0) continue;
      const si = (by2*cw + bx2)*4;
      out[oi] = src[si]; out[oi+1] = src[si+1]; out[oi+2] = src[si+2];
    }
  } else for (let q = 0; !RAW && q < cw*ch; q++){
    const a = out[q*4+3] / 255;
    if (a > 0.02 && a < 0.98) for (let c = 0; c < 3; c++){
      const lin = (srgb2lin(out[q*4+c]) - srgb2lin(bgl[c])*(1-a)) / a;
      out[q*4+c] = lin2srgb(Math.max(0, Math.min(1, lin)));
    }
  }

  /* KHỬ HẮT MÀU. Phép trên gỡ được phần nền TRỘN vào theo alpha, nhưng không gỡ
     được phần model tự vẽ: nền magenta hắt sáng lên mép phím, hoặc mép bị làm
     mềm rộng hơn dải alpha mình dựng. Cả hai để lại ám hồng ở vành ngoài.

     Cách khử phải KHÔNG phá phím vốn đã hồng/đỏ. Nên ngưỡng lấy từ chính lòng
     phím: đo trung vị "độ trội của hai kênh mạnh so với kênh yếu" ở vùng đặc
     (alpha ~1), rồi kẹp vành ngoài về đúng mức đó. Phím kem có độ trội thấp nên
     ám hồng bị kéo về kem; phím đỏ thật có độ trội cao nên không bị đụng. */
  /* Chỉ số "magenta tới đâu" phải là MIN của hai kênh mạnh trừ kênh yếu, đúng
     công thức mà bộ dò dùng — magenta là R *và* B cùng vượt G. Dùng MAX thì
     phím kem (R cao, B thấp) cũng ra số dương lớn và bị kẹp oan ở kênh đỏ. */
  const core = [];
  for (let q = 0; !RAW && q < cw*ch; q++) if (out[q*4+3] > 250)
    core.push(Math.min(out[q*4+strong[0]], out[q*4+strong[1]]) - out[q*4+weak]);
  if (core.length){
    core.sort((a,b)=>a-b);
    const lim = core[Math.round(core.length*0.9)] + 6;   // chừa biên cho nhiễu
    for (let q = 0; q < cw*ch; q++){
      if (!out[q*4+3]) continue;
      const wv = out[q*4+weak];
      // kênh mạnh NHỎ HƠN mới là kênh làm pixel ngả magenta — kẹp đúng nó
      const lo = out[q*4+strong[0]] <= out[q*4+strong[1]] ? strong[0] : strong[1];
      if (out[q*4+lo] - wv > lim) out[q*4+lo] = Math.round(wv + lim);
    }
  }
  crops.push({ idx, label: p.t.label, cw, ch, out });

  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
    if (Math.abs(sdRound(x+0.5, y+0.5, bx, by, bw, bh, r)) < 1.2){
      const o = (y*W + x)*3; overlay[o]=32; overlay[o+1]=255; overlay[o+2]=32;
    }
});
writePNG(path.join(OUT, base + '-colour-overlay.png'), W, H, overlay, 3);

/* ── phán quyết: KHÔNG đạt thì không ghi file nào ─────────────────────────── */
const FORCE = process.argv.includes('--force');
if (ok){
  console.log(`\n  → KHỚP. Vòng dấu còn nguyên, các phím lệch ĐỒNG ĐỀU (tán ${devSpread.toFixed(0)}px` +
              ` ≤ ${tolPx.toFixed(0)}px). Cắt hợp lệ.`);
  if (devMean > tolPx)
    console.log(`     (phím thật nhỏ hơn khung ${devMean.toFixed(0)}px — cắt theo phím thật, không theo khung)`);
} else {
  console.log(`\n  → KHÔNG KHỚP:`);
  if (broken.length) console.log(`     ${broken.length} vòng HỞ — model vẽ đứt đoạn, hai phím sẽ dính làm một`);
  /* Nhiều vùng magenta hơn số phím thì nguyên nhân KHÔNG phải mất dấu mà là
     THỪA dấu: model đã dùng magenta cho hoạ tiết trên mặt phím, và mỗi mảng đó
     thành một "vòng" giả. Chẩn nhầm chỗ này thì người dùng đi sửa ràng buộc
     "giữ nguyên vòng" trong khi lỗi nằm ở ràng buộc "đừng dùng magenta chỗ
     khác" — hai câu khác nhau trong prompt. */
  if (MODE === 'ring' && rings.length > truth.length)
    console.log(`     ${rings.length} vùng magenta / ${truth.length} phím — model đã dùng magenta ở chỗ khác` +
                ` (hoạ tiết, glyph). Siết dòng "Magenta belongs to the marks and to nothing else".`);
  else if (matched.length !== truth.length)
    console.log(`     thiếu ${truth.length - matched.length} phím — model xoá hoặc gộp mất vòng dấu`);
  if (devSpread > tolPx)
    console.log(`     độ tán ${devSpread.toFixed(0)}px (cho phép ${tolPx.toFixed(0)}px) — các phím lệch KHÁC NHAU,`
                + ` tức bố cục bị nắn chứ không phải phím nhỏ đều`);
  pairs.filter(p => p.f && Math.max(...['x','y','w','h'].map(k => Math.abs(p.f[k]-p.t[k]))) > tolPx*2)
    .slice(0, 8)
    .forEach(p => console.log(`     ${(p.t.label||'?').padEnd(10)} lệch ` +
      ['x','y','w','h'].map(k => `${k}${p.f[k]-p.t[k] >= 0 ? '+' : ''}${Math.round(p.f[k]-p.t[k])}`).join(' ')));
}

if (ok || FORCE){
  fs.mkdirSync(keyDir, { recursive: true });
  for (const f of fs.readdirSync(keyDir)) fs.unlinkSync(path.join(keyDir, f));
  crops.forEach(c => writePNG(path.join(keyDir,
    String(c.idx).padStart(2,'0') + (c.label ? '-' + c.label : '') + '.png'), c.cw, c.ch, c.out, 4));
  console.log(`\nphím  → ${keyDir}${FORCE && !ok ? '   ⚠ ghi vì --force, phím LỆCH' : ''}`);
} else {
  /* Xoá kết quả lần trước. Bỏ lại còn nguy hơn không có gì: vẫn đủ file, vẫn
     đúng tên, chỉ sai nội dung — ai mở thư mục trước thì dính trọn. */
  if (fs.existsSync(keyDir)){
    for (const f of fs.readdirSync(keyDir)) fs.unlinkSync(path.join(keyDir, f));
    fs.rmdirSync(keyDir);
    console.log(`\nphím  → KHÔNG ghi. Đã xoá ${keyDir} (kết quả lần trước, lệch).`);
  } else console.log('\nphím  → KHÔNG ghi.');
  console.log('        Muốn ghi để soi thì thêm --force.');
}
console.log(`kiểm  → ${path.join(OUT, base + '-colour-overlay.png')}`);
process.exit(ok ? 0 : 1);

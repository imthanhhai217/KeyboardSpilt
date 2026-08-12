#!/usr/bin/env node
/* Dựng ảnh KHUNG BÀN PHÍM từ file hình học chuẩn hoá (`frame-*-geometry.json`)
   để đưa vào API vẽ hoạ tiết đè lên.

   Khung phải dựng bằng code, không nhờ AI vẽ: khung do AI vẽ có nền loang và
   phím chỉ cách nền vài chục đơn vị RGB, dò lại ra sai số phím — ảnh vẽ đè lên
   nó thừa hưởng nguyên khuyết điểm. Khung dựng bằng code thì phím nằm đúng chỗ
   đã đo và tách nền chắc chắn.

   Ba lựa chọn ở đây đều là để ẢNH SAU KHI VẼ ĐÈ VẪN DÒ LẠI ĐƯỢC:
     - nền phẳng tuyệt đối, không gradient, không bóng đổ
     - mặc định nền #7C7C7C: đủ xa cả màu phím sáng lẫn tối, nên bảng màu nào
       của theme cũng còn dư địa. Nền tối như chính 4.jpeg (#1E1F21 với phím
       #3A3A3A) chỉ lệch ~45 — dò được nhưng sát ngưỡng, đừng lấy làm mặc định.
     - không chữ, không watermark: chữ để lượt vẽ sau đặt vào.

   Kích thước ảnh nguồn KHÔNG quan trọng vì hình học đã chuẩn hoá 0..1; ở đây
   chỉ cần chọn bề rộng xuất, chiều cao suy ra từ `aspect`.

   Dùng:
     node test_resource/make-frame.js                                  # 4.jpeg, 1600px
     node test_resource/make-frame.js --geo frame-4-geometry.json
     node test_resource/make-frame.js --width 2164 --bg '#1A1A1A' --color '#3A3A3A'
     node test_resource/make-frame.js --map                            # xuất thêm ảnh đánh số
     node test_resource/make-frame.js --style sculpted                 # keycap phím cơ
     node test_resource/make-frame.js --style sculpted --bg '#4A4A4A'  # khối rõ hơn
*/
const p = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const has = n => process.argv.includes('--' + n);

const GEO   = path.resolve(arg('geo', path.join(__dirname, 'frame-4-geometry.json')));
const WIDTH = parseInt(arg('width', '1600'), 10);
const BG    = arg('bg', '#7C7C7C');
const CAP   = arg('color', '#F2E9D8');
/* Viền phím tối hơn mặt phím một chút: cho lượt vẽ đè thấy rõ ranh giới phím mà
   không cần bóng đổ (bóng đổ làm mặt nạ dò sau này nuốt cả quầng). */
const EDGE  = arg('edge', '');
/* Kiểu phím. `flat` bám đúng ảnh nguồn (bàn phím điện thoại, phím phẳng).
   `sculpted` dựng keycap phím cơ có chân vát và mặt lõm — dùng khi muốn ảnh
   cuối trông như bộ keycap thật chứ không như hình dán.
   Đây là thứ QUYẾT ĐỊNH ảnh cuối phẳng hay nổi: img2img sao chép đổ khối của
   ảnh khung, nên khung phẳng thì có viết bao nhiêu chữ "3D" vào prompt cũng
   vẫn ra phẳng. Chọn ở đây rồi chọn đúng kiểu tương ứng trong ô "Kiểu phím"
   của web, hai bên phải khớp nhau. */
const STYLE = arg('style', 'flat');
/* Vòng dấu quanh mỗi phím, vẽ NẰM TRONG KHE chứ không đè lên phím.
   Đây là mốc canh (registration mark) cho bước cắt: bộ tách chấm theo MÀU nên
   bóng đổ — vốn là xám — không bao giờ lọt vào. Đo trên ảnh có bóng đổ: máy dò
   theo khoảng cách-tới-nền lệch hộp 6.6px, khoá màu lệch 0.2px.
   Nằm trong khe là điểm mấu chốt: mép TRONG của vòng chính là mép phím, nên
   cắt theo lòng vòng thì phím không dính tí màu dấu nào và cũng không lẹm vào
   thân phím. Vòng nằm ở nền — phần bị vứt đi khi cắt — nên nó không tốn gì cho
   sản phẩm cuối.
   Magenta vì không bảng màu nào trong web dùng tới nó; đỏ thì đụng #E01B24 của
   theme Christmas và khoá màu sẽ bắt nhầm mặt phím. */
const GUIDE = arg('guide', '');
const GUIDEW = parseFloat(arg('guidew', '0.0025'));   // bề rộng vòng / bề rộng ảnh
const SKIRT = parseFloat(arg('skirt', '0.15'));   // bề rộng chân vát / cạnh ngắn
/* Ngưỡng an toàn cho máy dò: mọi pixel phím phải lệch nền ít nhất chừng này.
   Dưới ~90 là máy dò bắt đầu hỏng, nên 120 chừa biên. */
const MINDIST = parseFloat(arg('mindist', '120'));
const OUT   = arg('out', path.join(__dirname,
  path.basename(GEO).replace(/-geometry\.json$/, '.png')));
const CHROME = process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/* NỀN MÀ MÁY DÒ SẼ THẤY, không phải nền vẽ ra ảnh. Hai thứ này khác nhau đúng
   một trường hợp và trường hợp đó lại là mặc định của quy trình: nền khoá màu.
   Ảnh vẽ ra nền magenta, nhưng web thay magenta bằng xám #7C7C7C ngay lúc nạp,
   nên mọi phép đo "phím cách nền bao xa" phải đo với XÁM.
   Trước đây đo với magenta: magenta cách mọi màu phím rất xa nên dải đổ bóng
   được nới tới 20.6:1, phím tối đi 95% vẫn "an toàn". Đo lại trên ảnh sau khi
   tách nền thì ruột phím chỉ còn cách nền 40-90 (ngưỡng hỏng 90) và máy dò đọc
   rìa sáng là phím còn ruột là nền — bàn phím 33 phím dò ra 92. */
const isChroma = h => { const [r, g, b] = [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
  const lo = Math.min(r, b); return (lo - g) / Math.max(1, lo) >= 0.5; };
const DETECT_BG = isChroma(BG) ? '#7C7C7C' : BG;

const geo = JSON.parse(fs.readFileSync(GEO, 'utf8'));
const HEIGHT = Math.round(WIDTH / geo.aspect);

(async () => {
  const browser = await p.launch({ executablePath: CHROME, headless: 'new' });
  const pg = await browser.newPage();
  await pg.goto('about:blank');

  const draw = await pg.evaluate((geo, W, H, bg, cap, edge, withMap, style, skirt, minDist, guide, guideW, detectBg) => {
    const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

    /* ── đổ khối keycap phím cơ ────────────────────────────────────────────
       Không tô chân vát bằng "một vòng màu tối hơn X%": làm thế thì cả tấm
       nhìn tạm ổn nhưng CẮT TỪNG PHÍM RA lại thành miếng bẹt, mất hẳn dáng
       phím — mà phím cắt ra mới là sản phẩm cuối. Ở đây mỗi pixel trong dải
       vát được tính pháp tuyến hướng ra ngoài rồi chiếu với hướng đèn
       trên–trái, nên mép quay về phía đèn sáng lên, mép khuất tối đi.

       Mặt phím LÕM chứ không vồng: ánh sáng trên–trái rọi vào thành xa của
       lòng lõm, nên mặt phím tối nhất ngay trong nếp gấp trên–trái rồi sáng
       dần xuống dưới–phải. Vẽ ngược lại thì phím thành cục u, không ra keycap.

       Lưới an toàn cuối: mọi pixel bị kéo ra xa nền tối thiểu `minDist`. Chân
       vát là chỗ dễ trôi về gần màu nền nhất, mà trôi tới đó là máy dò mất mép
       phím — tức mất luôn khả năng cắt. Đổ khối không được phép đánh đổi thứ
       đó. */
    function shadeKeycaps(cx, W, H, boxes, radiusRatio, BG, CAP, skirtRatio, minDist, lo, hi) {
      const im = cx.getImageData(0, 0, W, H), d = im.data;
      const LX = -0.5495, LY = -0.5495, LZ = 0.6294;   // đèn trên–trái, chếch cao
      const sd = (px, py, bx, by, bw, bh, r) => {   // SDF chữ nhật bo góc
        const qx = Math.abs(px - (bx + bw / 2)) - (bw / 2 - r);
        const qy = Math.abs(py - (by + bh / 2)) - (bh / 2 - r);
        return Math.min(Math.max(qx, qy), 0) +
               Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
      };
      for (const b of boxes) {
        const r = Math.min(b.Wd, b.Ht) * radiusRatio;
        const skirtW = Math.max(2, Math.min(b.Wd, b.Ht) * skirtRatio);
        const x0 = Math.max(0, Math.floor(b.X) - 2), x1 = Math.min(W - 1, Math.ceil(b.X + b.Wd) + 2);
        const y0 = Math.max(0, Math.floor(b.Y) - 2), y1 = Math.min(H - 1, Math.ceil(b.Y + b.Ht) + 2);
        for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
          const s = sd(px + .5, py + .5, b.X, b.Y, b.Wd, b.Ht, r);
          if (s > .5) continue;                     // ngoài phím: để nguyên nền
          const inside = -s;                        // 0 ở mép, lớn dần vào trong

          /* Độ dốc mặt phím tại pixel này. Đây là chỗ bản đầu làm sai: nó chia
             hẳn "chân vát" và "mặt phím" thành hai nhánh if, nên chỗ giáp nhau
             là một đường gãy cứng và cả phím trông như cái khung ảnh. Keycap
             thật (mọi ảnh chụp phím cơ) có VAI BO TRÒN, không có đường gãy.
             Nên độ dốc phải là một hàm liên tục, tắt dần theo (1−t)^1.6 chứ
             không phải một cái công tắc. */
          const t = Math.min(1, inside / skirtW);   // 0 mép ngoài → 1 hết vát
          const slope = Math.pow(1 - t, 1.6) * 2.2;

          // pháp tuyến 3D: gradient SDF (hướng ra ngoài) nhân độ dốc, cộng trục z
          let gx = sd(px + 1.5, py + .5, b.X, b.Y, b.Wd, b.Ht, r) - sd(px - .5, py + .5, b.X, b.Y, b.Wd, b.Ht, r);
          let gy = sd(px + .5, py + 1.5, b.X, b.Y, b.Wd, b.Ht, r) - sd(px + .5, py - .5, b.X, b.Y, b.Wd, b.Ht, r);
          const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
          let nx = gx * slope, ny = gy * slope, nz = 1;
          const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
          const lam = Math.max(0, Math.min(1, nx * LX + ny * LY + nz * LZ));
          let shade = 0.52 + 0.62 * lam;

          if (t >= 1) {                             // mặt phím: lòng hơi LÕM
            /* Lõm chứ không vồng — đèn trên–trái rọi vào thành xa của lòng lõm,
               nên mặt tối nhất ngay trong nếp gấp trên–trái rồi sáng dần xuống
               dưới–phải. Vẽ ngược lại thì phím thành cục u, không ra keycap. */
            const u = (px - b.X) / b.Wd, v = (py - b.Y) / b.Ht;
            shade *= 0.97 + 0.10 * ((u + v) / 2);
          }
          /* Trải dải sáng-tối tự nhiên [0.52 … 1.14] vào ĐÚNG dải mà màu phím
             này còn được phép dùng [lo … hi]. Không làm bước này thì phần tối
             tràn qua ngưỡng dò, lưới an toàn phải kéo ngược lại — mà kéo theo
             hướng màu thì nó ĐẨY ĐỘ BÃO HOÀ LÊN: phím kem hiện ra một vành
             vàng cam ở mép dưới–phải, trông như mạ đồng chứ không như bóng.
             Trải trước thì hình dạng đổ khối giữ nguyên, chỉ biên độ bị nén, và
             không pixel nào lệch màu. */
          shade = lo + (hi - lo) * ((Math.min(1.14, Math.max(0.52, shade)) - 0.52) / 0.62);
          let c = [CAP[0] * shade, CAP[1] * shade, CAP[2] * shade];
          // lưới an toàn: đẩy ra xa nền ít nhất minDist theo đúng hướng màu của nó
          let vx = c[0] - BG[0], vy = c[1] - BG[1], vz = c[2] - BG[2];
          const dist = Math.hypot(vx, vy, vz);
          if (dist > 0 && dist < minDist) {
            const k = minDist / dist;
            c = [BG[0] + vx * k, BG[1] + vy * k, BG[2] + vz * k];
          }
          const a = Math.min(1, Math.max(0, .5 - s));        // khử răng cưa ở mép
          const i = (py * W + px) * 4;
          for (let ch = 0; ch < 3; ch++)
            d[i + ch] = Math.round(Math.min(255, Math.max(0, c[ch])) * a + d[i + ch] * (1 - a));
        }
      }
      cx.putImageData(im, 0, 0);
    }

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.imageSmoothingEnabled = true;

    cx.fillStyle = bg;
    cx.fillRect(0, 0, W, H);

    const boxes = geo.keys.map(k => ({
      ...k, X: k.x * W, Y: k.y * H, Wd: k.w * W, Ht: k.h * H,
    }));

    /* Vẽ vòng rộng GẤP ĐÔI rồi tô phím đè lên: chỉ còn lại nửa ngoài, tức vòng
       nằm trọn trong khe với mép trong trùng đúng mép phím. Vẽ trực tiếp một
       vòng lệch ra ngoài thì góc bo sai lệch, chỗ dày chỗ mỏng. */
    if (guide) {
      cx.lineWidth = Math.max(2, W * guideW) * 2;
      cx.strokeStyle = guide;
      for (const b of boxes) {
        cx.beginPath();
        cx.roundRect(b.X, b.Y, b.Wd, b.Ht, Math.min(b.Wd, b.Ht) * geo.radiusRatio);
        cx.stroke();
      }
    }
    if (style === 'flat') {
      for (const b of boxes) {
        const r = Math.min(b.Wd, b.Ht) * geo.radiusRatio;
        cx.beginPath();
        cx.roundRect(b.X, b.Y, b.Wd, b.Ht, r);
        cx.fillStyle = cap;
        cx.fill();
        if (edge) { cx.lineWidth = Math.max(1, W / 800); cx.strokeStyle = edge; cx.stroke(); }
      }
    } else {
      const BGc = hex2rgb(bg), CAPc = hex2rgb(cap), DBGc = hex2rgb(detectBg);
      // dải đổ bóng chặn bởi nền MÁY DÒ SẼ THẤY, xem chú thích ở DETECT_BG
      const dist = k => Math.hypot(CAPc[0]*k-DBGc[0], CAPc[1]*k-DBGc[1], CAPc[2]*k-DBGc[2]);
      /* Sàn 0.45 là giới hạn VẬT LÝ, không phải giới hạn máy dò: chân vát của
         keycap thật tối hơn mặt phím chừng hai lần là cùng. Màu bão hoà như
         cam có dư địa tới 20:1 so với nền, và nới hết cỡ thì chân vát xuống
         gần đen — nhìn ra vật thể phát sáng chứ không ra cái phím, mà máy dò
         cũng vỡ (đo: 67 phím thay vì 33) vì mặt và chân tách thành hai vùng. */
      let lo = 1; while (lo > 0.45 && dist(lo - 0.01) >= minDist) lo -= 0.01;
      let hi = 1; while (hi < 2 && Math.max(CAPc[0],CAPc[1],CAPc[2]) * (hi + 0.01) <= 255) hi += 0.01;
      shadeKeycaps(cx, W, H, boxes, geo.radiusRatio, BGc, CAPc, skirt, minDist, lo, hi);
    }
    const frame = cv.toDataURL('image/png');

    let map = null;
    if (withMap) {
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      boxes.forEach((b, i) => {
        cx.fillStyle = 'rgba(0,0,0,.75)';
        cx.font = `${Math.max(10, H / 30)}px sans-serif`;
        cx.fillText(b.label || String(i), b.X + b.Wd / 2, b.Y + b.Ht / 2);
        cx.fillStyle = 'rgba(0,0,0,.45)';
        cx.font = `${Math.max(8, H / 55)}px sans-serif`;
        cx.fillText(`#${i}`, b.X + b.Wd / 2, b.Y + b.Ht / 2 + H / 22);
      });
      map = cv.toDataURL('image/png');
    }
    return { frame, map };
  }, geo, WIDTH, HEIGHT, BG, CAP, EDGE, has('map'), STYLE, SKIRT, MINDIST, GUIDE, GUIDEW, DETECT_BG);

  const save = (f, url) => fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  save(OUT, draw.frame);
  if (draw.map) save(OUT.replace(/\.png$/, '-map.png'), draw.map);
  await browser.close();

  console.log(`khung ${WIDTH}×${HEIGHT}, ${geo.keys.length} phím, nền ${BG}, phím ${CAP}, kiểu ${STYLE}` +
              (GUIDE ? `, vòng dấu ${GUIDE} rộng ${Math.max(2, Math.round(WIDTH*GUIDEW))}px trong khe` : ''));
  if (STYLE !== 'flat') {
    /* Dải sáng-tối mà màu phím này CÒN ĐƯỢC PHÉP dùng, chặn bởi ngưỡng lệch
       nền ở dưới và bởi 255 ở trên. Phím gần trắng làm tối là đi thẳng vào màu
       nền nên dải rất hẹp — in ra để biết trước phím sẽ nổi khối được tới đâu,
       thay vì chỉnh tham số mãi rồi đoán. */
    const h2 = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
    const bg = h2(DETECT_BG), cp = h2(CAP);
    const dist = k => Math.hypot(cp[0]*k-bg[0], cp[1]*k-bg[1], cp[2]*k-bg[2]);
    let lo = 1; while (lo > 0.45 && dist(lo - 0.01) >= MINDIST) lo -= 0.01;
    let hi = 1; while (hi < 2 && Math.max(cp[0],cp[1],cp[2]) * (hi + 0.01) <= 255) hi += 0.01;
    const ratio = lo > 0 ? hi / lo : Infinity;
    console.log(`dải sáng-tối dùng được: ×${lo.toFixed(2)} → ×${hi.toFixed(2)} = ${ratio.toFixed(1)} : 1` +
                (DETECT_BG !== BG ? ` (đo với nền máy dò ${DETECT_BG}, không phải nền vẽ ${BG})` : '') +
                (ratio < 1.6 ? '  ← hẹp, phím sẽ khó nổi khối (đổi sang màu đậm/bão hoà hơn)' : ''));
  }
  console.log(`ghi   ${OUT}${draw.map ? '\n      ' + OUT.replace(/\.png$/, '-map.png') : ''}`);
})();

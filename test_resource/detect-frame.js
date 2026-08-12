#!/usr/bin/env node
/* Dò HÌNH HỌC bàn phím từ một ảnh bất kỳ rồi ghi ra file khung CHUẨN HOÁ.

   Khác `template-geometry.json` ở chỗ toạ độ ghi ra là TỈ LỆ 0..1 chứ không
   phải pixel. Lý do: ảnh nguồn của người dùng không chuẩn về size — 4.jpeg là
   1318×678 trong khi 1.png là 2164×1952 — nên toạ độ pixel chỉ đúng cho đúng
   một ảnh. Chuẩn hoá rồi thì dựng lại khung ở kích thước nào cũng được.

   Nền cũng không chuẩn: 1.png nền sáng, 4.jpeg nền tối #1C1C1C với phím #3A3A3A
   — lệch chỉ ~52 đơn vị RGB, dưới ngưỡng cứng 90 mà luồng cũ dùng. Nên ở đây
   KHÔNG có ngưỡng cứng:
     - màu nền = trung vị vành ngoài ảnh (vành ngoài luôn là nền)
     - ngưỡng tách = Otsu trên biểu đồ khoảng cách-tới-nền của chính ảnh đó
   Ảnh nền sáng hay tối, tương phản mạnh hay yếu đều ra cùng một cách.

   Dùng:  node test_resource/detect-frame.js test_resource/input/4.jpeg
          node test_resource/detect-frame.js <ảnh> --out khung.json --overlay ra.png
*/
const p = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

const SRC = process.argv[2];
if (!SRC) { console.error('thiếu đường dẫn ảnh'); process.exit(1); }
const base = path.basename(SRC).replace(/\.[^.]+$/, '');
const OUT     = arg('out', path.join(__dirname, `frame-${base}-geometry.json`));
const OVERLAY = arg('overlay', path.join(__dirname, 'output', `${base}-frame-overlay.png`));
const CHROME = process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/* ── Chạy trong trang: decode ảnh → mặt nạ → gán nhãn liên thông → hộp phím ── */
function detectInPage(dataUrl) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onerror = () => reject(new Error('không decode được ảnh'));
    im.onload = () => {
      const W = im.naturalWidth, H = im.naturalHeight;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      cx.drawImage(im, 0, 0);
      const px = cx.getImageData(0, 0, W, H).data;

      /* 1. Màu nền: trung vị vành ngoài dày 2px. Vành ngoài của ảnh chụp bàn
            phím luôn là nền — phím không bao giờ chạm sát mép ảnh. */
      const ring = [[], [], []];
      const push = (x, y) => { const i = (y * W + x) * 4;
        ring[0].push(px[i]); ring[1].push(px[i + 1]); ring[2].push(px[i + 2]); };
      for (let x = 0; x < W; x++) { push(x, 0); push(x, 1); push(x, H - 1); push(x, H - 2); }
      for (let y = 0; y < H; y++) { push(0, y); push(1, y); push(W - 1, y); push(W - 2, y); }
      const med = a => { const s = a.slice().sort((u, v) => u - v); return s[s.length >> 1]; };
      const BG = [med(ring[0]), med(ring[1]), med(ring[2])];
      // giữ nguyên thứ tự ring[] (med không sort tại chỗ) để 3 kênh còn khớp pixel
      const ringDist = [];
      for (let k = 0; k < ring[0].length; k++)
        ringDist.push(Math.hypot(ring[0][k] - BG[0], ring[1][k] - BG[1], ring[2][k] - BG[2]));

      /* 2. Khoảng cách tới nền + ngưỡng tách.
            KHÔNG dùng Otsu: Otsu giả định ảnh hai mode, còn ảnh này có ba —
            nền (d≈0), mặt phím (d≈52) và CHỮ TRẮNG trên phím (d≈230). Mode chữ
            trắng ở rất xa kéo ngưỡng Otsu lên 165, cao hơn cả mặt phím, nên
            mặt nạ chỉ còn lại chữ: đo thật ra 2 "phím".
            Cách đúng là chỉ cần tách nền khỏi thứ-không-phải-nền: tìm mode phím
            (đỉnh cao nhất trên mức nhiễu) rồi lấy đáy thung lũng giữa nó và
            mode nền. Chữ trắng nằm bên phải ngưỡng nên vẫn thuộc phím. */
      const N = W * H;
      const dist = new Uint16Array(N);
      const hist = new Float64Array(442);
      for (let i = 0, j = 0; i < N; i++, j += 4) {
        const d = Math.round(Math.hypot(px[j] - BG[0], px[j + 1] - BG[1], px[j + 2] - BG[2]));
        dist[i] = d; hist[d]++;
      }
      // làm trơn để nhiễu răng cưa không tạo đáy giả
      const sm = new Float64Array(442);
      for (let t = 0; t < 442; t++) {
        let s = 0, n = 0;
        for (let k = -2; k <= 2; k++) if (t + k >= 0 && t + k < 442) { s += hist[t + k]; n++; }
        sm[t] = s / n;
      }
      // sàn nhiễu đo từ chính vành nền: nền phẳng thì σ nhỏ, nền loang thì σ to
      let m = 0; for (const d of ringDist) m += d; m /= ringDist.length;
      let v = 0; for (const d of ringDist) v += (d - m) * (d - m); v /= ringDist.length;
      const noiseTH = Math.max(6, Math.round(m + 6 * Math.sqrt(v)));
      let keyPeak = noiseTH + 1, pk = -1;
      for (let t = noiseTH; t < 442; t++) if (sm[t] > pk) { pk = sm[t]; keyPeak = t; }
      let TH = noiseTH, lo = Infinity;
      for (let t = 2; t < keyPeak; t++) if (sm[t] < lo) { lo = sm[t]; TH = t; }
      TH = Math.max(TH, 6);

      /* 3. Mặt nạ + BÀO 1px. Phím cách nhau vài pixel và mép bo góc bị khử
            răng cưa; không bào thì mặt nạ bắc cầu qua khe làm 2 phím dính
            thành 1 khối. Bào xong nở lại lúc trả hộp. */
      const raw = new Uint8Array(N);
      for (let i = 0; i < N; i++) raw[i] = dist[i] > TH ? 1 : 0;
      const mask = new Uint8Array(N);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        mask[i] = raw[i] && raw[i - 1] && raw[i + 1] && raw[i - W] && raw[i + W] ? 1 : 0;
      }

      /* 4. Gán nhãn liên thông 4 hướng, ngăn xếp phẳng (đệ quy sẽ tràn). */
      const lab = new Int32Array(N).fill(-1);
      const boxes = [];
      const stack = new Int32Array(N);
      for (let s = 0; s < N; s++) {
        if (!mask[s] || lab[s] >= 0) continue;
        const id = boxes.length;
        let sp = 0; stack[sp++] = s; lab[s] = id;
        let x0 = W, y0 = H, x1 = -1, y1 = -1, area = 0;
        while (sp) {
          const i = stack[--sp], x = i % W, y = (i / W) | 0;
          area++;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
          if (x > 0     && mask[i - 1] && lab[i - 1] < 0) { lab[i - 1] = id; stack[sp++] = i - 1; }
          if (x < W - 1 && mask[i + 1] && lab[i + 1] < 0) { lab[i + 1] = id; stack[sp++] = i + 1; }
          if (y > 0     && mask[i - W] && lab[i - W] < 0) { lab[i - W] = id; stack[sp++] = i - W; }
          if (y < H - 1 && mask[i + W] && lab[i + W] < 0) { lab[i + W] = id; stack[sp++] = i + W; }
        }
        boxes.push({ x0, y0, x1, y1, area });
      }

      /* 5. Lọc rác: mảnh quá nhỏ, hoặc quá "rỗng" (chữ, biểu tượng rời nền —
            phím đặc nên tỉ lệ lấp đầy hộp phải cao). */
      const areaImg = W * H;
      let keys = boxes.filter(b => {
        const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
        return b.area > areaImg * 0.0008 && w > 8 && h > 8 && b.area / (w * h) > 0.55;
      });

      /* 6. Nở lại 1px đã bào, kẹp trong ảnh. */
      keys = keys.map(b => ({
        x: Math.max(0, b.x0 - 1), y: Math.max(0, b.y0 - 1),
        w: Math.min(W - 1, b.x1 + 1) - Math.max(0, b.x0 - 1) + 1,
        h: Math.min(H - 1, b.y1 + 1) - Math.max(0, b.y0 - 1) + 1,
      }));

      /* 7. Gom hàng theo tâm y: cắt hàng ở chỗ tâm y nhảy quá nửa chiều cao phím. */
      keys.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
      const hs = keys.map(k => k.h).sort((a, b) => a - b);
      const medH = hs[hs.length >> 1] || 1;
      let row = 0;
      for (let i = 0; i < keys.length; i++) {
        if (i && (keys[i].y + keys[i].h / 2) - (keys[i - 1].y + keys[i - 1].h / 2) > medH * 0.5) row++;
        keys[i].row = row;
      }
      keys.sort((a, b) => a.row - b.row || a.x - b.x);

      /* 8. Bán kính bo góc: ở đúng hàng pixel trên cùng của phím, bề ngang phần
            đặc là w-2r. Lấy trung vị trên mọi phím rồi quy ra tỉ lệ cạnh ngắn. */
      const ratios = [];
      for (const k of keys) {
        const y = k.y + 2;
        if (y >= H) continue;
        let a = -1, b = -1;
        for (let x = k.x; x < k.x + k.w; x++) {
          if (mask[y * W + x]) { if (a < 0) a = x; b = x; }
        }
        if (a < 0) continue;
        const r = (k.w - (b - a + 1)) / 2;
        if (r > 0 && r < k.w / 2) ratios.push(r / Math.min(k.w, k.h));
      }
      ratios.sort((u, v) => u - v);

      resolve({
        W, H, BG, TH,
        radiusRatio: ratios.length ? ratios[ratios.length >> 1] : 0.18,
        keys,
      });
    };
    im.src = dataUrl;
  });
}

(async () => {
  const buf = fs.readFileSync(SRC);
  const ext = path.extname(SRC).slice(1).toLowerCase();
  const mime = ext === 'jpg' ? 'jpeg' : ext;
  const dataUrl = `data:image/${mime};base64,${buf.toString('base64')}`;

  const browser = await p.launch({ executablePath: CHROME, headless: 'new' });
  const pg = await browser.newPage();
  await pg.goto('about:blank');
  const res = await pg.evaluate(detectInPage, dataUrl);

  /* Nhãn phím: CHỈ gán khi số phím mỗi hàng khớp đúng QWERTY di động
     (10-9-9-5). Bố cục khác thì để trống chứ không đoán bừa — nhãn sai còn tệ
     hơn không nhãn, vì prompt vẽ sau này dựa vào nó để biết ô nào là phím dài. */
  const QWERTY = [
    ['q','w','e','r','t','y','u','i','o','p'],
    ['a','s','d','f','g','h','j','k','l'],
    ['shift','z','x','c','v','b','n','m','backspace'],
    ['123','emoji','space','period','enter'],
  ];
  const counts = [];
  for (const k of res.keys) counts[k.row] = (counts[k.row] || 0) + 1;
  const fits = counts.length === 4 && counts.every((c, i) => c === QWERTY[i].length);
  if (fits) {
    const seen = [];
    for (const k of res.keys) { seen[k.row] = (seen[k.row] || 0);
      k.label = QWERTY[k.row][seen[k.row]++]; }
  }

  /* Ghi khung chuẩn hoá: mọi số là tỉ lệ so với bề rộng/cao ảnh nguồn. */
  const norm = {
    source: path.basename(SRC),
    aspect: +(res.W / res.H).toFixed(6),
    detectedFrom: { w: res.W, h: res.H, bg: res.BG, threshold: res.TH },
    radiusRatio: +res.radiusRatio.toFixed(4),
    rows: res.keys.length ? res.keys[res.keys.length - 1].row + 1 : 0,
    labeled: fits,
    keys: res.keys.map(k => ({
      row: k.row, label: k.label || null,
      x: +(k.x / res.W).toFixed(6), y: +(k.y / res.H).toFixed(6),
      w: +(k.w / res.W).toFixed(6), h: +(k.h / res.H).toFixed(6),
    })),
  };
  fs.writeFileSync(OUT, JSON.stringify(norm, null, 1));

  /* Overlay để mắt thường kiểm khung có ôm đúng phím không. */
  const overlay = await pg.evaluate(async (dataUrl, keys) => {
    const im = new Image(); im.src = dataUrl; await im.decode();
    const cv = document.createElement('canvas');
    cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    const cx = cv.getContext('2d');
    cx.drawImage(im, 0, 0);
    cx.lineWidth = Math.max(2, im.naturalWidth / 500);
    const hue = ['#ff3b30', '#34c759', '#0a84ff', '#ffd60a', '#ff9f0a', '#bf5af2'];
    keys.forEach((k, i) => {
      cx.strokeStyle = hue[k.row % hue.length];
      cx.strokeRect(k.x, k.y, k.w, k.h);
      cx.fillStyle = hue[k.row % hue.length];
      cx.font = `${Math.max(10, im.naturalWidth / 90)}px sans-serif`;
      cx.fillText(String(i), k.x + 3, k.y + im.naturalWidth / 70);
    });
    return cv.toDataURL('image/png');
  }, dataUrl, res.keys);
  fs.mkdirSync(path.dirname(OVERLAY), { recursive: true });
  fs.writeFileSync(OVERLAY, Buffer.from(overlay.split(',')[1], 'base64'));

  await browser.close();

  const perRow = {};
  for (const k of res.keys) perRow[k.row] = (perRow[k.row] || 0) + 1;
  console.log(`ảnh   ${res.W}×${res.H}  nền rgb(${res.BG})  ngưỡng tách ${res.TH}`);
  console.log(`phím  ${res.keys.length}, hàng ${Object.values(perRow).join('-')}` +
              (fits ? '  (đã gán nhãn QWERTY)' : '  (bố cục lạ — không gán nhãn)'));
  console.log(`bo góc ~${(res.radiusRatio * 100).toFixed(1)}% cạnh ngắn`);
  console.log(`ghi   ${OUT}\n      ${OVERLAY}`);
})();

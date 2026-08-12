/* Dựng ảnh KHUNG CHUẨN để đưa vào API vẽ chi tiết lên (img2img).

   Vì sao phải dựng bằng code chứ không nhờ AI vẽ khung: khung do AI vẽ
   (`input/3.png`) dùng nền sáng #AAAAAA và nền loang, phím chỉ cách nền 78 đơn
   vị RGB — dưới ngưỡng hỏng 90 — nên chính khung đó dò ra 61 phím, hàng
   14-14-10-10-9-4. Ảnh vẽ đè lên nó sẽ thừa hưởng nguyên khuyết điểm.

   Khung này lấy TOẠ ĐỘ THẬT của 53 phím trong `input/1.png` (ảnh đã dò đúng
   53/53), đọc từ `template-geometry.json`, rồi vẽ lại bằng:
     - nền phẳng tuyệt đối #7C7C7C, trải kín khung ảnh
     - phím bo góc, mặt phím + chân vát, KHÔNG bóng đổ
     - không chữ, không watermark
   Nhờ vậy khung đảm bảo dò đúng 53 phím trước khi API kịp vẽ gì lên.

   Dùng:
     node test_resource/make-template.js                       # kem nhạt, 2164px
     node test_resource/make-template.js --color '#E6EEF5'     # đổi màu phím
     node test_resource/make-template.js --bg '#1A1A1A'        # đổi màu nền
     node test_resource/make-template.js --scale 0.5           # xuất nhỏ hơn
     node test_resource/make-template.js --out /tmp/khung.png
   Chỉ dùng zlib có sẵn của Node, không cần cài gì thêm.                     */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const GEO = path.join(__dirname, 'template-geometry.json');

const arg = (name, dflt) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
};
const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/* Nền #7C7C7C là mặc định vì đó là NỀN DUY NHẤT mà cả 87 màu trong bảng màu
   của web đều lệch ≥ 120 (yếu nhất 121). Đẩy nền tối đi thì phím kem có thêm
   dư địa đổ khối, nhưng các màu tối trong bảng (#171A3C, #14111F) lại trùng
   nền — đo trên nền #1A1A1A: chỉ 77/87 màu đạt, yếu nhất còn 12.
   Nền SÁNG hơn kem thì tệ hơn chứ không tốt hơn: kem vốn gần trắng, nền sáng
   là kéo nền về phía phím, dải tông rơi xuống 1.0:1.
   Khung chỉ có một màu phím nên đổi nền ở đây là hợp lệ — nhưng ảnh cuối vẽ đè
   lên khung sẽ THỪA HƯỞNG nền này, nên chỉ đổi khi bảng màu của theme không có
   màu tối. */
const bgHex = arg('bg', '#7C7C7C');
const BG = hex2rgb(bgHex);

const capHex = arg('color', '#F2E9D8');
const scale  = parseFloat(arg('scale', '1'));
const outFile = arg('out', path.join(__dirname, 'template.png'));
/* Hộp trong template-geometry.json là hộp DÒ ĐƯỢC, nó ôm rộng hơn phím thật vì
   lượt 2 của máy dò cố nuốt trọn chân vát. Vẽ phím lấp đầy hộp thì khe giữa hai
   phím chỉ còn 6-13px, mặt nạ lỏng bắc cầu qua khe và hai phím dính làm một —
   đo thật: lấp đầy hộp ra 55 phím, hàng 9-11-10-11-9-5. Nên co mỗi phím vào
   `trim` pixel mỗi bên để khe trở lại đúng độ rộng nhìn thấy trong ảnh mẫu. */
const trim = parseFloat(arg('trim', '11')) * scale;

const CAP = hex2rgb(capHex);
const bgDist = c => Math.round(Math.hypot(c[0] - BG[0], c[1] - BG[1], c[2] - BG[2]));

/* ── đổ khối ───────────────────────────────────────────────────────────────
   Bản đầu tô chân vát bằng MỘT màu phẳng tối hơn 14%, cắt phím ra thì thành
   miếng bẹt — không còn ra dáng phím nữa. Giờ chân vát là một mặt vát thật:
   pháp tuyến của nó hướng ra ngoài, nên mép nào quay về phía đèn thì sáng lên,
   mép đối diện tối đi, đúng kiểu hai ảnh mẫu.

   Đèn đặt ở trên–trái, giống `even diffuse studio light from the upper left`
   mà prompt yêu cầu, để khung và ảnh model sinh ra cùng một hướng sáng. */
const LIGHT_DIR = (() => { const l = [-0.6, -0.8]; const n = Math.hypot(...l); return [l[0]/n, l[1]/n]; })();
/* Sáng-tối viết dưới dạng KHÔNG THỨ NGUYÊN: t ∈ [−1, +1], cộng xong mới ánh xạ
   sang hệ số nhân thật, vì trần sáng-tối phụ thuộc màu phím chứ không cố định.

   ĐÃ THỬ VÀ ĐÃ THẤT BẠI — đừng thử lại: cho chân vát tối hơn nền để phím nổi
   khối như `input/3.png`. Nghe rất hợp lý, vì đo `1.png` (ảnh dò đúng 53/53)
   thì pixel tối nhất trong phím là #7A716C, TỐI HƠN NỀN 12 lum và chỉ cách nền
   24 đơn vị RGB — tức máy dò rõ ràng chịu được chân vát tối. Thử bốn cấu hình:

     Δlum −45, chuyển mượt   → 61 phím / 10 hàng
     Δlum −25, chuyển mượt   → 127 phím / 12 hàng
     Δlum −15, chuyển mượt   → 127 phím / 12 hàng
     Δlum −45, nếp gãy gắt   → 130 phím / 12 hàng

   Vì sao: màu đi từ mặt phím sáng xuống chân vát tối thì phải ĐI QUA đúng màu
   nền, và vùng "gần bằng nền" ấy là một VÀNH KHÉP KÍN nằm trong lòng phím. Nó
   cắt rời mặt phím khỏi chân vát, mặt nạ vỡ thành vành. Làm nếp gãy gắt lại
   cho vành mỏng đi cũng không cứu được: bản thân vành tối khép kín đã bị đọc
   thành cấu trúc riêng.

   `1.png` thoát được vì nó là ảnh chụp/vẽ tay — chỗ tối nằm rải rác không thành
   vành liên tục. Vẽ bằng công thức thì mọi thứ đối xứng hoàn hảo, nên vành
   luôn khép kín. Đó là lý do bản này giữ sàn MIN_D, chấp nhận phím ít nổi hơn
   3.png để đổi lấy dò đúng 53/53. */
const T_FACE = 0.45;   // chuyển sáng chéo trên mặt phím
const T_DIR  = 0.85;   // chênh sáng giữa mép hướng đèn và mép khuất
const T_DARK = 0.30;   // chân vát trầm hơn mặt phím cho ra chiều sâu
const T_SPEC = 0.25;   // vệt bóng ngay bên trong mép hướng đèn
const SKIRT_W = 0.15;  // bề rộng dải vát, theo cạnh ngắn của phím

const smooth = t => t * t * (3 - 2 * t);   // smoothstep: vát mượt, không gãy khúc

/* Chuyển đổi sRGB ↔ tuyến tính, dùng cho bước pha mép phím với nền. */
const srgb2lin = v => { const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
const lin2srgb = l => { const c = Math.max(0, Math.min(1, l));
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); };

/* Sàn an toàn: kéo mọi pixel ra xa nền tối thiểu MIN_D, giữ nguyên hướng màu.
   124 chứ không phải 120 vì kéo ra đúng 120 rồi làm tròn có thể rơi lại 119. */
const MIN_D = 124;
function keepAwayFromBg(c){
  const v = [c[0] - BG[0], c[1] - BG[1], c[2] - BG[2]];
  const d = Math.hypot(...v);
  if (d >= MIN_D || d === 0) return c;
  const k = MIN_D / d;
  return v.map((t, i) => Math.max(0, Math.min(255, Math.round(BG[i] + t * k))));
}

/* Dò hai đầu dải: tối nhất mà vẫn lệch nền ≥ MIN_D, sáng nhất mà chưa kênh nào
   tràn 255 và cũng chưa trôi lại về phía nền. */
function shadeRange(c){
  const ok = s => {
    const v = c.map(x => x * s);
    return bgDist(v) >= MIN_D && Math.max(...v) <= 255;
  };
  let lo = 1, hi = 1;
  for (let s = 1; s > 0.05; s -= 0.005){ if (!ok(s)) break; lo = s; }
  for (let s = 1; s < 4; s += 0.005){ if (!ok(s)) break; hi = s; }
  return [lo, hi];
}
const [S_LO, S_HI] = shadeRange(CAP);

/* Trường khoảng cách có dấu tới chữ nhật bo góc: âm = trong, và |giá trị| là
   khoảng cách tới mép. Có nó thì vừa biết pixel nằm trong hay ngoài, vừa biết
   nó cách mép bao xa để dựng dải vát — một phép tính lo cả hai việc. */
function sdRound(x, y, bx, by, bw, bh, r){
  const px = Math.abs(x - (bx + bw / 2)) - (bw / 2 - r);
  const py = Math.abs(y - (by + bh / 2)) - (bh / 2 - r);
  const qx = Math.max(px, 0), qy = Math.max(py, 0);
  return Math.hypot(qx, qy) + Math.min(Math.max(px, py), 0) - r;
}
/* Pháp tuyến hướng ra ngoài tại (x,y) — chính là hướng dốc của mặt vát. */
function outNormal(x, y, bx, by, bw, bh, r){
  const sx = Math.sign(x - (bx + bw / 2)) || 1, sy = Math.sign(y - (by + bh / 2)) || 1;
  const px = Math.abs(x - (bx + bw / 2)) - (bw / 2 - r);
  const py = Math.abs(y - (by + bh / 2)) - (bh / 2 - r);
  if (px > 0 && py > 0){                       // vùng bo góc: pháp tuyến toả tròn
    const n = Math.hypot(px, py) || 1;
    return [sx * px / n, sy * py / n];
  }
  return px > py ? [sx, 0] : [0, sy];          // vùng cạnh thẳng
}

function main(){
  if (!fs.existsSync(GEO)){
    console.error('Thiếu', GEO, '— chạy lại bước dump toạ độ từ input/1.png.');
    process.exit(1);
  }
  const geo = JSON.parse(fs.readFileSync(GEO, 'utf8'));
  const W = Math.round(geo.w * scale), H = Math.round(geo.h * scale);
  const px = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) px.set(BG, i * 3);

  /* Lấy mẫu phụ 4×4 theo lưới xoay. Mép răng cưa làm biên dạng phím lởm chởm,
     cắt phím ra là thấy viền bậc thang ngay. Lưới xoay (mỗi hàng lệch ngang một
     chút) khử răng cưa tốt hơn hẳn lưới đều ở cạnh gần thẳng đứng/nằm ngang —
     mà phím thì toàn cạnh như thế. */
  const S = 4, SUB = [];
  for (let a = 0; a < S; a++)
    for (let b = 0; b < S; b++)
      SUB.push([(b + 0.5) / S, (a + (b + 0.5) / S) / S]);

  let minD = 999;
  for (const k of geo.keys){
    const bx = k.x * scale + trim, by = k.y * scale + trim;
    const bw = k.w * scale - trim * 2, bh = k.h * scale - trim * 2;
    const r = Math.min(bw, bh) * 0.18;
    const skirt = Math.min(bw, bh) * SKIRT_W;  // bề rộng dải vát

    const x0 = Math.max(0, Math.floor(bx)), x1 = Math.min(W - 1, Math.ceil(bx + bw));
    const y0 = Math.max(0, Math.floor(by)), y1 = Math.min(H - 1, Math.ceil(by + bh));
    for (let y = y0; y <= y1; y++){
      for (let x = x0; x <= x1; x++){
        // độ phủ lấy từ 3×3 mẫu phụ — mép răng cưa thì cắt phím ra thấy bậc thang
        let hit = 0;
        for (const [sx, sy] of SUB)
          if (sdRound(x + sx, y + sy, bx, by, bw, bh, r) < 0) hit++;
        if (!hit) continue;
        const cov = hit / SUB.length;

        // đổ khối tính ở tâm pixel: gần mép thì là mặt vát, xa mép thì là mặt phím
        const cxp = x + 0.5, cyp = y + 0.5;
        const edge = Math.max(-sdRound(cxp, cyp, bx, by, bw, bh, r), 0);

        /* Mặt phím: chuyển sáng chéo theo hướng đèn, chạy suốt từ góc trên–trái
           xuống góc dưới–phải. Đây là phần diện tích lớn nhất của phím nên nó
           quyết định cảm giác khối, chứ không phải dải vát ở mép. */
        const fx = (cxp - bx) / bw - 0.5, fy = (cyp - by) / bh - 0.5;
        const along = -(fx * LIGHT_DIR[0] + fy * LIGHT_DIR[1]) * 2;   // ≈ +1 phía đèn, −1 phía khuất
        let t = T_FACE * along;

        if (edge < skirt){                                    // dải vát ở mép
          const s = smooth(1 - edge / skirt);              // 1 ở mép ngoài, 0 ở chân mặt phím
          const n = outNormal(cxp, cyp, bx, by, bw, bh, r);
          const lam = n[0] * LIGHT_DIR[0] + n[1] * LIGHT_DIR[1];  // +1 hướng đèn, −1 khuất
          t += (T_DIR * lam - T_DARK) * s;
        } else {
          /* Vệt bóng: dải sáng chạy ngay bên trong nếp gãy, phía hứng sáng —
             giống ánh phản trên nhựa bóng, và chính nó "vẽ" ra cái nếp. */
          const u = (edge - skirt) / (skirt * 1.6);
          if (u < 1 && along > 0) t += T_SPEC * (1 - u) * along;
        }
        t = Math.max(-1, Math.min(1, t));
        const shade = t < 0 ? 1 + t * (1 - S_LO) : 1 + t * (S_HI - 1);
        const col = keepAwayFromBg(CAP.map(v => Math.max(0, Math.min(255, v * shade))));
        minD = Math.min(minD, bgDist(col));

        /* Pha với nền TRONG KHÔNG GIAN TUYẾN TÍNH. Giá trị trong file PNG đã
           qua gamma sRGB, pha thẳng chúng với nhau là pha sai vật lý: mép phím
           sáng trên nền xám bị tối đi một dải, nhìn ra viền bẩn quanh phím. Đổi
           sang tuyến tính, pha, rồi đổi ngược lại thì mép sạch. */
        const o = (y * W + x) * 3;
        for (let c = 0; c < 3; c++)
          px[o + c] = lin2srgb(srgb2lin(col[c]) * cov + srgb2lin(px[o + c]) * (1 - cov));
      }
    }
  }

  writePNG(outFile, px, W, H);
  const rows = {};
  geo.keys.forEach(k => rows[k.row] = (rows[k.row] || 0) + 1);
  console.log(`Đã ghi ${outFile}`);
  console.log(`  ${W}×${H} · ${geo.keys.length} phím · hàng ${Object.values(rows).join('-')}`);
  console.log(`  nền ${bgHex} · mặt phím ${capHex} lệch nền ${bgDist(CAP)}` +
              ` · pixel tối nhất trên phím lệch nền ${minD}`);
  console.log(`  dải sáng-tối dùng được: ×${S_LO.toFixed(2)} → ×${S_HI.toFixed(2)}` +
              ` = ${(S_HI / S_LO).toFixed(1)} : 1` +
              (S_HI / S_LO < 2 ? '  ← hẹp, phím sẽ khó nổi khối; màu đậm/bão hoà rộng hơn nhiều' : ''));
  /* Ngưỡng 120 áp cho MẶT PHÍM, không áp cho chân vát — xem chú thích ở phần
     đổ khối. Chân vát tối hơn nền là bình thường, ảnh mẫu cũng vậy. */
  if (bgDist(CAP) < 120)
    console.log(`  ⚠ mặt phím ${capHex} chỉ lệch nền ${bgDist(CAP)} (<120) —` +
                ` máy dò sẽ khó tìm ra phím. Chọn màu xa nền hơn.`);
}

/* PNG 8-bit RGB, không dùng thư viện ngoài. */
function writePNG(file, rgb, W, H){
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++){
    raw[y * (W * 3 + 1)] = 0;                       // filter 0 = None
    rgb.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]));
}

const CRC_T = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++){
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf){
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return c ^ -1;
}

main();

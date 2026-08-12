/* Hình học mép phím dùng chung cho hai bộ cắt.
   Tách ra khi split-by-colour.js chép nguyên ba khối này từ cut-by-geometry.js —
   hai bản trôi khỏi nhau thì chất lượng mép của hai đường cắt lệch nhau âm thầm,
   mà lỗi kiểu đó chỉ lộ khi soi từng pixel phím xuất ra. */

/* SDF chữ nhật bo góc: <0 trong phím, >0 ngoài, |giá trị| = khoảng cách tới mép. */
function sdRound(x, y, bx, by, bw, bh, r){
  const cx = bx + bw/2, cy = by + bh/2;
  const qx = Math.abs(x - cx) - (bw/2 - r), qy = Math.abs(y - cy) - (bh/2 - r);
  return Math.hypot(Math.max(qx,0), Math.max(qy,0)) + Math.min(Math.max(qx,qy), 0) - r;
}

/* Lấy mẫu phụ 4×4 lưới xoay — mỗi hàng lệch ngang một chút. Lưới đều cho mép
   gần thẳng đứng/nằm ngang ra răng cưa, mà phím thì toàn cạnh như thế. */
const SUB = [];
for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++)
  SUB.push([(i + 0.5)/4 + (j % 2 ? 0.125 : -0.125), (j + 0.5)/4]);

/* Pha màu phải làm trong không gian tuyến tính — giá trị PNG đã qua gamma sRGB,
   pha thẳng là sai vật lý, mép phím sáng trên nền xám bị tối đi thành viền bẩn. */
const srgb2lin = v => { const s = v/255; return s <= 0.04045 ? s/12.92 : Math.pow((s+0.055)/1.055, 2.4); };
const lin2srgb = v => { const s = v <= 0.0031308 ? v*12.92 : 1.055*Math.pow(v, 1/2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s*255))); };

module.exports = { sdRound, SUB, srgb2lin, lin2srgb };

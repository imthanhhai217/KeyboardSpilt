/* Chạy dò phím trên mọi ảnh trong test_resource/input rồi ghi đè kết quả vào
   test_resource/output:
     <tên>-overlay.png  ảnh gốc + khung phím đã dò (kiểm khung có ôm đúng phím)
     <tên>-keys.png     bảng các phím đã cắt trên nền caro (kiểm mặt nạ / alpha)

   Cần Chrome trên máy và puppeteer-core:
     npm i puppeteer-core
     node test_resource/run-test.js
*/
const p = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.join(__dirname, '..');
const IN = path.join(__dirname, 'input');
const OUT = path.join(__dirname, 'output');
const PORT = 8787;
const CHROME = process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const MIME = { '.html':'text/html', '.png':'image/png', '.jpg':'image/jpeg',
               '.jpeg':'image/jpeg', '.webp':'image/webp', '.js':'text/javascript' };

// ảnh 2000px+ mất tới ~1 phút cho lượt quét tham số
const DETECT_TIMEOUT = 180000;

function serve(){
  return new Promise(res => {
    const s = http.createServer((req, rp) => {
      const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      fs.readFile(f, (e, d) => e
        ? (rp.writeHead(404), rp.end())
        : (rp.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }), rp.end(d)));
    });
    s.listen(PORT, () => res(s));
  });
}

const save = (file, dataUrl) =>
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const files = fs.readdirSync(IN).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort();
  if (!files.length) return console.error('Không có ảnh nào trong', IN);

  const server = await serve();
  const browser = await p.launch({ executablePath: CHROME, headless: 'new' });

  for (const f of files){
    const base = f.replace(/\.[^.]+$/, '');
    const pg = await browser.newPage();
    await pg.setViewport({ width: 1600, height: 1000 });
    await pg.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'networkidle2' });
    await pg.evaluate(u => loadImage(u), 'test_resource/input/' + f);
    await pg.waitForFunction('img !== null', { timeout: 60000 });
    await pg.click('#btnDetect');
    await pg.waitForFunction('keys.length > 0', { timeout: DETECT_TIMEOUT })
      .catch(() => {});

    const info = await pg.evaluate(() => {
      const rows = [];
      keys.forEach(k => (rows[k.row] ||= []).push(k));
      return { n: keys.length, status: document.getElementById('status').textContent,
               rows: rows.filter(Boolean).map(r => r.length).join('-') };
    });
    console.log(`${f}: ${info.n} phím [${info.rows}] — ${info.status}`);
    if (!info.n){ await pg.close(); continue; }

    save(path.join(OUT, base + '-overlay.png'), await pg.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = srcCv.width; c.height = srcCv.height;
      const x = c.getContext('2d');
      x.drawImage(srcCv, 0, 0); x.drawImage(ovCv, 0, 0);
      return c.toDataURL('image/png');
    }));

    save(path.join(OUT, base + '-keys.png'), await pg.evaluate(() => {
      const cvs = keys.map(k => renderKey(k));
      const cols = 11, pad = 16;
      const cw = Math.max(...cvs.map(c => c.width));
      const ch = Math.max(...cvs.map(c => c.height));
      const rows = Math.ceil(cvs.length / cols);
      const o = document.createElement('canvas');
      o.width = cols * (cw + pad); o.height = rows * (ch + pad);
      const x = o.getContext('2d');
      for (let i = 0; i < o.width; i += 20)          // nền caro để thấy vùng trong suốt
        for (let j = 0; j < o.height; j += 20){
          x.fillStyle = ((i/20 + j/20) & 1) ? '#d8d8d8' : '#f4f4f4';
          x.fillRect(i, j, 20, 20);
        }
      cvs.forEach((c, i) => x.drawImage(c,
        (i % cols) * (cw + pad) + (cw - c.width) / 2,
        Math.floor(i / cols) * (ch + pad) + (ch - c.height) / 2));
      return o.toDataURL('image/png');
    }));

    await pg.close();
  }

  await browser.close();
  server.close();
  console.log('Kết quả ghi vào', OUT);
})();

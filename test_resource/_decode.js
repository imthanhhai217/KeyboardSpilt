/* Decode một ảnh bất kỳ (JPEG/WebP/…) ra raw RGB bằng Chrome, in ra stdout:
   4 byte W (LE) + 4 byte H (LE) + W·H·3 byte RGB.
   Tách thành file riêng để cut-by-geometry.js giữ được đường PNG thuần zlib —
   ảnh PNG thì không đụng tới puppeteer, không tốn 1-2 giây khởi động Chrome. */
const p = require('puppeteer-core'), fs = require('fs'), path = require('path');
const SRC = process.argv[2];
const CHROME = process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ext = path.extname(SRC).slice(1).toLowerCase();
const mime = ext === 'jpg' ? 'jpeg' : ext;

(async () => {
  const b = await p.launch({ executablePath: CHROME, headless: 'new' });
  const pg = await b.newPage();
  await pg.goto('about:blank');
  const { W, H, data } = await pg.evaluate(async url => {
    const im = new Image(); im.src = url; await im.decode();
    const cv = document.createElement('canvas');
    cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(im, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height).data;
    const rgb = new Array(cv.width * cv.height * 3);
    for (let i = 0, j = 0; i < d.length; i += 4, j += 3){
      rgb[j] = d[i]; rgb[j+1] = d[i+1]; rgb[j+2] = d[i+2];
    }
    return { W: cv.width, H: cv.height, data: rgb };
  }, `data:image/${mime};base64,${fs.readFileSync(SRC).toString('base64')}`);
  await b.close();
  const head = Buffer.alloc(8);
  head.writeUInt32LE(W, 0); head.writeUInt32LE(H, 4);
  process.stdout.write(Buffer.concat([head, Buffer.from(data)]));
})();

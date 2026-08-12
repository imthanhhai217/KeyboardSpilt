# Prompt sinh ảnh bàn phím theo theme

Dùng để tạo thêm ảnh input cho Keyboard Splitter. Bố cục đích là **bàn phím
điện thoại 33 phím, 4 hàng `10-9-9-5`**, lấy từ `frame-4-geometry.json` — hình
học đo bằng máy dò trên `input/4.jpeg`, không phải số bịa.

> Bản trước nhắm bố cục desktop 53 phím `9-11-10-9-9-5` rút từ `input/1.png` /
> `input/2.png`. Toàn bộ hệ thống prompt đã chuyển sang bố cục điện thoại; phần
> lý lẽ về màu, tương phản, bóng đổ và khe hở thì giữ nguyên vì nó không phụ
> thuộc bố cục. Vai trò phím ánh xạ sang: Ctrl → phím đổi chế độ (chỗ iOS in
> "123"), hai phím Fn → phím cạnh nó và phím dấu chấm, hàng minh hoạ → hàng 1.

> **Đã tích hợp sẵn vào web.** Mở mục **"Sinh ảnh bằng AI"** ở đầu panel bên
> phải: chọn nhà cung cấp, dán API key, chọn chủ đề và **bảng màu** → bấm **Copy prompt** để
> dán sang công cụ khác, hoặc **Tạo ảnh & nạp vào công cụ** để sinh ảnh rồi tự
> dò phím luôn. File này là bản tham chiếu và là nơi giải thích *vì sao* prompt
> phải như vậy.
>
> **Google Gemini gọi thẳng được từ trình duyệt. OpenAI thì không** —
> `api.openai.com` không trả header `Access-Control-Allow-Origin` trên response
> thật (preflight thì qua), nên bắt buộc trỏ ô **Base URL** sang một proxy có
> bật CORS.
>
> Lưu ý REST của Gemini: tài liệu curl ghi `"aspectRatio": "16:9"` nhưng API
> thật chỉ nhận **tên enum** (`ASPECT_RATIO_SIXTEEN_BY_NINE`,
> `IMAGE_SIZE_TWO_K`). Trong web bạn cứ gõ `4:3` / `2K`, code tự đổi sang enum.

Phần **RÀNG BUỘC KỸ THUẬT** là thứ quyết định công cụ dò được hay không, đừng bỏ.
Phần **THEME** và **BIẾN THỂ** là chỗ thay đổi tự do.

## Biến thể — để 15 theme không ra cùng một bố cục

Bản prompt đầu tiên khoá cứng chỗ đặt màu (Shift/Backspace luôn màu A, phím đổi
chế độ/Enter luôn màu B), chỗ đặt hoạ tiết (luôn ở phím đầu và cuối hàng 2-3-4) và cả glyph —
nên đổi theme chỉ ra đúng một bàn phím được sơn lại. Giờ có **7 trục biến thể**,
gieo ngẫu nhiên bằng nút 🎲 trên web:

| trục | số phương án | ví dụ |
|---|---|---|
| dáng phím | 5 | giống mẫu · lòng lõm · chiclet · men sứ · nhám lì |
| nhấn màu | 6 | giống mẫu · chia trái–phải · bốn phím lệnh · viền ngoài · rải rác · đảo sáng–tối |
| **phổ màu** | **7** | giống mẫu · thêm màu C · mỗi hàng một màu · khối màu · rải năm màu · chuyển sắc theo hàng · viền phổ |
| hàng 1 | 5 | giống mẫu · vẽ hết 9 phím · đảo bên · xen kẽ · kẹp giữa |
| **trang trí** | **13** | giống mẫu · rải rác · sạch trơn · bốn góc · một hàng · dày ở mép · viền chỉ · chấm bi · nửa phím · gạch chéo · huy hiệu nhỏ · hoa văn kín · viền góc |
| phím Space | 5 | panorama · huy hiệu · viền chỉ · chuyển sắc · hoạ tiết lặp |
| glyph phím lệnh | 5 | outline · vật thay glyph · đặc + hoạ tiết · bỏ trống · đục lỗ |

**Bảy trục này chỉ đụng tới thẩm mỹ.** Bộ khung mà máy dò dựa vào — nền xám,
không đế, khe hở, độ tương phản, đúng `10-9-9-5`, không phối cảnh — nằm ngoài,
không phương án nào chạm tới. Đã quét **1 472 prompt** (15 theme + chủ đề tự nhập
× từng phương án của từng trục × cả hai chế độ sinh mới / vẽ đè): không prompt
nào sót placeholder, không prompt nào còn sót dấu vết bố cục desktop (`53`,
`9-11-10-9-9-5`, `Ctrl`, `Fn`, `row 5`, `row 6`, `ANSI`), và mọi prompt đều còn
đủ các mục bắt buộc của chế độ đó.

### Hai trục vừa mở rộng

**`phổ màu` (mới).** Trước đây bàn phím nào cũng chỉ là *một nền + hai nhấn* —
màu A đặt ở Shift/Backspace, màu B ở phím đổi chế độ/Enter, còn lại đồng loạt
màu nền. Hơn 20 phím ở giữa bảng không bao giờ được đụng tới. Trục này quyết định **màu C và màu
điểm xuyết lan tới đâu** trong đám phím đó: nguyên một hàng, một khối dọc, rải
kiểu confetti, chuyển sắc dần từ trên xuống, hay chỉ viền ngoài.

Nó **chồng lên** trục `nhấn màu` chứ không thay: trục kia vẫn quyết định A/B nằm
ở đâu, trục này chỉ tô vào phần "còn lại là màu nền". Hai trục vì thế không bao
giờ nói ngược nhau — đó cũng là thứ bài quét 1 472 prompt ở trên kiểm.

**`trang trí` (6 → 13).** Sáu phương án cũ thật ra chỉ là *một* thủ pháp — "hoạ
tiết nhỏ ở góc phím" — khác nhau mỗi chỗ đặt, nên phím nào cũng trơ. Bảy phương
án mới là bảy cách vẽ khác hẳn và phủ được **mọi phím trắng** chứ không phải vài
phím: `viền chỉ` (đường viền lặn hẳn trong mặt phím, không chạm mép phím), `chấm bi` (lưới chấm đều),
`nửa phím` (chia chéo hai mảng màu phẳng), `gạch chéo` (2–3 sọc song song),
`huy hiệu nhỏ` (huy hiệu tròn giữa phím), `hoa văn kín` (micro-pattern kín mặt
phím), `viền góc` (ngoặc vuông hai góc đối).

Hoạ tiết dày **không** làm máy dò hỏng, và lý do nằm ở `colSpan()`: nó đo
*khoảng phủ* từ pixel phím đầu tiên tới pixel phím cuối cùng của mỗi cột, chứ
không đếm số pixel. Hoa văn có rỗng ở giữa thì khoảng phủ vẫn trải hết chiều cao
phím. Hai thứ thật sự nguy hiểm đã thành ràng buộc kỹ thuật riêng: hoạ tiết
**tràn ra khỏi mép phím** (lấp mất khe, hai phím dính thành một hộp) và **dải
màu xám vắt ngang phím** (đúng màu nền → phím bị cắt làm đôi).

Chọn **"Giống ảnh mẫu"** thì mọi trục về phương án 0 — bám sát `input/4.jpeg`:
hàng 1 mười phím đều nhau, phím **phẳng** không chân vát, Shift/Backspace ở hai
đầu hàng 3, hàng 4 là phím đổi chế độ · phím nhỏ · Space · phím nhỏ · Enter.

---

## Prompt sinh mới — bản thật, dump từ `index.html`

Không chép tay nữa: khối dưới đây là output thật của `buildPrompt('Christmas')`
với mọi trục ở phương án 0, dump bằng puppeteer. Đổi theme/bảng màu/trục thì chỉ
mấy dòng THEME, Palette, LAYOUT row 1, COLOUR PLACEMENT, PALETTE SPREAD,
DECORATION và spacebar đổi theo; phần TECHNICAL CONSTRAINTS thì cố định.

```
Top-down product photo of a LOOSE SET of 33 individual keycaps, laid out
on a flat sheet of grey paper in the shape of a phone keyboard layout. This is a
keycap set that has NOT been installed on anything — there is no keyboard, no
case, no frame, no plate, no tray, no base panel. The caps rest directly on the
grey sheet and the grey sheet fills the entire image, edge to edge.

THE CAPS ARE COMPLETELY BLANK. No letters, no numbers, no punctuation, no
legends of any kind on any cap. Do not write A, B, C, Q, W, E, 1, 2, 3 or any
other character anywhere. Only pictorial artwork and glyph symbols as described
below.

THEME: Christmas
Palette — use these exact colours and no others:
  base colour = warm cream #F7E6C4
  accent A = vivid holly red #E01B24
  accent B = bright pine green #0A8F3C
  accent C = warm gold #F2B705
  highlight colour = icy blue #1FA8E8
Artwork style: soft claymation, hand-painted

LAYOUT — exactly 4 rows. This is a PHONE keyboard (mobile QWERTY): no function
row, no number row, no arrow cluster, no right-hand column. Rows 1, 3 and 4 all
begin at one common left edge and end at one common right edge; row 2 is the
single exception — inset by half a keycap on the left and on the right. No row
is left-aligned with a ragged right edge, no row is left half-empty. All four
rows use caps of the SAME height and the vertical gaps between rows are equal.
  row 1 (10 keys): 10 caps of equal width in one unbroken run spanning the
                   full board width. The first 6 are illustrated, each
                   showing ONE subject from this list and never two on the
                   same cap — gift, wreath, gingerbread man, tree, bauble,
                   holly — and the last 4 are completely plain. Every cap
                   in the row is the same width, and the spacing between
                   them is the same as in every other row.
  row 2 (9 keys):  9 equal 1u keycaps, inset half a keycap on both sides,
                   otherwise plain
  row 3 (9 keys):  Shift (1.35u), 7 plain 1u keycaps, Backspace (1.35u)
                   — spanning the full board width
  row 4 (5 keys):  the mode-switch cap (1.3u), a small cap (1.3u, small themed
                   object), the Spacebar (5.4u — by far the widest cap on the
                   board), a small 1u cap, Enter (1.9u)
                   — spanning the full board width

COLOUR PLACEMENT: Shift and Backspace are accent A. The mode-switch cap, Enter and any plain
caps in row 1 are accent B. Every other cap is the base colour.

PALETTE SPREAD: Use only the base colour and accents A and B — no other colour anywhere on
the board.

DECORATION: A small gift ornament sits in a corner of the first and last blank cap of
rows 2 and 3. Every other blank cap is completely plain.
Shift shows an outline arrow-up glyph, Backspace an outline backspace
glyph, Enter an outline return glyph.
The spacebar carries one wide panoramic illustration of Santa's sleigh
flying over a snowy village at night.

RENDER: flat phone-keyboard keys: plain rounded rectangles of solid colour, no
bevel, no relief, no gloss and no shadow, under flat even light. Clean
product-render look.

TECHNICAL CONSTRAINTS (mandatory):
- Background: flat, perfectly uniform neutral grey #878787. No gradient, no
  vignette, no texture, no glow, no reflections, no props.
- NOTHING BEHIND OR AROUND THE KEYCAPS. No case, no plate, no tray, no panel,
  no shadow slab, and above all NO ROUNDED RECTANGULAR SLAB sitting under the
  caps. Do not draw a keyboard body of any colour, and do not frame the layout
  with a border, a mat, a card or a darker surround. The flat grey runs from
  the very left edge of the image to the very right edge, and from the top edge
  to the bottom edge, with no other surface visible anywhere in the picture.
  If you can see any shape behind the caps other than flat grey, it is wrong.
- NO SHADOWS AT ALL. The keycaps cast nothing onto the background: no drop
  shadow, no contact shadow, no ambient occlusion, no dark halo, no soft
  darkening anywhere around a cap. The background stays exactly #878787 right
  up to the edge of every cap, and the cap edge is a clean hard boundary.
  Shading, if the key style calls for any, exists only INSIDE a cap.
- Every keycap clearly separated: an unbroken strip of pure background between
  neighbours, at least 8% of a key's width. Keys must never touch or overlap.
- Ornaments and artwork live ENTIRELY INSIDE their own cap. Nothing bleeds past
  a cap edge, spans two caps, or trails into the gap between caps. Inside a cap
  the artwork may be as busy as you like — dense patterns are fine — but no part
  of an ornament may be the background grey #878787 or anything close to it. A
  cap may be split into two flat colours, but never by a grey, neutral or
  washed-out band — a stripe at background brightness cutting across a cap makes
  the cap read as two separate keys.
- CONTRAST IS CRITICAL, and it is about DISTANCE FROM the background #878787,
  not about being dark. Every cap colour must sit far from that grey in RGB —
  either much brighter, or strongly saturated. Bright vivid colours qualify just
  as well as deep ones: #E01B24, #F4650C, #00E8FF and #FF2E88 are all excellent.
  What kills the image is a colour that is BOTH mid-brightness AND low
  saturation. So: never muted, sage, slate, dusty, ash, taupe, pastel, greyish
  or washed-out — those land on top of the background and the keycap vanishes.
  Mid greens, mid purples and mid browns are the usual offenders; push them
  either vivid or deep, never leave them at the brightness of the background.
  Saturation should read as poster-bright, not as a faded vintage print.
  Reproduce the palette colours exactly: base colour #F7E6C4 clearly
  BRIGHTER than the background, accent A #E01B24 clearly DARKER than the
  background, accent B #0A8F3C clearly DARKER than the background, accent
  C #F2B705 clearly BRIGHTER than the background, highlight colour #1FA8E8
  clearly DARKER than the background.
- The key counts per row are exact: 10, 9, 9, 5 — 33 keycaps in total. Count
  each row before you draw. Row 1 has the most caps and row 4 the fewest; rows
  2 and 3 hold the same number (9), but row 3 reaches the full board width
  because its first and last caps are wide command caps, while row 2 is inset.
- EXACTLY 33 caps and nothing else. No 34th cap, no spare cap, no stray cap
  floating below the spacebar or off to one side, no puller, no switch, no
  packaging, no decorative object anywhere in the image.
- Rows 1, 3 and 4 all start at the same left edge and end at the same right
  edge — measure it. A row with fewer caps uses WIDER caps to reach that same
  edge; it never stops short and it never leaves a hole in the middle of the
  row. Row 2 is the single exception: it is inset by half a cap on the left and
  on the right, and it is inset by the SAME amount on both sides.
- Vertical gaps between rows are roughly twice the horizontal gaps between
  neighbouring caps in a row, and every row sits on its own clean horizontal
  band — rows never interlock or overlap vertically.
- Straight orthogonal grid. No perspective, no tilt, no rotation, no fisheye.
- No letters, no numbers, no words, no legends anywhere on the keycaps. This
  is a blank keycap set: not one single alphanumeric character in the image.
- No watermark, no logo, no signature, no caption anywhere in the image.
- Margin of clean background around the whole keyboard.
- Output at least 2000px on the long side.
```

---

## Bộ theme sẵn dùng

Mỗi màu kèm mã hex, và mã đó **đã đo bằng đúng công thức của máy dò** — khoảng
cách RGB tới nền `#7C7C7C`. Thấp nhất trong toàn bộ 135 màu (15 theme × 5 + 12
bảng màu × 5) là **121**, trong khi ngưỡng hỏng nằm quanh 90.

**Năm màu chứ không phải ba.** Bản trước chỉ có nền + A + B, nên bàn phím nào
cũng là "một nền, hai màu nhấn ở bốn phím lệnh" — hơn 40 phím ở giữa bảng không
bao giờ được đụng tới, nhìn rất đơn điệu. Đối chiếu với `colors.csv` của
ui-ux-pro-max thì palette thật đều 4–5 hue, nên bảng theme cũng chuyển sang năm:

| ô | vai trò | diện tích |
|---|---|---|
| `base` | nền phím | lớn — phần lớn bàn phím |
| `a` | nhấn chính — Shift / Backspace | 4 phím |
| `b` | nhấn phụ — phím đổi chế độ / Enter | 4 phím |
| `c` | **mới** — mảng vừa: nguyên một hàng, một khối dọc | 5–15 phím |
| `hi` | **mới** — điểm xuyết: hoạ tiết, viền chỉ, chi tiết glyph | diện tích nhỏ, rải khắp |

Dùng tới đâu là do trục **`phổ màu`** quyết — phương án 0 vẫn chỉ dùng
`base+a+b`.

**Màu** — năm ô mỗi theme:

| # | `{{THEME_NAME}}` | `{{BASE_COLOR}}` | `{{ACCENT_A}}` | `{{ACCENT_B}}` | `{{ACCENT_C}}` | `{{HIGHLIGHT}}` |
|---|---|---|---|---|---|---|
| 1 | Christmas | warm cream `#F7E6C4` | vivid holly red `#E01B24` | bright pine green `#0A8F3C` | warm gold `#F2B705` | icy blue `#1FA8E8` |
| 2 | Halloween | bone white `#F3E9D2` | blazing pumpkin orange `#F4650C` | electric violet `#7B2FF7` | toxic lime `#A3E019` | deep teal `#00A38C` |
| 3 | Sakura / Hanami | pale ivory `#FBEFE9` | vivid sakura pink `#F0568F` | vivid orchid purple `#B31CC4` | fresh leaf green `#0FA83F` | warm gold `#F0B429` |
| 4 | Ocean / Tide | sea-foam white `#E6FAFF` | hot coral `#FF5A48` | vivid teal `#009EB4` | sunny yellow `#FFC531` | deep navy `#10367F` |
| 5 | Autumn / Harvest | oat beige `#F6E4C1` | burnt orange `#E2551A` | deep olive green `#3E6B0A` | golden mustard `#E8A200` | berry red `#C41E3A` |
| 6 | Space / Cosmos | deep space navy `#171A3C` | magenta nebula `#FF3EA5` | bright cyan `#23D7F0` | solar orange `#FF8A1F` | lime `#B6F02A` |
| 7 | Cyberpunk Neon | near-black charcoal `#14111F` | hot pink `#FF2E88` | electric cyan `#00E8FF` | acid lime `#C6FF00` | deep purple `#7B2FF7` |
| 8 | Cottagecore | butter cream `#FBEFC6` | warm terracotta `#E2673A` | herb green `#0B7A3B` | honey gold `#F0A81C` | sky blue `#2E9BE0` |
| 9 | Retro Arcade | bone white `#F2ECE0` | cherry red `#ED2B2B` | cobalt blue `#1F4FE0` | coin yellow `#FFC400` | pixel green `#14C43C` |
| 10 | Desert / Southwest | sand ivory `#F7E3BE` | rust clay `#D9481F` | turquoise `#00A9A5` | sunset gold `#F2A20C` | sky blue `#2E8FE0` |
| 11 | Nordic / Winter | snow white `#F2F6FA` | lingonberry red `#D81E3C` | deep navy blue `#16358C` | ice blue `#2FB5E0` | warm gold `#E8A93C` |
| 12 | Botanical Lab | paper white `#F4F1E6` | deep rose red `#E0355F` | forest green `#026B2E` | terracotta `#D2622B` | sunny yellow `#F2C10D` |
| 13 | Sushi / Izakaya | rice white `#F7F2E6` | tuna red `#E42B37` | bright matcha green `#4FB000` | deep indigo `#1B34A8` | salmon pink `#FF7A5C` |
| 14 | Steampunk | aged parchment `#EFDFB8` | oxblood `#8E1F22` | verdigris teal `#009C93` | brass gold `#D99A15` | copper `#C25A1F` |
| 15 | Candy / Sweets | milk white `#FDF3F0` | strawberry pink `#FF4D8D` | jade green `#00B389` | lemon yellow `#FFD21F` | sky blue `#38B6FF` |

**Nội dung** — hoạ tiết, cảnh trên phím Space, phong cách vẽ:

| # | `{{THEME_NAME}}` | `{{MOTIF}}` | `{{SCENE}}` | `{{ART_STYLE}}` |
|---|---|---|---|---|
| 1 | Christmas | gift, wreath, gingerbread man, tree, bauble, holly | Santa's sleigh flying over a snowy village at night | soft claymation, hand-painted |
| 2 | Halloween | pumpkin, ghost, wreath of twigs, bare tree, bat, spider | moonlit graveyard with crooked headstones | storybook illustration, cobweb line art |
| 3 | Sakura / Hanami | cherry blossom, koi, paper lantern, fan, origami crane, torii | river of falling petals under a night torii gate | delicate watercolour, gold linework |
| 4 | Ocean / Tide | shell, starfish, coral, jellyfish, anchor, wave | whale breaching through a moonlit ocean | gouache, soft gradients |
| 5 | Autumn / Harvest | maple leaf, acorn, pumpkin, mushroom, chestnut, wheat | misty forest path buried in fallen leaves | textured paper illustration |
| 6 | Space / Cosmos | planet, rocket, astronaut, UFO, galaxy, comet | spiral galaxy over a crater-pocked moon | flat vector with soft glow |
| 7 | Cyberpunk Neon | circuit chip, drone, hologram, katana, capsule, antenna | rainy neon megacity skyline at night | synthwave, chrome edges |
| 8 | Cottagecore | teapot, jam jar, hen, honeycomb, wildflower, basket | rolling meadow with a thatched cottage | pastel pencil, soft grain |
| 9 | Retro Arcade | joystick, pixel heart, cartridge, coin, ghost sprite, D-pad | pixel-art landscape with an 8-bit sunset | chunky pixel art with soft 3D shading |
| 10 | Desert / Southwest | cactus, sun, lizard, pottery, feather, agave | canyon at sunset with tall mesas | flat geometric, warm palette |
| 11 | Nordic / Winter | snowflake, reindeer, mitten, pine, sweater knit, cabin | aurora over a frozen fjord | scandinavian folk, geometric |
| 12 | Botanical Lab | monstera, fern, cactus, terrarium, watering can, seedling | greenhouse interior full of hanging plants | botanical plate illustration |
| 13 | Sushi / Izakaya | nigiri, ramen bowl, sake bottle, chopsticks, tamago, lantern | night alley of izakaya lanterns | thick-line cartoon, glossy |
| 14 | Steampunk | gear, goggles, airship, pocket watch, valve, key | brass airship over a clockwork city | etched engraving with metallic sheen |
| 15 | Candy / Sweets | lollipop, donut, cupcake, gummy bear, macaron, ice cream | candy landscape with chocolate rivers | glossy 3D render, bouncy shapes |

Hai theme **Space** và **Cyberpunk** dùng nền phím tối — chính vì thế mà prompt
gọi màu thứ nhất là `base colour` chứ không còn là "light colour" như bản cũ.

---

## Bảng màu — chọn rời khỏi chủ đề

Trước đây màu dính cứng vào theme: muốn Christmas mà phối tím thì phải sửa
tay trong ô prompt. Giờ trên web có mục **Bảng màu** ngay dưới ô Chủ đề:

- **Theo chủ đề** — đúng bộ màu của theme, y như trước.
- **12 bộ dựng sẵn** (bảng dưới) — đè lên màu của theme, giữ nguyên motif,
  scene và art style. Nút 🎲 cạnh ô chọn gieo đại một bộ khác.
- **Tự chọn…** — năm ô color picker + năm ô tên. Bỏ trống tên thì công cụ tự đặt
  theo hue và độ sáng (`deep violet`, `bright teal`, `off-white`…), vì model đọc
  tên màu tốt hơn đọc riêng mã hex.

Mọi bộ đều **năm ô**: nền phím, nhấn A, nhấn B, nhấn C, điểm xuyết. Bản trước chỉ
có ba ô đầu. Bộ lưu trong `localStorage` từ bản cũ vẫn đọc được — thiếu ô nào thì
bù bằng màu mặc định chứ không để trống.

Ngay dưới ô chọn là các ô màu kèm **khoảng cách RGB tới nền `#7C7C7C`** — đúng
phép đo mà máy dò dùng. Dưới 90 thì số đổi sang đỏ và hiện cảnh báo; xem phần
"Vì sao có mấy ràng buộc đó" bên dưới để biết vì sao lại là 90.

Có bảng màu cụ thể thì prompt thêm một dòng vào mục CONTRAST, nói rõ từng màu
nằm phía nào của nền — `base colour #F7E6C4 clearly BRIGHTER than the
background, accent A #E01B24 clearly DARKER…`. Không có dòng này thì model hay
kéo màu về giữa thang sáng, mà giữa thang chính là chỗ phím biến mất.

Chủ đề **Tự nhập…** + bảng màu **Theo chủ đề** = không có màu nào cố định, prompt
để model tự chọn năm màu (vẫn kèm ràng buộc tương phản).

| bộ dựng sẵn | nền phím | nhấn A | nhấn B | nhấn C | điểm xuyết | d tới nền |
|---|---|---|---|---|---|---|
| Đỏ – lục cổ điển | warm cream `#F7E6C4` | vivid holly red `#E01B24` | bright pine green `#0A8F3C` | warm gold `#F2B705` | icy blue `#1FA8E8` | 178 / 165 / 132 / 178 / 149 |
| Cam – tím lễ hội | bone white `#F3E9D2` | blazing pumpkin orange `#F4650C` | electric violet `#7B2FF7` | toxic lime `#A3E019` | deep teal `#00A38C` | 183 / 166 / 145 / 146 / 131 |
| Hồng – lam ngọt | milk white `#FDF3F0` | strawberry pink `#FF4D8D` | vivid teal `#009EB4` | lemon yellow `#FFD21F` | electric violet `#7B2FF7` | 210 / 140 / 140 / 182 / 145 |
| Neon đêm | near-black charcoal `#14111F` | hot pink `#FF2E88` | electric cyan `#00E8FF` | acid lime `#C6FF00` | bright violet `#9B30FF` | 176 / 153 / 210 / 195 / 155 |
| Vũ trụ | deep space navy `#171A3C` | magenta nebula `#FF3EA5` | bright cyan `#23D7F0` | solar orange `#FF8A1F` | lime `#B6F02A` | 155 / 151 / 172 / 161 / 153 |
| Đất nung – lục | sand ivory `#F7E3BE` | rust clay `#D9481F` | deep olive green `#3E6B0A` | sunset gold `#F2A20C` | turquoise `#00A9A5` | 173 / 141 / 131 / 167 / 138 |
| Bắc Âu | snow white `#F2F6FA` | lingonberry red `#D81E3C` | deep navy blue `#16358C` | ice blue `#2FB5E0` | warm gold `#E8A93C` | 211 / 146 / 125 / 138 / 133 |
| Biển sâu | sea-foam white `#E6FAFF` | hot coral `#FF5A48` | deep sapphire `#123FA8` | sunny yellow `#FFC531` | vivid teal `#009EB4` | 210 / 145 / 130 / 168 / 140 |
| Cẩm thạch – đồng | aged parchment `#EFDFB8` | oxblood `#8E1F22` | verdigris teal `#009C93` | brass gold `#D99A15` | copper `#C25A1F` | 163 / 131 / 130 / 142 / 121 |
| Tím mận – vàng | pale ivory `#FBEFE9` | vivid plum magenta `#C41BA8` | golden amber `#C8860A` | vivid orchid `#B31CC4` | fresh leaf green `#0FA83F` | 203 / 129 / 137 / 132 / 132 |
| Đơn sắc lam | ice white `#EDF3FB` | deep cobalt `#1230B0` | bright azure `#0091E6` | sky blue `#37B6FF` | deep indigo `#10307A` | 208 / 140 / 164 / 159 / 132 |
| Đơn sắc đỏ | linen white `#F6EFE6` | deep crimson `#B0102A` | bright vermilion `#EF3B14` | coral `#FF7A5C` | deep maroon `#7A0D1E` | 198 / 145 / 168 / 135 / 145 |

Thấp nhất cả bảng giờ là **121** (`copper #C25A1F`). Bản trước có `deep plum
#8A1B6B` chỉ đạt **99** — vẫn trên ngưỡng hỏng 90 nhưng sát mép, model vẽ nhạt đi
một chút là bắt đầu rủi ro, nên đã đổi sang `vivid plum magenta #C41BA8` (129).
Tím là hue khó nhất: mọi biến thể "mận thẫm" thử qua đều rơi vào khoảng 99–119,
phải đẩy hẳn sang tươi mới vượt 120.

### Tím và nền khoá màu — hai phép kiểm khác nhau

Khoảng cách nền ở bảng trên đo tới nền xám `#7C7C7C`, dùng cho **bước dò phím**.
Khi bật nền khoá màu (`--bg '#FF00FF'`) thì có thêm một phép kiểm thứ hai, độc
lập hẳn: màu phím có **trùng SẮC** với magenta không. Trùng sắc thì máy khoá
nuốt nguyên phím — không phải nhạt đi hay lệch màu, mà mất hẳn.

Thước là khoảng cách giữa hai *hướng màu* (RGB chia cho kênh mạnh nhất, nên bỏ
được độ sáng), bán kính 0.42. Đo hết 15 theme và 12 bảng dựng sẵn:

| màu | khoảng cách sắc | kết luận |
|---|---|---|
| `electric violet #7B2FF7` (Halloween, Neon đêm) | 0.54 | an toàn |
| `strawberry pink #FF4D8D` (Candy) | 0.54 | an toàn |
| `hot pink #FF2E88`, `magenta nebula #FF3EA5` | 0.50 / 0.43 | an toàn, sát mép |
| `vivid plum magenta #C41BA8` (Tím mận – vàng) | 0.20 | **bị nuốt** |
| `vivid orchid #B31CC4` (Sakura, Tím mận – vàng) | 0.17 | **bị nuốt** |

Ba màu cuối không vá được ở khâu ảnh — hai màu trùng sắc thì không thước nào
tách nổi, đúng như phông xanh không quay được diễn viên mặc áo xanh. Web tự dò
và báo đỏ ngay dưới ô bảng màu khi gặp; cách xử lý là đổi bảng màu hoặc tắt nền
khoá màu.

Đây cũng là chỗ bản trước sai theo hướng ngược lại: prompt cấm luôn cả họ
"magenta, pink, fuchsia, violet" trên phím, trong khi Halloween lại có accent B
là `electric violet #7B2FF7` — prompt tự cãi nhau. Cấm rộng vừa sai vừa thừa:
bàn phím violet nền magenta cắt ra đủ 33 phím, màu giữ nguyên `#7B2FF7` không
lệch một đơn vị. Điều cấm giờ nêu đúng một màu — chính cái magenta của nền.

---

## Vì sao có mấy ràng buộc đó

Rút ra từ những ảnh công cụ **dò hỏng**:

**Nền phải là xám trung tính phẳng.** `sample2.jpg` có nền kem và quầng sáng vàng
loang — phím màu kem gần như trùng nền, dò ra 51 hộp lệch hàng. Nền xám trung
tính cách xa mọi màu phím trong không gian RGB, nên phím tối lẫn phím sáng đều
tách được bằng cùng một ngưỡng.

**Không dùng màu phím xám / be xám / muted / sage / slate / pastel.** Công cụ
tách phím tối bằng khoảng cách màu tới nền. Số đo thật:

| ảnh | phím | khoảng cách tới nền | kết quả |
|---|---|---|---|
| `1.png` | xanh lá đậm | **117** | dò đúng |
| ảnh Dreamina (Sakura) | tím mận | **83** | hộp lệch, chỉ ôm được một dải |
| ảnh Dreamina (Sakura) | "muted sage" | **21** | **không ra hộp nào** |

Dưới ~90 là bắt đầu hỏng, dưới ~40 thì phím biến mất hẳn. Đây chính là lý do
bảng theme ở trên đã đổi hết các màu nhấn nhạt/xỉn (`muted sage`, `slate blue`,
`mint green`, `matcha green`, `dried rose`…) sang bản đậm và bão hoà.

**Nhưng "xa nền" KHÔNG có nghĩa là "phải tối".** Đây là chỗ prompt cũ hiểu sai
và làm ảnh ra xỉn màu. Nhìn `buildMask()` trong `index.html` thì luật nhận phím
là:

```
lum − lumNền > up        (đường "sáng")
   HOẶC   |rgb − rgbNền|² > dn²   (đường "màu")
```

Chỉ có **khoảng cách**, không có chữ "tối" nào. Màu càng rực thì càng xa
`#7C7C7C`, thường còn xa hơn màu thẫm:

| màu | khoảng cách tới nền |
|---|---|
| `#00E8FF` cyan neon | **210** |
| `#F4650C` cam bí ngô | **166** |
| `#E01B24` đỏ tươi | **165** |
| `#FF2E88` hồng nóng | **153** |
| `#7A1F2B` đỏ mận thẫm *(bảng cũ)* | 123 |
| `#3F6B3A` xanh lá xỉn *(bảng cũ)* | 91 ❌ |

Prompt cũ ghi `Both accent colours must be DEEP AND SATURATED, clearly darker
than the background` — câu "clearly darker" cắt mất đúng nửa quang phổ nơi màu
bắt mắt nằm, ép mọi theme thành kem nhạt + hai màu thẫm. Tệ hơn: nó *không*
đảm bảo dò được, vì màu thẫm mà nhạt độ bão hoà (`#3F6B3A`, `#2A4F4A`) vẫn rơi
xuống dưới ngưỡng — bảng theme cũ có 5–6 màu như vậy.

Ràng buộc mới phát biểu theo đúng thứ máy đo: **xa `#7C7C7C`, sáng hơn hay bão
hoà hơn đều được**; thứ giết ảnh là màu vừa *lưng chừng độ sáng* vừa *nhạt độ
bão hoà*. Bảng 15 theme đã được đo lại toàn bộ, 45/45 màu đạt `d ≥ 120`.

Kiểm lại bất cứ lúc nào bằng công thức trên — chỉ cần đổi hex sang RGB rồi tính
khoảng cách Euclid tới `(124,124,124)`; giữ ≥ 120 là an toàn.

**Nền phím không nhất thiết phải sáng.** `Space` và `Cyberpunk` giờ dùng nền
phím gần đen với hoạ tiết neon — vẫn dò được vì `#171A3C` cách nền tận 155.
Nhờ vậy prompt gọi màu thứ nhất là `base colour`, và mục COLOUR PLACEMENT cũng
đã đổi theo (bản cũ ghi "the light colour", sẽ mâu thuẫn với hai theme này).

**Diễn đạt count thành ràng buộc HÌNH HỌC, đừng bắt model đếm số trừu tượng.**
Bài học này rút từ bố cục desktop cũ và vẫn đúng nguyên: prompt lúc đó ghi
`left-aligned as listed` kèm các count `9-11-10-9-9-5`, model ảnh có prior rất
mạnh "bàn phím = hình chữ nhật" nên tự san đều thành `9-10-10-10-9-5` — tổng vẫn
đủ phím nhưng phân bố khác, và `assignNames()` trong `index.html` đặt tên *theo
số phím trong hàng*, nên hàng chữ bị gọi sai hàng loạt.

Bố cục điện thoại phát biểu cùng một ý bằng hình học của chính nó: **hàng 1, 3 và
4 trải đúng cùng một khoảng x, chỉ hàng 2 thụt vào nửa phím mỗi bên**; hàng 3 và
4 lấp kín bề rộng bằng các phím lệnh rộng (Shift/Backspace 1.35u, Enter 1.91u,
Space 5.40u) chứ không bằng cách nới phím chữ.

Chỗ dễ trượt riêng của bố cục này: **hàng 2 và hàng 3 cùng 9 phím**. Chỉ liệt kê
count thì model thấy hai hàng giống hệt nhau và hay tự "sửa" cho khác đi, nên
ràng buộc nói thẳng vì sao chúng khác: hàng 2 thụt vào và toàn phím 1u, hàng 3
trải kín nhờ hai phím lệnh ở hai đầu.

**Khe giữa các phím phải thấy rõ và liên tục.** Ranh giới ô được xác định bằng
cột "rỗng nhất" trong khe. Phím dính nhau hoặc bóng đổ nối liền hai phím thì
không có cột rỗng nào để cắt.

**Không glow, không phản chiếu, không nền chuyển sắc.** Quầng sáng quanh phím
lọt vào biên dạng và làm hộp phình ra.

---

## Khung chuẩn để vẽ đè (img2img)

Thay vì bắt model dựng lại bố cục từ chữ mỗi lần, đưa sẵn một ảnh khung rồi bảo
nó vẽ chi tiết lên. Nhưng **khung không được để AI vẽ**.

`input/3.png` (bộ phím trắng trơn do AI sinh) trông rất hợp lý mà đo ra thì hỏng:
nền sáng `#AAAAAA` loang, phím chỉ lệch nền **78** — dưới ngưỡng hỏng 90 — nên
chính nó dò ra 61 phím thay vì 53. Ảnh vẽ đè lên khung đó thừa hưởng nguyên
khuyết điểm, vì img2img giữ nguyên hình học và tông nền.

### Khung hiện tại đến từ đâu

```
input/4.jpeg  →  detect-frame.js  →  frame-4-geometry.json  →  make-frame.js  →  frame-4.png
```

`detect-frame.js` dò hình học từ ảnh bàn phím bất kỳ và ghi ra **toạ độ tỉ lệ
0..1**, không phải pixel. Đó là điểm khác quan trọng so với `template-geometry.json`
(pixel, chỉ đúng cho đúng một ảnh 2164×1952): ảnh nguồn của người dùng không
chuẩn về kích thước, `4.jpeg` chỉ 1318×678.

Máy dò này **không có ngưỡng cứng**, vì `4.jpeg` là bàn phím nền tối `#1E1F21`
với phím `#3A3A3A` — lệch chỉ ~52, dưới hẳn ngưỡng 90 mà luồng cũ dùng. Thay
vào đó:

- màu nền = trung vị vành ngoài ảnh (vành ngoài luôn là nền)
- ngưỡng tách = đáy thung lũng giữa mode nền và mode phím trên biểu đồ khoảng
  cách-tới-nền của chính ảnh đó

**Otsu ở đây là sai, và sai im lặng.** Otsu giả định ảnh hai mode; ảnh này có ba
— nền (d≈0), mặt phím (d≈52) và **chữ trắng trên phím** (d≈230). Mode chữ trắng
ở rất xa kéo ngưỡng Otsu lên **165**, cao hơn cả mặt phím, nên mặt nạ chỉ còn
lại chữ: dò ra **2 phím**. Đổi sang tìm đáy thung lũng thì ra đủ **33 phím,
`10-9-9-5`**, mỗi hộp ôm đúng một phím.

Kiểm chuẩn hoá có thật sự chịu được ảnh lệch chuẩn: thu `4.jpeg` xuống 725×373
kèm nén JPEG q45 rồi dò lại → vẫn 33 phím, nhãn khớp 100%, lệch trung bình
**0.10%** cạnh ảnh (lớn nhất 0.97%).

### `make-frame.js` — dựng khung từ hình học chuẩn hoá

```bash
node test_resource/make-frame.js                                 # → frame-4.png, 1600px
node test_resource/make-frame.js --map                           # + frame-4-map.png (đánh nhãn phím)
node test_resource/make-frame.js --width 2164 --color '#E6EEF5'
node test_resource/make-frame.js --bg '#1A1A1A' --color '#3A3A3A'
```

Kích thước ảnh nguồn không còn quan trọng — chỉ chọn bề rộng xuất, chiều cao suy
ra từ `aspect`. Khung vẽ: nền phẳng tuyệt đối, phím bo góc `15.2%` cạnh ngắn
(đo từ ảnh gốc), **không bóng đổ, không chữ, không watermark**.

**Phím khung là phím PHẲNG, cố ý.** `4.jpeg` là bàn phím điện thoại, phím không
có chân vát. Nên mục `SURFACE` của prompt vẽ đè yêu cầu model **giữ phẳng** và
cấm nó tự đắp khối 3D — đắp khối là xê dịch mép phím, mà xê dịch mép phím là mất
sạch lý do dùng khung. Đây là chỗ khác hẳn khung desktop cũ, nơi prompt lại *đòi*
chân vát và mặt lõm.

**Kiểm vòng tròn** (khung dựng ra có tự dò lại đúng không):

| khung | dò lại ra |
|---|---|
| `frame-4.png` nền `#7C7C7C` phím `#F2E9D8` | 33 phím `10-9-9-5` ✅ |
| bản tối nền `#1A1A1A` phím `#3A3A3A` 2164px | 33 phím `10-9-9-5` ✅ |

Bản tối dò được nhưng **biên an toàn hẹp** (lệch nền ~45), nên mặc định vẫn là
nền `#7C7C7C` — xem mục "Đổi màu NỀN" bên dưới.

### Kiểu phím: phẳng hay keycap phím cơ

`--style flat` (mặc định) bám đúng `4.jpeg`. `--style sculpted` dựng sẵn keycap
phím cơ có chân vát và mặt lõm — chỉ dùng khi model tỏ ra không tự dựng khối
được mà vẫn giữ đúng đường bao.

**Khung khoá HÌNH HỌC; bề mặt thì không nhất thiết phải do code dựng.** Hai thứ
đó tách rời được, và tách ra mới đúng — khoá hình học là thứ làm bước split chạy
được, còn khối keycap thì chẳng có lý do gì phải vẽ bằng code. Vẽ bằng code thì
phím nào cũng nổi khối giống hệt phím nào, đúng cái mà việc nhờ model vẽ đang cố
tránh.

> **Đính chính một câu tôi từng viết ở đây:** "img2img sao chép đổ khối của ảnh
> đầu vào nên khung phẳng thì bắt buộc ra phẳng". Đó là **suy luận, không phải số
> đo** — chưa có vòng img2img thật nào được chạy. Nó không đủ để loại bỏ hướng
> để model tự dựng khối, nên hướng đó giờ là **mặc định**.

Vì vậy ô **"Kiểu phím"** trong web có ba phương án, và nó cố ý nằm ngoài dàn trục
gieo ngẫu nhiên 🎲 (gieo trúng phương án không khớp khung đã nạp là prompt đang
mô tả sai ảnh đầu vào):

| phương án | khung nạp vào | khối do ai vẽ |
|---|---|---|
| **model** *(mặc định)* | `make-frame.js` — phẳng | **model** |
| flat | `make-frame.js` — phẳng | không ai, giữ phẳng |
| sculpted | `make-frame.js --style sculpted` | code |

Phương án `model` xoay quanh **một** ràng buộc, và cả mục prompt viết ra là để
giữ nó: **khối phải mọc VÀO TRONG đường bao sẵn có, không được nở ra ngoài**.
Chân vát nở ra ngoài là lấn vào khe giữa hai phím, mà khe là thứ duy nhất tách
được hai phím lúc cắt. Prompt nói thẳng: chân vát *cut INTO the cap, starting at
the existing edge*, và *if you overlay your output on the input, every cap
outline must line up*.

**Chưa kiểm được, và phải nói rõ:** model có thật sự giữ đúng đường bao trong khi
đắp khối hay không thì chỉ một lượt gọi API thật mới trả lời được. Cách kiểm mất
đúng hai bước: sinh một ảnh ở phương án `model`, rồi
`node test_resource/detect-frame.js <ảnh>` — ra `33 phím [10-9-9-5]` là model giữ
được; ra số khác là nó đã nắn hình học, lúc đó mới cần tới phương án `sculpted`.

**Hai cái bẫy đã vấp khi dựng đổ khối bằng code.** Ghi lại vì chúng cũng là hai
thứ cần soi khi chấm ảnh model trả về — model hỏng y hệt kiểu đó:

*Bẫy 1 — chia "chân vát" và "mặt phím" thành hai nhánh `if`.* Chỗ giáp nhau
thành một đường gãy cứng và cả phím trông như cái **khung ảnh**, không ra keycap.
Keycap thật có **vai bo tròn**. Sửa: độ dốc là hàm liên tục `(1-t)^1.6` rồi dựng
pháp tuyến 3D và chiếu với đèn, chứ không phải một cái công tắc.

*Bẫy 2 — để phần tối tràn qua ngưỡng dò rồi nhờ lưới an toàn kéo lại.* Lưới an
toàn kéo theo hướng màu nên nó **đẩy độ bão hoà lên**: phím kem hiện ra một vành
vàng cam ở mép dưới-phải, trông như mạ đồng chứ không như bóng. Sửa: trải dải
sáng-tối tự nhiên vào **đúng dải màu đó còn được phép dùng** ngay từ đầu — hình
dạng đổ khối giữ nguyên, chỉ biên độ bị nén, không pixel nào lệch màu.

**Trần đổ khối là do MÀU quyết, không do tham số.** Dải sáng-tối một màu phím còn
được phép dùng bị chặn dưới bởi ngưỡng lệch nền 120 và chặn trên bởi 255:

| nền | màu phím | dải dùng được | dò lại |
|---|---|---|---|
| `#7C7C7C` | kem `#F2E9D8` | **1.3 : 1** — khối rất nhạt | 33 phím ✅ |
| `#4A4A4A` | kem `#F2E9D8` | **1.7 : 1** — rõ hẳn | 33 phím ✅ |
| `#7C7C7C` | đỏ tươi `#E01B24` | **22.6 : 1** | 33 phím ✅ |

Phím gần trắng **làm tối là đi thẳng vào màu nền** — chỉ tối được 16% là chạm
ngưỡng. Nên muốn khối nổi thì đổi **nền tối đi** hoặc đổi **màu phím sang đậm/bão
hoà**, chỉnh tham số đổ khối không giải quyết được. Bộ dựng in dải này ra mỗi lần
chạy `--style sculpted` để biết trước, thay vì chỉnh rồi đoán.

Cảnh báo cũ vẫn còn hiệu lực: ảnh cuối **thừa hưởng nền của khung**, nên chỉ hạ
nền tối khi bảng màu của theme không có màu tối.

### Có nên bảo model vẽ thêm outline quanh phím để hỗ trợ split?

**Không.** Nghe rất hợp lý — viền làm mép phím rõ hơn — nhưng đo thật thì nó là
đánh đổi tệ. Dựng khung ở hai mức tương phản, thêm nhiễu/nền loang/quầng sáng
đúng kiểu ảnh model trả về, rồi cho **chính máy dò của web** chấm:

| màu phím | không viền | viền đen dày | viền đen mảnh | viền cùng tông, tối 1 bậc |
|---|---|---|---|---|
| tương phản tốt `#F2E9D8` | **33** `9-10-9-5` | **77** `1-21-1-19-…` | 32 | 33 `9-10-9-5` |
| xỉn màu `#6E8B6E` (lệch nền 25) | **4** `2-2` | **36** `10-10-11-5` | 27 | 24 |

Ba điều rút ra:

1. **Viền chỉ cứu được ca mà bản thân màu phím đã hỏng** (4 → 36 phím). Nhưng ca
   đó đã bị chặn từ trước bằng luật màu: cả 87 màu trong web đều lệch nền ≥ 121.
   Tức viền đi vá một lỗ đã được bịt bằng một cái nắp chắc hơn.
2. **Ở ca thường thì viền phá.** Phím tương phản tốt đang 33 phím, thêm viền đen
   dày thành **77** — máy dò đọc vòng viền và lòng phím thành hai vùng riêng.
   Đổi lấy một cái không cần, mất một cái đang chạy.
3. **Viền nhẹ thì vô dụng.** Viền mảnh hoặc viền cùng tông không cứu được ca xỉn
   màu (27 và 24 phím) mà vẫn không giúp gì ca thường.

Nên prompt vẽ đè **cấm thẳng** mọi loại viền/vành quanh mép phím, và nói rõ lý do
ngay tại chỗ để lần sau không ai thêm lại.

Thứ thật sự giải được bài toán split không phải viền, mà là **bỏ hẳn bước dò**:
hình học 33 phím đã nằm sẵn trong `frame-4-geometry.json`, nên ảnh vẽ đè cắt
được bằng toạ độ đã biết (`cut-by-geometry.js`) thay vì dò lại từ pixel. Viền là
cách vá cho một bước mà luồng khung vốn không cần chạy.

## Quy trình khung → skin → phím PNG

Nền xám chỉ là **giàn giáo**: nó tồn tại để tách phím, còn thứ cần cuối cùng là
danh sách PNG từng phím. Quy trình:

```
make-frame.js  →  frame-4.png  →  LLM vẽ đè (skin)  →  tải về
                                                        ↓
                                      tool dò phím  →  33 file PNG
```

Web đã nối sẵn cả bốn bước. Ở mục **"Sinh ảnh bằng AI"** chọn **Cách sinh**:

| chế độ | model làm gì | dùng khi nào |
|---|---|---|
| Sinh ảnh mới từ chữ | tự dựng cả bố cục | không cần khung, nhưng bố cục mỗi lần một khác |
| **Vẽ đè lên khung chuẩn** | chỉ sơn lại mặt phím | bố cục cố định, dò phím ổn định |

Chọn "Vẽ đè" thì hiện thêm ô **Ảnh khung** — nạp `test_resource/template.png`
vào. Ảnh được gửi kèm request dưới dạng `inlineData`, **đặt trước phần chữ**:
phần chữ toàn là chỉ dẫn thao tác *lên* ảnh, để ảnh trước thì model có đối tượng
bám khi đọc chỉ dẫn. Hiện mới nối cho Gemini; OpenAI chưa có phần gửi ảnh.

### Prompt vẽ đè khác prompt sinh mới ở đâu

**Bỏ sạch phần LAYOUT.** Hình học đã nằm trong ảnh khung; nhắc lại
"10-9-9-5, hàng 2 thụt vào nửa phím…" chỉ mời model vẽ lại bàn phím theo cách
hiểu của nó — đúng thứ ta dùng khung để tránh.

**Thêm một khoá cứng mà prompt sinh mới không cần:** cấm động vào hình học. Model
ảnh hay "dọn dẹp" bố cục — căn lại, bo lại góc, xê dịch vài pixel — mà chỉ cần xê
dịch là toạ độ khung mất giá trị, tức mất luôn lý do dùng khung. Prompt nói thẳng:
*"If you overlay your output on the input, every cap edge must line up."*

Phần màu, phổ màu, hoạ tiết, glyph thì giữ nguyên — đó chính là phần ta muốn
model làm.

**Thêm một mục mà bản desktop không có: `SURFACE`.** Khung mobile là phím
phẳng, nên prompt phải cấm model đắp khối 3D — xem "Phím khung là phím PHẲNG"
ở trên. Bản desktop cũ có mục `RELIEF` yêu cầu điều ngược lại (chân vát, mặt
lõm, vệt specular); để nguyên mục đó thì prompt đang mô tả sai ảnh đầu vào.

Bài quét hồi quy: **1 472 prompt** (cả hai chế độ), không prompt nào sót
placeholder, mất mục bắt buộc, hay còn sót dấu vết bố cục desktop.

### Bước cắt: giữ bóng đổ

Phím cắt ra nhìn bẹt hơn ảnh gốc. Đối chiếu ảnh gốc với phím cắt ở cùng tỉ lệ
thì thấy **chân vát vẫn còn nguyên** — thứ mất là **bóng đổ mềm quanh phím**, và
chính nó tạo cảm giác phím nhấc khỏi mặt phẳng.

Bóng bị loại là cố ý: `buildSilhouette()` phân biệt chân vát (Δ ≈ −17…−52) với
bóng đổ (Δ ≈ −2…−11) rồi bỏ bóng, vì bóng lọt vào biên dạng thì hộp phình ra và
bóng của phím này chạm phím kia sẽ gộp hai phím làm một. Đúng cho bước **dò**,
nhưng file PNG cuối thì nên giữ được bóng.

Ô **"Giữ bóng đổ"** trong mục xuất ảnh làm việc đó. Cách lưu mới là chỗ đáng
nói: **không chép nguyên pixel xám của bóng**, mà lưu thành **đen bán trong
suốt**. Bóng thật là một phép nhân tối lên nền — `src = nền × (1 − a)` — nên đảo
lại được `a = 1 − src/nền` và lưu đen với đúng alpha đó. Ghép lên nền sáng hay
tối đều ra bóng đúng; chép nguyên pixel xám thì ghép lên nền tối sẽ thành một
mảng sáng lởm chởm quanh phím.

Hai chi tiết phải xử lý kèm:

- **Lề phải nới rộng.** Bóng nằm ngoài thân phím nên lề 2px không với tới; lề
  mới lấy 12% cạnh ngắn của phím, chặn trong [6, 40] px. Đã đo: lề 2 → 21, bề
  rộng ảnh trung bình 221 → 265 px. `pad` vẫn được ghi vào metadata của ZIP và
  sprite sheet nên phía dùng ảnh không lệch toạ độ.
- **Không được nhầm phím bên cạnh là bóng.** Khe giữa hai phím chỉ 6–13px nên lề
  rộng chắc chắn liếm sang phím kề. Nên chỉ tính là bóng khi pixel *không thuộc
  thân phím nào* — nếu không, phím màu tối bên cạnh sẽ bị cắt kèm thành một mảng
  đen.

Đã kiểm: bật ô này thì pixel ngoài thân phím ra `rgb(0,0,0)` với alpha nhỏ, đúng
dạng bóng nhân tối; tắt thì alpha ở đó bằng 0 như cũ.

---

### `make-template.js` — bộ dựng khung desktop cũ (di sản)

> Mục này nói về khung **desktop 53 phím** đã bị thay. Giữ lại vì `1.png` /
> `2.png` và `template-geometry.json` vẫn còn trong repo, và vì phần lý lẽ về đổ
> khối / dải tông vẫn đúng nếu sau này quay lại kiểu phím có chân vát. Luồng
> đang dùng là `detect-frame.js` + `make-frame.js` ở trên.


```bash
node test_resource/make-template.js                    # → test_resource/template.png
node test_resource/make-template.js --color '#E6EEF5'  # đổi màu phím
node test_resource/make-template.js --scale 0.5        # xuất nhỏ hơn
```

Khung lấy **toạ độ thật của 53 phím trong `1.png`** (đọc từ
`template-geometry.json`, dump bằng chính máy dò), rồi vẽ lại: nền phẳng tuyệt
đối `#7C7C7C` trải kín khung, phím bo góc có chân vát đổ khối, **không bóng đổ,
không chữ, không watermark**. Chỉ dùng `zlib` có sẵn của Node, không cần cài gì.

Kết quả kiểm: `53 phím [9-11-10-9-9-5]`, mỗi hộp ôm đúng một phím.

**Chân vát phải là mặt vát thật, không phải một vòng màu phẳng.** Bản đầu tô
chân vát bằng một màu tối hơn 14% — nhìn cả tấm thì tạm ổn, nhưng **cắt từng
phím ra thì thành miếng bẹt**, mất hẳn dáng phím. Giờ mỗi pixel trong dải vát
được tính pháp tuyến hướng ra ngoài rồi chiếu với hướng đèn trên–trái (đúng
hướng đèn mà prompt yêu cầu, để khung và ảnh model sinh ra khớp nhau): mép quay
về phía đèn sáng lên, mép khuất tối đi, mặt phím hơi vồng.

Kèm một lưới an toàn: sau khi đổ khối, mọi pixel bị **kéo ra xa nền tối thiểu
120** theo đúng hướng màu của nó. Chân vát là chỗ dễ trôi về gần `#7C7C7C` nhất,
mà trôi tới đó là máy dò mất mép phím.

### Đổi màu NỀN mở được dư địa, nhưng chỉ dùng được cho khung

Dải tông của phím phụ thuộc màu nền, nên câu hỏi tự nhiên là đổi nền thay vì đổi
màu phím. Đo trên toàn bộ 87 màu đang có trong web (15 theme × 5 + 12 bảng × 5):

| nền | dải tông của phím kem | màu trong bảng đạt ≥120 | màu yếu nhất |
|---|---|---|---|
| `#1A1A1A` rất tối | **2.5 : 1** | 77/87 | **12** |
| `#3C3C3C` | 1.8 : 1 | 73/87 | 50 |
| `#5A5A5A` | 1.5 : 1 | 71/87 | 86 |
| `#7C7C7C` hiện tại | 1.2 : 1 | **87/87** | **121** |
| `#C0C0C0` | 1.0 : 1 | 72/87 | 57 |
| `#E4E4E4` rất sáng | **1.0 : 1** | 72/87 | 17 |

Hai điều rút ra:

**Nền sáng hơn kem thì TỆ HƠN, không tốt hơn.** Kem vốn đã gần trắng, đẩy nền
lên sáng là kéo nền *về phía* phím — dải rơi xuống 1.0:1, mất sạch dư địa. Chỉ
nền **tối** mới mở được dải.

**`#7C7C7C` là nền duy nhất cả 87 màu đều an toàn.** Đúng như lý lẽ ở phần dưới:
xám trung tính cách xa cả màu sáng lẫn màu tối. Đẩy nền tối đi thì navy
`#171A3C` và charcoal `#14111F` trùng nền, màu yếu nhất chỉ còn 12.

Nhưng **khung chỉ có một màu phím**, nó không cần cả 87 màu. Nên `--bg` là hợp
lệ cho khung:

```bash
node test_resource/make-frame.js --bg '#1A1A1A' --color '#3A3A3A'
```

→ đã kiểm: vẫn `33 phím [10-9-9-5]`. Nhưng cặp màu này chỉ lệch nhau ~45, tức
sát ngưỡng chứ không rộng rãi; muốn nền tối mà vẫn thoải mái thì giữ phím sáng.

**Cảnh báo:** ảnh cuối vẽ đè lên khung sẽ **thừa hưởng nền này**. Chỉ đổi nền
khi bảng màu của theme không có màu tối — nếu không thì đúng những phím màu tối
sẽ biến mất khỏi ảnh kết quả.

### Chất lượng mép: lấy mẫu phụ và pha màu tuyến tính

Hai thứ ảnh hưởng trực tiếp tới phím cắt ra, và cả hai đều an toàn với máy dò:

**Lấy mẫu phụ 4×4 lưới xoay** thay vì 3×3 lưới đều. Mỗi hàng mẫu lệch ngang một
chút, khử răng cưa tốt hơn hẳn ở cạnh gần thẳng đứng/nằm ngang — mà phím thì
toàn cạnh như thế. Mép răng cưa làm biên dạng phím lởm chởm, cắt ra là thấy viền
bậc thang.

**Pha mép với nền trong không gian tuyến tính.** Giá trị trong file PNG đã qua
gamma sRGB; pha thẳng chúng với nhau là pha sai vật lý — mép phím sáng trên nền
xám bị tối đi một dải, thành viền bẩn quanh phím. Đổi sang tuyến tính, pha, rồi
đổi ngược lại.

### Phím kem không bao giờ nổi bằng `3.png`, và đó là ràng buộc chứ không phải lỗi

Chỉnh tham số đổ khối mãi vẫn thấy khung kem bẹt hơn `input/3.png`. Đo ra thì
mới thấy trần nằm ở đâu — **dải sáng-tối mà một màu phím được phép dùng** phụ
thuộc chính màu đó, vì tối quá thì đụng ngưỡng 120, sáng quá thì tràn 255:

| màu phím | lệch nền | tối nhất | sáng nhất | dải dùng được |
|---|---|---|---|---|
| `#F2E9D8` kem nhạt | 185 | ×0.85 | ×1.05 | **1.2 : 1** |
| `#E01B24` đỏ tươi | 165 | ×0.05 | ×1.13 | 20.6 : 1 |
| `#171A3C` navy đậm | 155 | ×0.05 | ×1.59 | **28.9 : 1** |

Phím gần trắng **làm tối là đi thẳng vào `#7C7C7C`** — chỉ tối được 15% là chạm
ngưỡng, nên gần như không có dư địa đổ khối. `3.png` nổi hơn vì nó dùng đúng dải
mà máy dò cấm: phím ở đó chỉ lệch nền **78**.

Nên bộ dựng tự dò dải khả dụng của màu được chọn rồi trải hết ánh sáng vào đó
(`shadeRange`), và in ra mỗi lần chạy:

```
dải sáng-tối dùng được: ×0.85 → ×1.05 = 1.2 : 1  ← hẹp, phím sẽ khó nổi khối
```

Muốn khung nổi khối như `3.png` thì **đổi màu phím sang màu đậm hoặc bão hoà**,
không phải chỉnh tham số. `--color '#171A3C'` cho dải 28.9:1 và vẫn dò đúng
53 phím — so `output/template-keys.png` với `output/_navy-keys.png` là thấy ngay.

**Một cái bẫy đã vấp và đã sửa:** hộp trong `template-geometry.json` là hộp *dò
được*, nó ôm rộng hơn phím thật vì lượt 2 của máy dò cố nuốt trọn chân vát. Vẽ
phím lấp đầy hộp thì khe giữa hai phím chỉ còn 6–13px, mặt nạ lỏng bắc cầu qua
khe — đo thật ra **55 phím, hàng `9-11-10-11-9-5`**, hàng thụt vào mọc thêm hai
phím ma ở phần lề. Nên mỗi phím được co vào `--trim` pixel mỗi bên (mặc định 11)
để khe trở lại đúng độ rộng nhìn thấy trong ảnh mẫu.

### Bước split: cắt bằng HÌNH HỌC, không dò

Đây là chỗ giải được cả hai lỗi hay gặp — "split sai phím" và "lẹm viền" — và
giải bằng cách bỏ hẳn bước dò chứ không bằng cách chỉnh ngưỡng cho khéo hơn.

```bash
node test_resource/cut-by-geometry.js <ảnh model trả về>
```

Toạ độ 33 phím đã nằm sẵn trong `frame-4-geometry.json`, nên **số phím là hằng
số**: không có ngưỡng nào để trượt, không có khe nào để bắc cầu, không thể ra
34 hay 31 phím. Mọi thứ từng làm bước dò hỏng — nền loang, quầng sáng, phím màu
xỉn, hoạ tiết dày — đều không còn đường tác động.

Ba thứ vừa sửa để nó dùng được cho ảnh model trả về:

**1. Hình học tỉ lệ, không đòi trùng khít pixel.** Bản trước thoát ngay nếu ảnh
khác kích thước khung — mà ảnh model trả về không bao giờ đúng kích thước mình
chọn. Giờ đọc `frame-*-geometry.json` (0..1) rồi quy về pixel của chính ảnh
đang cắt. Vẫn đọc được `template-geometry.json` dạng pixel cũ.

**2. Kiểm TỈ LỆ thay vì kiểm kích thước.** Lệch tỉ lệ quá 2% là thoát, vì lệch
tỉ lệ nghĩa là model đã crop/pad — co giãn phi tỉ lệ để ép cho vừa thì mọi phím
lệch một ít và cắt ra hỏng hết, im lặng.

**3. Đọc được JPEG/WebP.** Đường PNG thuần `zlib` giữ nguyên (ảnh PNG không đụng
tới Chrome, không tốn giây khởi động); định dạng khác thì mượn Chrome decode qua
`_decode.js`.

**Phép kiểm tiền đề vẫn là thứ quan trọng nhất.** Cắt theo toạ độ đã biết chỉ
đúng nếu model không xê dịch gì; tin suông thì lặng lẽ cắt lệch cả 33 phím mà
không ai biết — tệ hơn hẳn dò sai, vì dò sai thì nhìn overlay là thấy. Thước đo
là **độ tán** của khoảng lệch mép giữa các phím, không phải trị tuyệt đối. Đo
thật trên ảnh giả lập bị nắn quanh tâm:

| nắn hình học | tán giữa các phím | phán quyết |
|---|---|---|
| 0% | 1px | KHỚP ✅ |
| **0.8%** | 4px | KHÔNG KHỚP — bắt được |
| 2% | 15px | KHÔNG KHỚP |

Không đạt thì **không ghi file nào**, và xoá luôn thư mục phím của lần chạy
trước — bỏ lại kết quả cũ còn nguy hơn không có gì, vì nó vẫn đủ 33 file, vẫn
đúng tên, chỉ sai nội dung.

**`--trim` là chỗ chỉnh lẹm viền**, tính theo TỈ LỆ cạnh ngắn của phím chứ không
theo pixel (ảnh to nhỏ tuỳ lượt, số pixel cố định thì ảnh 1024px co gấp đôi ảnh
2048px). Dương là co khuôn vào trong, âm là nới ra. Quét thật trên ảnh giả lập
2048px:

| `--trim` | lệch mép | phủ nhỏ nhất | |
|---|---|---|---|
| **0** *(mặc định)* | +1px | 100.0% | khuôn nằm trong thân phím, không nuốt nền |
| −0.004 | +1px | 99.6% | |
| −0.008 | 0px | 98.3% | khuôn trùng mép phím |
| −0.012 | −1px | 96.6% | đã nuốt nền, phép kiểm bác |

Mặc định để 0 vì nó không bao giờ kéo nền vào. Thấy lẹm viền thì hạ nhẹ xuống
−0.004; xuống quá −0.008 là bắt đầu ám nền quanh phím.

### Vòng dấu + `split-by-colour.js` — cắt theo KHOÁ MÀU

Bước cắt theo hình học ở trên giả định model không xê dịch gì. Vòng dấu đi xa
hơn một bước: nó cho **đọc lại vị trí phím thật từ chính ảnh model trả về**, nên
không phải giả định nữa.

```bash
node test_resource/make-frame.js --guide '#FF00FF' --out test_resource/frame-4-guide.png
# … sinh ảnh với khung đó + prompt có mục REGISTRATION MARKS …
node test_resource/split-by-colour.js <ảnh model trả về>
```

**Vòng do code vẽ sẵn vào khung, model chỉ phải GIỮ NGUYÊN.** Bảo model tự vẽ 33
vòng đều nhau đúng bề rộng đúng chỗ là việc khó — nó đã không nghe nổi "đừng vẽ
bóng đổ" thì càng không vẽ nổi cái đó. Giữ nguyên một thứ có sẵn dễ hơn hẳn.

**Vòng nằm TRONG KHE, không đè lên phím.** Đè lên phím thì cắt xong phím dính
vành magenta, gỡ ra là lẹm vào thân. Nằm trong khe thì mép trong của vòng chính
là mép phím: lấy lòng vòng là được đúng phím. Và vòng nằm ở nền — phần bị vứt đi
khi cắt — nên nó **không tốn gì cho sản phẩm cuối**, chỉ ảnh nguyên tấm nhìn lạ.

**Magenta chứ không đỏ**: `#E01B24` của theme Christmas là đỏ, khoá màu sẽ bắt
nhầm mặt phím. Không bảng màu nào trong web dùng magenta.

Vì sao bõ công — đo trên cùng một ảnh có bóng đổ mềm chếch dưới-phải:

| cách tách | sai số hộp |
|---|---|
| máy dò theo khoảng cách tới nền | **6.6px, đỉnh 12px** |
| máy dò đó + viền, vẫn chấm theo ngưỡng | 6.6px — **không đổi** |
| khoá màu, vòng trong khe | **0.2px** |

Bóng đổ là xám, không bao giờ magenta, nên không có đường nào lọt vào mặt nạ —
kể cả khi bóng phủ **đè lên** vòng (magenta ở 45% bóng vẫn còn R và B trội hẳn
G). Đó cũng là lý do thêm viền mà vẫn dùng máy dò cũ thì vô ích: máy dò cũ chấm
theo *khoảng cách tới nền*, mà bóng cũng khác nền.

**Ba ca hỏng đã dựng ra để thử, cả ba đều bị chặn đúng:**

| ca | kết quả |
|---|---|
| ảnh 2048px JPEG q82, bóng phủ lên vòng | 33/33, lệch TB 1.0px → **cắt** |
| model vẽ đứt đoạn vòng | 1 vòng HỞ, thiếu 7 phím → **chặn** |
| model dùng magenta cho hoạ tiết | 42 vùng magenta / 33 phím → **chặn** |

Ca thứ ba đáng nói vì nó dễ chẩn nhầm: thiếu phím trông như "model xoá dấu",
nhưng nguyên nhân là **thừa** dấu. Sửa hai chỗ khác nhau trong prompt, nên script
đếm số vùng magenta và nói thẳng phải siết dòng nào.

**Vòng dấu KHÔNG phải thước đo mép phím — nó là CỬA SỔ.** Đây là thứ ảnh model
thật đầu tiên dạy ra, và nó bác thẳng thiết kế ban đầu. Bản đầu coi mép trong
của vòng *là* mép phím. Ảnh thật: model giữ vòng đúng chỗ nhưng **vẽ phím nhỏ
lại**, chừa một dải xám giữa vòng và mép phím — cắt theo lòng vòng thì phím nào
cũng dính một viền xám.

Nên vòng đổi vai: nó chỉ đảm bảo "trong cửa sổ này có đúng một phím". Mép phím
thật thì đo bên trong cửa sổ đó, ngưỡng đặt ở 45% khoảng cách xa nhất — bóng đổ
tuy tối hơn nền nhưng vẫn gần nền hơn hẳn so với mặt phím, nên bị loại. Vòng vẫn
là thứ làm việc này chạy được: dò trên cả ảnh thì bóng phím này chạm phím kia và
hai phím gộp làm một, còn bị nhốt trong cửa sổ thì bóng không đi đâu được.

**Và phán quyết phải theo ĐỘ TÁN, không theo trị tuyệt đối.** Model vẽ phím nhỏ
đều 5px mỗi bên thì mọi phím lệch như nhau — cắt vẫn ra đúng phím, chỉ là phím
thật nhỏ hơn khung; bác ở đây là bác oan và người dùng không nhận được gì. Thứ
tố cáo bố cục bị nắn là các phím lệch KHÁC NHAU. Đo thật:

| ca | khe vòng↔phím | độ tán | phán quyết |
|---|---|---|---|
| phím lấp kín vòng, JPEG q82 2048px | 0px | 2px | KHỚP ✅ |
| **phím nhỏ đều 5px** (ca ảnh thật) | 5px | **1px** | KHỚP ✅ — cắt theo phím thật |
| vòng đứt đoạn | — | 454px | chặn |
| magenta dùng cho hoạ tiết | — | 303px | chặn |

**Ba bẫy đã vấp khi làm bước cắt, cả ba chỉ lộ ra khi nhìn ảnh chứ không khi đọc
log:**

*Lấy màu nền trong cửa sổ.* Tưởng vành trong cửa sổ "chắc chắn là nền" — sai hẳn
khi phím **lấp kín** vòng, vì lúc đó trong cửa sổ không có nền nào và nó lấy
trúng màu phím. Bản đồ khoảng cách đảo ngược, hộp phím co còn một mẩu, script báo
"khe 184px" trên đúng cái ảnh hoàn hảo. Sửa: nền lấy toàn cục từ vành ngoài ảnh.


*Một ngưỡng màu là không đủ.* Giữa vòng magenta và mặt phím luôn có dải pixel
pha (khử răng cưa + nhoè do nén). Dải đó ám tím nhưng chưa đủ tím để qua ngưỡng,
nên bị tính vào lòng phím. Sửa: hai ngưỡng — chặt để TÌM vòng, lỏng (35%) để
định MÉP TRONG.

*Khử ám nền dùng sai màu nền.* Nó giả định pixel bán trong suốt = phím pha với
nền xám, nhưng sát vòng dấu thì phím pha với **magenta** — phép khử sai chỗ đó và
để lại một **vành hồng** quanh mép phím. Hai ngưỡng ở trên làm nó mờ đi chứ không
hết. Sửa: lùi khuôn vào `--inset` (mặc định 2px, tuyệt đối chứ không theo tỉ lệ
— dải pha rộng 1-2px bất kể ảnh to nhỏ). Lúc đó mọi pixel mặt nạ chạm tới đều là
phím thuần, vành hồng biến mất hẳn.

Không đạt thì **không ghi file nào** và xoá thư mục phím lần trước, giống
`cut-by-geometry.js`. `--force` để ghi ra soi.

### Web đã tự xử lý ảnh chroma và ảnh vòng dấu khi nạp

Khoảng trống lớn nhất của hệ trước đây: pipeline khoá màu chỉ có ở CLI, còn web
— nơi thật sự bấm export — vẫn dò kiểu cũ, nên nạp ảnh nền magenta vào web là
viền hồng quay lại. Đã đóng bằng `dechromaSource()`, chạy ngay lúc nạp ảnh:

- **Nền chroma** → khử magenta, ghép lại trên nền xám phẳng `#7C7C7C`. Mọi thứ
  phía sau (dò, mặt nạ, export) chạy nguyên xi trên ảnh nền xám sạch.
- **Ảnh vòng dấu cũ** → trung hoà vòng về màu nền (máy dò cũ gặp vòng là vỡ
  trận: đo ra 43 phím).
- **Ảnh thường** → không đụng một pixel.

Bốn bài học trả giá bằng đo đạc, ghi lại để đừng vấp lại:

1. **Thước "là magenta" phải bất biến với độ tối**: `(min(R,B)−G)/min(R,B)`.
   Bóng đổ làm magenta tối đi nhưng tỉ lệ kênh giữ nguyên. Và kênh mạnh/yếu là
   **cố định R,B/G** — suy từ màu vành ảnh thì với nền xám ba kênh xấp xỉ nhau,
   chọn kênh theo nhiễu và vòng magenta thành vô hình (đã dính).
2. **Không khử nền magenta bằng phép chia cho alpha.** Nền lệch quá xa màu phím
   nên alpha sai vài phần trăm là phép chia thổi thành mảng màu (đo: ám hồng
   p99 từ 10 vọt 87 rồi 72 qua hai lần thử). Thay bằng **kéo màu**: pixel mép
   lấy màu pixel phím đặc gần nhất rồi ghép lên xám theo alpha — không phép
   chia, không đường sinh artifact. Đo sau sửa: đỉnh ám hồng 15 ≈ mức tự nhiên.
3. **Ngưỡng màu đơn thuần không tách nổi "phím ấm màu" khỏi "dải pha".** Đỏ
   `#E01B24` có vn≈0.25, dải pha trải 0→0.77 chồng lên. Tách bằng **không
   gian**: chỉ pixel trong vùng pha (nền nở 6px) bị đụng; lòng phím màu gì cũng
   bất khả xâm phạm.
4. **Phím hồng hợp lệ vs vòng dấu — phân biệt bằng ĐỘ DÀY.** Bảng màu web có
   phím `#FF2E88` thật; sơn xám mọi thứ magenta là xoá phím của người ta. Vòng
   thì mảnh: co mặt nạ ~1% cạnh ngắn là vòng chết còn phím sống; phần sống sót
   còn nhiều → magenta là phím → không đụng. Đã kiểm: khung phím hồng toàn bảng
   vẫn dò đúng 33.

Đo hồi quy cuối trên máy dò web: chroma 33 phím (ám hồng đỉnh 15), chroma + bóng
xám 33 (11), vòng JPEG 33 (31), vòng + phím co 33 (16), phím hồng hợp lệ 33
(90 — màu thật, không bị đụng), khung xám 33 (0), ảnh gốc `4.jpeg` 33 (2).

### Một lệnh cắt cho mọi loại ảnh

`split-by-colour.js` giờ tự nhận: nền magenta ≥15% ảnh → chế độ `bg`; có magenta
ít → chế độ `ring`; không có magenta → chuyển thẳng cho `cut-by-geometry.js`.
Không phải nhớ khung nào đi với script nào — một lệnh:

```bash
node test_resource/split-by-colour.js <ảnh bất kỳ>
```

Kèm ba sửa nhỏ cùng đợt: hình học mép phím (`sdRound`/lấy mẫu phụ/gamma) gộp về
`_geo.js` dùng chung cho hai bộ cắt — hai bản chép tay trôi khỏi nhau thì chất
lượng mép lệch nhau âm thầm; `INSET` chỉ còn áp cho hộp suy từ mặt nạ màu, hộp
đã đo mép thật thì không lùi thêm (lùi là lẹm 2px vô cớ); và chế độ `bg` có
cảnh báo **bóng xám đục** — bóng kiểu nhân màu thành magenta tối nên vô hại,
nhưng bóng xám đục đè lên nền chroma thì bị tính vào phím mà độ tán không tố
cáo được (mọi hộp phình giống nhau), nên script đo vành hộp và báo để soi
overlay; không tự cắt vì màu đơn thuần không phân biệt nổi bóng xám với phím
xám thật.

### Phím xuất từ web: gọt rìa magenta + lề trong suốt đúng 2px

Làm ở `renderKey()` — điểm mọi đường xuất (PNG lẻ, ZIP, sprite, preview) đều đi
qua — chứ không ở từng nút bấm.

**Rìa hồng**: dải pha phím↔magenta đôi khi bị mặt nạ tính là thân phím, nên phím
xuất ra viền hồng và lề trong suốt bị chính cái viền đó ăn mất. Xử lý ở vành sát
mép alpha: độ trội magenta `min(R,B)−G` so với mức p90 của **lõi phím** (hộp 50%
giữa — lấy "phần ngoài vành" làm lõi thì mép nhoè rộng nhiễm vào chính lõi và
ngưỡng tự hỏng, đã đo: đỉnh hồng kẹt ở 72) — vượt xa thì cho trong suốt, vượt
nhẹ thì kẹp về mức lõi.

**Độ sâu vành và ngưỡng phụ thuộc NGUỒN ảnh**, vì hai ràng buộc kéo ngược nhau:
ảnh đã qua xử lý chroma/vòng thì magenta bị prompt cấm tuyệt đối trên phím → được
quét sâu 10px với ngưỡng tuyệt đối; ảnh thường thì phím hồng `#FF2E88` là hợp lệ
→ chỉ quét 3px với ngưỡng tương đối. Không tách thì một trong hai vỡ.

**Lề 2px**: cắt lại canvas theo hộp alpha>0 rồi chừa đúng 2px mỗi phía — đo từ
pixel đục ngoài cùng, không phụ thuộc pad chụp ban đầu. `metadata.json` trong
ZIP thêm `originX/originY` (toạ độ gốc thật trong ảnh nguồn) vì pad giờ không
suy ngược được vị trí.

Kèm nút **👁 xem trước** trên từng dòng phím: hiện đúng file sẽ tải (đi qua chính
`renderKey`, không phải bản vẽ lại gần giống) trên nền caro để thấy vùng trong
suốt, kèm kích thước + lề + nút tải.

Đo chốt trên máy dò web: lề 2px sạch tuyệt đối ở cả 4 loại ảnh; ám hồng đỉnh —
chroma 15, vòng cũ 25, phím hồng hợp lệ 90 (màu thật, không bị đụng), khung xám
0. Ảnh nhoè 8px tổng hợp (tệ hơn ảnh thật) còn 38 — ám ấm nhẹ ở mép, mức không
nhìn thấy trên nền bất kỳ.

### Còn thiếu gì

Chưa chạy một vòng img2img **thật** trên khung mobile — mọi con số ở trên đo trên
khung dựng bằng code và trên ảnh stress tổng hợp, chưa phải ảnh model trả về. Câu
chưa trả lời được: model có giữ đúng mép phím của khung phẳng không, hay nó vẫn
đắp khối 3D dù mục `SURFACE` đã cấm. Đó là rủi ro chính còn lại của hướng này.

Và `cut-by-geometry.js` vẫn chỉ chạy từ dòng lệnh, chưa nối vào web.

---
## Hình học thật của khung (đo bằng chính máy dò)

Đừng đoán. Đây là số đo trên `frame-4-geometry.json`, dò từ `input/4.jpeg`
(1318×678, tỉ lệ 1.944). `1u` = bề rộng một phím chữ hàng 1 = **8.42%** bề rộng
ảnh; mọi số dưới đây quy theo `1u` nên không phụ thuộc kích thước xuất.

| hàng | số phím | x trải (% bề rộng ảnh) | bề rộng phím (u) |
|---|---|---|---|
| 1 | 10 | 1.5 → 98.7 | 1.00 ×10 |
| 2 | 9 | **6.4 → 93.8** | 1.01 ×9 |
| 3 | 9 | 1.5 → 98.7 | **1.35** · 1.01 ×7 · **1.36** |
| 4 | 5 | 1.5 → 98.8 | **1.30** · 1.30 · **5.40** · 1.01 · **1.91** |

- Mọi phím **cao bằng nhau**: 19.9% chiều cao ảnh.
- Khe ngang: trung vị **16.2% của 1u** (nhỏ nhất 15.3%) — rộng gấp đôi khe của
  bố cục desktop cũ, nên khe không phải chỗ dễ hỏng ở khung này.
- Khe dọc giữa các hàng: **4.9%** chiều cao ảnh, đều tăm tắp cả ba khe.
- Bo góc: **15.2%** cạnh ngắn.

Bốn điều rút ra, và chúng khác hẳn bố cục desktop cũ:

**1. Hàng 1 mười phím ĐỀU NHAU.** Bố cục desktop lấp kín bề rộng bằng cách cho
hàng ít phím dùng phím to hơn — hàng 1 ở đó có ba phím trơn rộng 238px cạnh phím
vẽ 194px. Ở đây không có chuyện đó: cả mười phím hàng 1 đều 1.00–1.01u. Nên mọi
phương án của trục `hàng 1` đã bỏ sạch chữ "WIDER"; để sót là mời model bóp méo
hình học.

**2. Chỉ hàng 2 thụt vào**, đúng nửa phím mỗi bên (6.4% và 6.2%), thụt đều hai
bên. Ba hàng còn lại trải đúng cùng một khoảng x. Ở bố cục desktop thì hàng thụt
là hàng 4 — đây là chỗ dễ chép nhầm nhất khi sửa prompt.

**3. Hàng 3 và hàng 4 lấp kín bề rộng bằng phím LỆNH rộng**, không phải bằng
phím chữ rộng ra: Shift/Backspace 1.35u, phím đổi chế độ 1.30u, Enter 1.91u,
Space 5.40u. Space rộng gấp hơn năm lần phím chữ — nó là phím lớn nhất bảng và
là chỗ trục `phím Space` có nhiều đất nhất.

**4. Hàng 2 và hàng 3 cùng có 9 phím** nhưng trông khác hẳn nhau: hàng 2 thụt
vào và toàn phím 1u, hàng 3 trải kín nhờ hai phím lệnh ở hai đầu. Ràng buộc đếm
phím trong prompt nói thẳng điều này, vì "hai hàng cùng 9" là chỗ model hay tự
"sửa" cho khác nhau.

**Không đổ bóng, một chút cũng không.** Bóng nằm *ngoài* thân phím nhưng lại tối
hơn nền, nên máy dò tính nó vào phím: hộp phình ra một dải về phía bóng, mép cắt
ra có viền xám bẩn. Nặng hơn là bóng của phím này chạm phím bên cạnh — khe giữa
hai phím không còn cột nào đúng bằng màu nền, mà ranh giới ô lại chính là cột
"rỗng nhất" trong khe, nên hai phím bị gộp thành một hộp. Bóng đổ xiên hỏng nhất
vì nó lệch hẳn về một bên, làm tâm hộp trượt khỏi tâm phím.

**Và ở khung này, cấm bóng KHÔNG kèm điều kiện gì.** Bản desktop phải rào thêm
"cấm bóng không làm phím bẹt, khối vẫn còn nhờ chân vát" — vì phím ở đó có chân
vát. Phím mobile vốn phẳng, nên không có gì để cứu: phẳng là đúng, xem mục
`SURFACE`.

**Không nghiêng phối cảnh.** Phối cảnh làm các hàng không còn thẳng nên phép
chiếu ngang không tách được hàng.

**Đừng gọi nó là "bàn phím".** Chữ *keyboard* ở câu mở đầu kéo theo một prior
rất mạnh: bàn phím thì phải có **vỏ**. Nói "keycaps only, no case" ngay sau đó
vẫn không cứu được — model vẫn vẽ một tấm bo tròn màu xám đặt dưới phím, mà tấm
đó nằm ngay dưới phím và tối hơn nền → máy dò nuốt luôn cả tấm. Câu mở đầu hiện
tả đúng thứ cần: **một bộ keycap rời chưa lắp**, đặt trên tờ giấy xám trải kín
khung ảnh. Kèm một ràng buộc riêng cấm thẳng "tấm bo tròn nằm dưới phím".

**Cấm chữ phải nói ngay đầu prompt.** Ràng buộc "no letters, no numbers" nằm mãi
gần cuối mục TECHNICAL CONSTRAINTS thì model bỏ qua — có lượt sinh ra nguyên bàn
QWERTY đầy đủ chữ và số. Giờ nó thành một đoạn riêng ngay dưới câu mở đầu, gọi
tên từng ký tự hay bị vẽ (`A, B, C, Q, W, E, 1, 2, 3`), và vẫn giữ bản đầy đủ
dưới phần ràng buộc. Ở bố cục điện thoại chỗ này càng dễ trượt: phím đổi chế độ
trên máy thật in đúng chữ "123", nên prompt gọi nó là *mode-switch cap* và không
bao giờ nhắc con số.

**Xuất PNG nền phẳng, đừng xuất PNG nền trong suốt.** `sample-alpha.png` là PNG
trong suốt, khi ghép nền thì viền alpha mềm thành quầng — dò ra 29 phím thay vì
52.

---

## Đối chiếu với web

15 theme trong bảng trên là đúng danh sách nằm trong `index.html` (biến
`THEMES`), 12 bảng màu là biến `PALETTES`. Chọn **"Tự nhập…"** ở ô Chủ đề thì
prompt bỏ phần motif cố định và bảo model tự chọn cho hợp chủ đề — vẫn giữ
nguyên phần layout và ràng buộc kỹ thuật; màu thì vẫn theo ô **Bảng màu**, chỉ
khi để **"Theo chủ đề"** mới thả cho model tự chọn nốt.

## Sau khi sinh ảnh

1. Bỏ ảnh vào `test_resource/input/`
2. `node test_resource/run-test.js`
3. Xem `test_resource/output/<tên>-overlay.png` — khung có ôm đúng từng phím không
4. Xem `test_resource/output/<tên>-keys.png` — phím cắt ra có đủ chân vát, mép có sạch không

Chữ ký hàng đúng phải là `10-9-9-5` (33 phím). Ra khác nghĩa là ảnh chưa đạt
ràng buộc nào đó ở trên — hoặc điền `10-9-9-5` vào ô **"Số phím mỗi hàng"** để
ép công cụ chỉ nhận tổ hợp tham số nào ra đúng cấu trúc này.

Với ảnh sinh bằng chế độ **vẽ đè lên khung**, còn một đường tắt chắc hơn dò:
hình học đã biết sẵn nên cắt thẳng bằng toạ độ —
`node test_resource/cut-by-geometry.js <ảnh>` — không phụ thuộc ngưỡng nào cả.

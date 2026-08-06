# Prompt sinh ảnh bàn phím theo theme

Dùng để tạo thêm ảnh input cho Keyboard Splitter. Prompt được rút ra từ chính
`input/1.png` (Christmas) và `input/2.png` (Halloween) — hai ảnh mà công cụ dò
đúng 53/53 phím.

> **Đã tích hợp sẵn vào web.** Mở mục **"Sinh ảnh bằng AI"** ở đầu panel bên
> phải: chọn nhà cung cấp, dán API key, chọn chủ đề → bấm **Copy prompt** để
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

Bản prompt đầu tiên khoá cứng chỗ đặt màu (Shift/Backspace luôn màu A, Ctrl/Enter
luôn màu B), chỗ đặt hoạ tiết (luôn ở phím đầu và cuối hàng 2-3-4) và cả glyph —
nên đổi theme chỉ ra đúng một bàn phím được sơn lại. Giờ có **6 trục biến thể**,
gieo ngẫu nhiên bằng nút 🎲 trên web:

| trục | số phương án | ví dụ |
|---|---|---|
| dáng phím | 5 | giống mẫu · lòng lõm · chiclet · men sứ · nhám lì |
| nhấn màu | 6 | giống mẫu · chia trái–phải · bốn phím lệnh · viền ngoài · rải rác · đảo sáng–tối |
| hàng 1 | 5 | giống mẫu · vẽ hết 9 phím · đảo bên · xen kẽ · kẹp giữa |
| trang trí | 6 | giống mẫu · rải rác · sạch trơn · bốn góc · một hàng · dày ở mép |
| phím Space | 5 | panorama · huy hiệu · viền chỉ · chuyển sắc · hoạ tiết lặp |
| glyph phím lệnh | 5 | outline · vật thay glyph · đặc + hoạ tiết · bỏ trống · đục lỗ |

**Sáu trục này chỉ đụng tới thẩm mỹ.** Bộ khung mà máy dò dựa vào — nền xám,
không đế, khe hở, độ tương phản, đúng `9-11-10-9-9-5`, không phối cảnh — nằm
ngoài, không phương án nào chạm tới. Đã quét đủ 812 prompt (15 theme + chủ đề tự
nhập × từng phương án của từng trục, cộng 300 tổ hợp ngẫu nhiên): không prompt
nào rơi mất ràng buộc, không sót placeholder, không tự mâu thuẫn.

Chọn **"Giống ảnh mẫu"** thì mọi trục về phương án 0 — đúng bố cục của `1.png`
và `2.png`, tức phương án đã được kiểm chứng là dò đúng 53/53.

---

## Prompt gốc (thay `{{...}}`)

```
Top-down flat lay of a 53-key compact mechanical keyboard, keycaps only —
no case, no frame, no plate, keycaps floating directly on the background.

THEME: {{THEME_NAME}}
Palette: {{BASE_COLOR}} keycaps, {{ACCENT_A}} for Shift and Backspace,
{{ACCENT_B}} for Ctrl and Enter and the three blank keys of the top row.
Artwork style: {{ART_STYLE}}

LAYOUT — exactly 6 rows. This is a standard ANSI keyboard with the whole
right-hand column removed. Every row spans the SAME total board width: rows 1,
2, 3, 5 and 6 all begin at one common left edge and end at one common right
edge, so a row holding fewer keys simply has wider keycaps. Row 4 is the only
exception — inset by half a keycap on the left and on the right. No row is
left-aligned with a ragged right edge, no row is left half-empty.
  row 1 (9 keys):  6 keycaps, each showing ONE subject from this list and never
                   two on the same cap — {{MOTIF}} — then a visible gap one
                   keycap wide, then 3 completely blank {{ACCENT_B}} keycaps
                   ending flush at the right edge
  row 2 (11 keys): the narrowest keycaps on the board — 11 of them, equal width,
                   spanning the full board, blank, only a small corner ornament
                   on the 1st and last
  row 3 (10 keys): 10 equal 1u keycaps spanning the full board, blank, only a
                   small corner ornament on the 1st and last
  row 4 (9 keys):  9 equal 1u keycaps, inset half a keycap on both sides, blank,
                   only a small corner ornament on the 1st and last
  row 5 (9 keys):  Shift (1.5u, {{ACCENT_A}}, arrow-up glyph), 7 blank 1u
                   keycaps, Backspace (1.5u, {{ACCENT_A}}, backspace glyph)
                   — 10u, spanning the full board
  row 6 (5 keys):  Ctrl (1.5u, {{ACCENT_B}}), Fn (1u, small {{MOTIF}} object),
                   Spacebar (5u, one wide panoramic {{SCENE}} illustration),
                   Fn (1u, small {{MOTIF}} object), Enter (1.5u, {{ACCENT_B}})
                   — 10u, exactly as wide as row 5

RENDER: soft 3D keycaps, gently rounded rectangles with a visible bevelled
skirt, matte finish, even diffuse studio light from the upper left, subtle
contact shadow directly under each cap. Clean product-render look.

TECHNICAL CONSTRAINTS (mandatory):
- Background: flat, perfectly uniform neutral mid-grey #7C7C7C. No gradient,
  no vignette, no texture, no glow, no reflections, no props.
- Nothing behind the keycaps: no case, no plate, no tray, no panel, no shadow
  slab. Between and around every cap there must be nothing but flat background.
- Every keycap clearly separated: an unbroken strip of pure background between
  neighbours, at least 8% of a key's width. Keys must never touch or overlap.
- CONTRAST IS CRITICAL. Both accent colours must be DEEP AND SATURATED, clearly
  darker than the #7C7C7C background — around #6B2737 or #24402C in depth.
  Never muted, sage, slate, dusty, pastel or greyish: those land at the same
  brightness as the background and the key disappears. The light keycap colour
  must likewise be clearly brighter than the background, near #E8DFD2 or lighter.
- The key counts per row are exact: 9, 11, 10, 9, 9, 5 — 53 keycaps in total.
  Count each row before you draw. Rows 2, 3 and 4 must NOT end up with the same
  number of caps as each other; row 2 has the most, row 4 the fewest.
- Straight orthogonal grid. No perspective, no tilt, no rotation, no fisheye.
- No letters, no numbers, no words anywhere on the keycaps.
- No watermark, no logo, no signature, no caption anywhere in the image.
- Margin of clean background around the whole keyboard.
- Square-ish image, at least 2000×1800px.
```

---

## Bộ theme sẵn dùng

| # | `{{THEME_NAME}}` | `{{BASE_COLOR}}` | `{{ACCENT_A}}` | `{{ACCENT_B}}` | `{{MOTIF}}` | `{{SCENE}}` | `{{ART_STYLE}}` |
|---|---|---|---|---|---|---|---|
| 1 | Christmas | warm cream | deep christmas red | dark pine green | gift, wreath, gingerbread man, tree, bauble, holly | Santa's sleigh flying over a snowy village at night | soft claymation, hand-painted |
| 2 | Halloween | bone white | dark blood red | dark moss green | pumpkin, ghost, wreath of twigs, bare tree, bat, spider | moonlit graveyard with crooked headstones | storybook illustration, cobweb line art |
| 3 | Sakura / Hanami | pale ivory | deep plum | deep pine green | cherry blossom, koi, paper lantern, fan, origami crane, torii | river of falling petals under a night torii gate | delicate watercolour, gold linework |
| 4 | Ocean / Tide | sea-foam white | coral orange | deep teal | shell, starfish, coral, jellyfish, anchor, wave | whale breaching through a moonlit ocean | gouache, soft gradients |
| 5 | Autumn / Harvest | oat beige | burnt sienna | deep olive green | maple leaf, acorn, pumpkin, mushroom, chestnut, wheat | misty forest path buried in fallen leaves | textured paper illustration |
| 6 | Space / Cosmos | off-white | magenta nebula | deep indigo | planet, rocket, astronaut, UFO, galaxy, comet | spiral galaxy over a crater-pocked moon | flat vector with soft glow |
| 7 | Cyberpunk Neon | charcoal white | hot pink | electric violet | circuit chip, drone, hologram, katana, capsule, antenna | rainy neon megacity skyline at night | synthwave, chrome edges |
| 8 | Cottagecore | butter cream | terracotta | deep herb green | teapot, jam jar, hen, honeycomb, wildflower, basket | rolling meadow with a thatched cottage | pastel pencil, soft grain |
| 9 | Retro Arcade | bone white | cherry red | cobalt blue | joystick, pixel heart, cartridge, coin, ghost sprite, D-pad | pixel-art landscape with an 8-bit sunset | chunky pixel art with soft 3D shading |
| 10 | Desert / Southwest | sand ivory | rust clay | deep cactus green | cactus, sun, lizard, pottery, feather, agave | canyon at sunset with tall mesas | flat geometric, warm palette |
| 11 | Nordic / Winter | snow white | lingonberry red | deep navy blue | snowflake, reindeer, mitten, pine, sweater knit, cabin | aurora over a frozen fjord | scandinavian folk, geometric |
| 12 | Botanical Lab | paper white | deep rose red | forest green | monstera, fern, cactus, terrarium, watering can, seedling | greenhouse interior full of hanging plants | botanical plate illustration |
| 13 | Sushi / Izakaya | rice white | tuna red | deep matcha green | nigiri, ramen bowl, sake bottle, chopsticks, tamago, lantern | night alley of izakaya lanterns | thick-line cartoon, glossy |
| 14 | Steampunk | aged parchment | oxblood | dark verdigris teal | gear, goggles, airship, pocket watch, valve, key | brass airship over a clockwork city | etched engraving with metallic sheen |
| 15 | Candy / Sweets | milk white | strawberry pink | deep jade green | lollipop, donut, cupcake, gummy bear, macaron, ice cream | candy landscape with chocolate rivers | glossy 3D render, bouncy shapes |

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

**Mọi hàng phải rộng bằng nhau, đừng bảo model "left-aligned".** Đây là lỗi làm
ảnh Sakura của Dreamina ra sai cấu trúc. Prompt cũ ghi `left-aligned as listed`
với các count 9-11-10-9-9-5 — hiểu đúng nghĩa thì mép phải sẽ răng cưa, mà model
ảnh có prior rất mạnh "bàn phím = hình chữ nhật" nên nó tự san đều thành
**9-10-10-10-9-5**. Tổng vẫn 53 nhưng phân bố khác, và `assignNames()` trong
`index.html` đặt tên *theo số phím trong hàng*, nên hàng chữ bị gọi sai hàng loạt
(`a…l` + `semicolon` thay vì `a…l`).

Nhìn lại `1.png` và `2.png` thì hình học thật là: **mọi hàng trải đúng cùng một
chiều rộng, hàng ít phím thì phím to hơn** — hàng 2 mười một phím nên phím hẹp
nhất, hàng 4 chín phím và thụt vào nửa phím mỗi bên. Diễn đạt count thành ràng
buộc *hình học* như vậy thì model làm được, còn bắt nó đếm số trừu tượng thì
không. Con số 11 ở hàng 2 cũng không hề lạ: đó là hàng ANSI `` ` 1 2 … 0 ``, và
`nameNumberRow(11)` gán đúng `grave` + `1`…`0`.

**Khe giữa các phím phải thấy rõ và liên tục.** Ranh giới ô được xác định bằng
cột "rỗng nhất" trong khe. Phím dính nhau hoặc bóng đổ nối liền hai phím thì
không có cột rỗng nào để cắt.

**Không glow, không phản chiếu, không nền chuyển sắc.** Quầng sáng quanh phím
lọt vào biên dạng và làm hộp phình ra.

**Không đổ bóng dài, không nghiêng phối cảnh.** Bóng dài bị tính là một phần
phím; phối cảnh làm các hàng không còn thẳng nên phép chiếu ngang không tách
được hàng.

**Xuất PNG nền phẳng, đừng xuất PNG nền trong suốt.** `sample-alpha.png` là PNG
trong suốt, khi ghép nền thì viền alpha mềm thành quầng — dò ra 29 phím thay vì
52.

---

## Đối chiếu với web

15 theme trong bảng trên là đúng danh sách nằm trong `index.html` (biến
`THEMES`). Chọn **"Tự nhập…"** trên web thì prompt bỏ phần palette/motif cố
định và bảo model tự chọn cho hợp chủ đề — vẫn giữ nguyên phần layout và ràng
buộc kỹ thuật.

## Sau khi sinh ảnh

1. Bỏ ảnh vào `test_resource/input/`
2. `node test_resource/run-test.js`
3. Xem `test_resource/output/<tên>-overlay.png` — khung có ôm đúng từng phím không
4. Xem `test_resource/output/<tên>-keys.png` — phím cắt ra có đủ chân vát, mép có sạch không

Chữ ký hàng đúng phải là `9-11-10-9-9-5`. Ra khác nghĩa là ảnh chưa đạt ràng
buộc nào đó ở trên — hoặc điền `9-11-10-9-9-5` vào ô **"Số phím mỗi hàng"** để
ép công cụ chỉ nhận tổ hợp tham số nào ra đúng cấu trúc này.

---
description: "Hướng dẫn sử dụng CodeGraph — step-by-step từ cơ bản đến nâng cao (Java/Kotlin/Dart)"
---

# 🧭 CodeGraph Training

> **CodeGraph** = knowledge graph parse AST bằng tree-sitter.
> Hiểu cấu trúc code (symbols, call graph, imports) — không chỉ tìm text.

---

## 📋 Mục lục

1. [Khái niệm cốt lõi](#-khái-niệm-cốt-lõi)
2. [Decision Tree — chọn lệnh nào?](#-decision-tree--chọn-lệnh-nào)
3. [Cài đặt](#-step-1-cài-đặt)
4. [Khởi tạo index](#-step-2-khởi-tạo-index)
5. [Kiểm tra trạng thái](#-step-3-codegraph-status)
6. [Xem cấu trúc project](#-step-4-codegraph-files)
7. [Tìm symbol](#-step-5-codegraph-query)
8. [Build context](#-step-6-codegraph-context--lệnh-quan-trọng-nhất)
9. [Sync sau khi sửa code](#-step-7-codegraph-sync)
10. [Lệnh nâng cao](#-lệnh-nâng-cao)
11. [So sánh vs tools khác](#-codegraph-thay-thế-gì)
12. [Config cho Java/Kotlin](#-config-cho-javakotlin)
13. [Workflow thực tế](#-workflow-thực-tế)
14. [Troubleshooting](#-troubleshooting)
15. [Tips](#-tips)

---

## 🧠 Khái niệm cốt lõi

### CodeGraph hoạt động như thế nào?

```
Source Code → [tree-sitter parser] → AST → [CodeGraph] → SQLite DB (nodes + edges)
```

1. **Parse:** Tree-sitter đọc mỗi file, tạo Abstract Syntax Tree (giống IntelliJ PSI tree)
2. **Extract:** Từ AST, trích xuất **nodes** (class, method, function, interface, field, import...) và **edges** (gọi, import, kế thừa...)
3. **Store:** Lưu vào SQLite DB tại `.codegraph/`
4. **Query:** Khi bạn hỏi, nó tìm trong graph — không scan text

### Thuật ngữ

| Thuật ngữ | Nghĩa | Ví dụ Java/Kotlin |
|-----------|--------|-------------------|
| **Node** | 1 symbol trong code | `class UserService`, `fun generateId()` |
| **Edge** | Quan hệ giữa 2 nodes | `UserController` → calls → `UserService.createUser()` |
| **Caller** | Ai gọi symbol này | `register()` là caller của `createUser()` |
| **Callee** | Symbol này gọi ai | `createUser()` gọi `repository.save()` (callee) |
| **Impact** | Nếu đổi X, đâu bị ảnh hưởng | Đổi `UserRepository.save()` → ảnh hưởng `UserService` → `UserController` |

### Tại sao không dùng grep?

```bash
grep -r "createUser" .
# → Match cả: comments, strings, log messages, tên biến khác
# → Bỏ sót: method overload, alias import

codegraph query "createUser"
# → Chỉ trả symbol thật (method/function definition + usages từ AST)
# → Biết chính xác loại (method/class/field), file:line, quan hệ
```

---

## 🗺️ Decision Tree — chọn lệnh nào?

```mermaid
flowchart TD
    A[Bạn muốn gì?] --> B{Tìm symbol theo tên?}
    B -->|Có| C[codegraph query 'tên']
    B -->|Không| D{Hiểu call chain / impact?}
    D -->|Có| E[codegraph context 'mô tả task']
    D -->|Không| F{Tìm literal text?}
    F -->|Có| G[grep -r 'text']
    F -->|Không| H{Xem cấu trúc project?}
    H -->|Có| I[codegraph files]
    H -->|Không| J{Test nào bị ảnh hưởng?}
    J -->|Có| K[codegraph affected file.java]
    J -->|Không| L{Index bị lỗi?}
    L -->|Có| M[codegraph sync . hoặc status]
```

**Quick reference:**

| Tình huống | Lệnh |
|-----------|------|
| "Class X ở đâu?" | `codegraph query "X"` |
| "Ai gọi method Y?" | `codegraph context "callers of Y"` |
| "Đổi Z sẽ hỏng gì?" | `codegraph context "impact of changing Z"` |
| "Tìm annotation @Async" | `grep -r "@Async"` (literal text → grep) |
| "Project có những file gì?" | `codegraph files` |
| "Test nào cần chạy lại?" | `codegraph affected <file>` |

---

## 🔧 Step 1: Cài đặt

```bash
npm install -g @colbymchenry/codegraph
```

**Fix backend chậm (WASM → native):**

```bash
# Corporate proxy chặn SSL? Tạm tắt:
npm config set strict-ssl false
npm install -g better-sqlite3
npm config set strict-ssl true
```

✅ **Thử ngay:** Chạy `codegraph --version` — nếu ra version number là OK.

---

## 🏗️ Step 2: Khởi tạo index

```bash
cd your-project/
codegraph init -i
```

**Cơ chế:**
- Quét tất cả file match patterns trong `config.json`
- Parse mỗi file bằng tree-sitter → tạo AST
- Extract nodes (symbols) + edges (relationships) → ghi vào SQLite
- Tạo thư mục `.codegraph/` chứa DB + config

**Sau khi init, thêm vào `.gitignore`:**

```
.codegraph/
```

> Mỗi developer tự build index local — index phụ thuộc vào absolute path nên không share được.

✅ **Thử ngay:** `cd` vào project của bạn, chạy `codegraph init -i`.

---

## 📊 Step 3: `codegraph status`

**Tác dụng:** Kiểm tra sức khỏe của index — có up-to-date không, dùng backend gì, bao nhiêu symbols đã index.

**Cơ chế:** Đọc metadata trong SQLite DB, so sánh timestamp file vs last-indexed time.

```bash
codegraph status
```

**Output mẫu (Java project):**

```
Index Statistics:
  Files:     42          ← số file đã parse
  Nodes:     156         ← tổng symbols (class + method + field + import...)
  Edges:     289         ← tổng quan hệ (calls + imports + extends...)
  Backend:   native      ← native = nhanh, wasm = chậm 5-10x

Nodes by Kind:
  class          15      ← bao nhiêu class
  method         78      ← bao nhiêu method
  field          32
  import         31

Files by Language:
  java           30
  kotlin         12

[OK] Index is up to date  ← không có file nào thay đổi chưa được index
```

**Đọc kết quả:**
- `Backend: native` → tốt. `wasm` → quay lại Step 1 cài `better-sqlite3`
- `[OK]` → khỏe. `stale` → chạy `codegraph sync .`
- `Files: 0` → config exclude quá nhiều, check `config.json`

✅ **Thử ngay:** Chạy `codegraph status` trong project của bạn.

---

## 🌳 Step 4: `codegraph files`

**Tác dụng:** Hiển thị file tree từ index — tương tự `tree` command nhưng kèm thông tin language + số symbols mỗi file.

**Cơ chế:** Query DB lấy danh sách file nodes, render thành tree format.

**Khác gì `find` / `tree`?**
- `tree` / `find`: liệt kê mọi file kể cả `build/`, `node_modules/`
- `codegraph files`: chỉ file đã index, kèm symbol count → biết file nào phức tạp

```bash
codegraph files
```

✅ **Thử ngay:** `codegraph files` — file nào có nhiều symbols nhất trong project bạn?

---

## 🔍 Step 5: `codegraph query`

**Tác dụng:** Tìm symbol theo tên — trả về vị trí chính xác (file:line), loại (class/method/field), và relevance score.

**Cơ chế:**
1. Nhận keyword từ bạn
2. Fuzzy search trong bảng nodes (SQLite FTS)
3. Rank theo relevance (exact match > partial > substring)
4. Trả về top matches kèm loại + location

```bash
codegraph query "UserService"
```

**⚠️ Không tìm được:**
- Annotations (`@Transactional`) → dùng `grep -r "@Transactional"`
- String literals → dùng `grep`
- Comments/Javadoc → dùng `grep`

✅ **Thử ngay:** Chọn 1 class/method trong project, chạy `codegraph query "<tên>"`.

---

## ⭐ Step 6: `codegraph context` — lệnh quan trọng nhất

**Tác dụng:** Phân tích toàn bộ context xung quanh 1 task — tự động tìm symbols liên quan, trích source code, xây call chain, đánh giá impact. Output là markdown sẵn sàng cho AI đọc.

```bash
codegraph context "<mô tả task bằng tiếng Anh>"
```

**Best practices:**
- ❌ `codegraph query "X"` → `codegraph query "Y"` → đọc file → lặp lại
- ✅ `codegraph context "relationship between X and Y"` — 1 lệnh đủ
- Viết task description bằng English cho parser hiểu tốt hơn
- Càng mô tả cụ thể → kết quả càng focused

✅ **Thử ngay:** Chọn 1 method quan trọng, chạy `codegraph context "what calls <method> and what it depends on"`.

---

## 🔄 Step 7: `codegraph sync`

**Tác dụng:** Cập nhật index cho file đã thay đổi kể từ lần index trước — incremental, nhanh hơn full re-index.

```bash
codegraph sync .
```

**⚠️ Index lag:** Sau khi save file, CodeGraph cần ~2 giây để detect thay đổi. Không query ngay lập tức sau khi edit.

✅ **Thử ngay:** Sửa 1 file, save, chạy `codegraph sync .`, rồi `codegraph status` confirm OK.

---

## 🚀 Lệnh nâng cao

### `codegraph affected` — tìm test bị ảnh hưởng

```bash
codegraph affected src/main/java/com/example/service/UserService.java
```

### `codegraph serve` — MCP server cho AI

**Tác dụng:** Biến CodeGraph thành server mà AI tools (Claude Code, Cursor, Codex) gọi trực tiếp — AI tự tìm context thay vì bạn phải copy-paste.

```bash
codegraph serve
```

### `codegraph install` — cài vào AI tools

```bash
codegraph install    # Interactive: chọn Claude Code, Cursor, Codex...
```

### `codegraph unlock` — gỡ lock file

```bash
codegraph unlock
```

---

## 🔄 CodeGraph thay thế gì?

| Tool truyền thống | CodeGraph thay bằng | Ưu điểm |
|---|---|---|
| `grep -r "ClassName"` | `codegraph query "ClassName"` | Chỉ match symbol thật, bỏ qua comments/strings |
| IntelliJ "Find Usages" | `codegraph context "callers of X"` | CLI, headless, dùng trong CI |
| IntelliJ "Call Hierarchy" | `codegraph context "<task>"` | Full chain 1 lệnh |
| `ctags` / `etags` | `codegraph query` | Auto-sync, không cần regenerate |
| `find . -name "*.java"` | `codegraph files` | Kèm symbol count, language info |
| Gradle `--tests` (guess affected) | `codegraph affected` | Chính xác theo call graph |
| Manual trace | `codegraph context` | 1 lệnh xong |

**Vẫn cần grep/IntelliJ cho:** literal strings, annotations, comments/Javadoc, config files (XML/YAML/properties).

---

## ⚙️ Config mẫu

File `.codegraph/config.json`:

```json
{
  "version": 1,
  "include": ["**/*.java", "**/*.kt", "**/*.kts", "**/*.dart"],
  "exclude": [
    "**/.git/**", "**/build/**", "**/out/**", "**/.gradle/**",
    "**/node_modules/**", "**/generated/**",
    "**/*Test.java", "**/*Spec.kt", "**/*_test.dart"
  ]
}
```

> 💡 Bỏ dòng `*Test.java` / `*Spec.kt` / `*_test.dart` nếu muốn index cả test files (cần cho `affected`).

---

## 🎯 Workflow thực tế

### Refactor 1 method
```bash
codegraph query "processPayment"
codegraph context "refactor processPayment - what calls it and what breaks"
# ...sửa code...
codegraph sync .
codegraph affected src/main/java/com/example/service/PaymentService.java
```

### Onboard project mới
```bash
codegraph init -i
codegraph status
codegraph files
codegraph query "main"
codegraph context "application startup flow and main dependencies"
```

### Review PR — hiểu impact
```bash
codegraph affected src/main/java/com/example/repository/UserRepository.java
codegraph context "what depends on UserRepository.findByEmail"
```

---

## 🔧 Troubleshooting

| Vấn đề | Nguyên nhân | Fix |
|---------|-------------|-----|
| `Backend: wasm` | Thiếu `better-sqlite3` native | `npm install -g better-sqlite3` |
| Index stale | File đã sửa nhưng chưa sync | `codegraph sync .` |
| Lock file blocking | Indexing bị crash giữa chừng | `codegraph unlock` |
| Index corrupted | DB lỗi | Xóa `.codegraph/`, chạy `codegraph init -i` |
| Command not found | Chưa cài CLI | `npm install -g @colbymchenry/codegraph` |
| Không index .kt/.dart files | Config thiếu pattern | Check `config.json` include patterns |
| Quá nhiều nodes | Index cả generated code | Thêm `generated/` vào exclude |
| Query trả kết quả sai | Index cũ | `codegraph sync .` rồi query lại |

---

## 💡 Tips

1. **Dùng `context` là chính** — 90% use case chỉ cần lệnh này
2. **Viết task description bằng English** — parser hiểu context tốt hơn
3. **Sync trước khi query** nếu vừa edit file
4. **Không cần verify bằng grep** — CodeGraph parse AST, chính xác hơn regex
5. **Thêm `.codegraph/` vào `.gitignore`** — index local, mỗi dev tự build
6. **Supported:** Java, Kotlin, TypeScript, JavaScript, Python, Go, Rust, C/C++, C#, PHP, Ruby, Swift, Dart, Scala

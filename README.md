# 4English — Học từ vựng tiếng Anh cho người Việt

Web app học từ vựng bằng flashcard và lặp lại ngắt quãng (SRS), nhiều chế độ luyện tập, trò chơi, lộ trình theo kỳ thi và phần ngữ pháp.

> Trạng thái: giai đoạn 1–5 (đã có tạo/sửa bộ từ, nhập/xuất CSV, Sổ tay) — 137 bộ từ (~2940 từ), 19 lộ trình chia 6 nhóm (Theo trình độ, THPT, IELTS, TOEIC, Người đi làm & Chuyên ngành, THCS & Tiểu học), thư viện, tìm kiếm, phát âm, **SRS**, phiên **Học từ mới**, **Ôn tập**, trang **Luyện tập** với 7 dạng bài. Xem kế hoạch đầy đủ trong [AGENTS.md](AGENTS.md) và các quyết định kỹ thuật trong [docs/DECISIONS.md](docs/DECISIONS.md).

## Công nghệ

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 + shadcn/ui · PostgreSQL (Neon) · Prisma 7 · Auth.js v5 · Zod · Vitest

## Chạy ở máy local

Yêu cầu: Node.js ≥ 20.19 (khuyên dùng 22).

```bash
npm install                 # tự chạy prisma generate
cp .env.example .env        # rồi điền giá trị (xem bên dưới)
npx prisma migrate dev      # tạo bảng
npm run db:seed             # nạp 25 bộ từ + 4 lộ trình mẫu
npm run dev                 # http://localhost:3000
```

### Cơ sở dữ liệu cho local

Chọn một trong các cách:

- **Không cần cài gì:** `npx prisma dev -n wordup -d` chạy Postgres local ở chế độ nền và in ra chuỗi kết nối dạng
  `postgres://postgres:postgres@localhost:51214/template1?sslmode=disable` → dán vào `DATABASE_URL`.
- **Docker:** `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17` → `DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres`.
- **Neon:** tạo một branch riêng cho dev và dùng chuỗi kết nối của nó.

### Biến môi trường

| Biến                                                                   | Bắt buộc | Ghi chú                                                                           |
| ---------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                         | ✅       | Chuỗi kết nối PostgreSQL                                                          |
| `DATABASE_URL_UNPOOLED`                                                |          | Kết nối trực tiếp cho `prisma migrate` (Neon cung cấp)                            |
| `AUTH_SECRET`                                                          | ✅       | Tạo bằng `npx auth secret`                                                        |
| `AUTH_URL`                                                             |          | Chỉ cần ở local, vd. `http://localhost:3000`                                      |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`                                 |          | Có cả hai thì hiện nút "Tiếp tục với Google"                                      |
| `AI_PROVIDER`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `AI_DAILY_LIMIT` |          | Tính năng AI (giai đoạn 9). Không có key thì ẩn                                   |
| `TTS_MODEL`, `TTS_VOICE`                                               |          | Giọng đọc AI tự nhiên (cần `OPENAI_API_KEY`). Mặc định `gpt-4o-mini-tts` / `nova` |

Thiếu biến bắt buộc thì server dừng ngay khi khởi động và in ra danh sách biến cần đặt.

## Các lệnh

| Lệnh                                | Việc                                                              |
| ----------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                       | Chạy dev server                                                   |
| `npm run build` / `npm start`       | Build và chạy bản production                                      |
| `npm run lint`                      | ESLint                                                            |
| `npm run typecheck`                 | Kiểm tra kiểu TypeScript                                          |
| `npm test`                          | Unit test (Vitest)                                                |
| `npm run format`                    | Prettier                                                          |
| `npm run db:migrate`                | Tạo/áp migration khi sửa `prisma/schema.prisma`                   |
| `npm run db:studio`                 | Mở Prisma Studio xem dữ liệu                                      |
| `npm run db:seed`                   | Nạp nội dung trong `content/` vào DB (chạy lại nhiều lần an toàn) |
| `npm run content:check`             | Kiểm tra chất lượng dữ liệu trong `content/`                      |
| `npm run import:deck -- <file.csv>` | Nạp thêm một bộ từ hệ thống từ CSV                                |

## Deploy lên Vercel

1. Đẩy code lên GitHub, rồi vào Vercel → **Add New → Project** → chọn repo.
2. Trong project trên Vercel → tab **Storage** (Marketplace) → cài **Neon** → kết nối với project. Vercel tự thêm `DATABASE_URL` (và `DATABASE_URL_UNPOOLED`).
3. Vào **Settings → Environment Variables**, thêm `AUTH_SECRET` (tạo bằng `npx auth secret`) và các key tuỳ chọn. Không cần đặt `AUTH_URL` trên Vercel.
4. Build command: để mặc định. Vercel sẽ chạy script `vercel-build` trong `package.json`:
   `prisma generate && prisma migrate deploy && next build`.
5. Nếu bật Google OAuth: trong Google Cloud Console thêm redirect URI
   `https://<domain-cua-ban>/api/auth/callback/google`.

**Dữ liệu mẫu được nạp tự động** mỗi lần deploy (bước `prisma db seed` trong `vercel-build`): sửa file trong `content/` rồi push là production cập nhật theo. Seed chỉ ghi phần thay đổi và không đụng tới tiến độ học của người dùng (trừ khi bạn xoá một từ khỏi file — tiến độ của từ đó sẽ mất theo).

## Nội dung học (thư mục `content/`)

```
content/
  decks/<slug>.json    bộ từ hệ thống (mỗi bộ 20 từ)
  paths/<slug>.json    lộ trình: các chặng, mỗi chặng liệt kê slug bộ từ
  grammar/NN-<slug>.md              bài lý thuyết ngữ pháp (front-matter + Markdown)
  grammar/NN-<slug>.exercises.json  bài tập của chủ đề đó (≥ 12 câu)
```

Mỗi từ cần đủ: `term`, `phonetic` (IPA trong `/…/`), `partOfSpeech`, `meaningVi`, `example` (phải chứa đúng từ cần học hoặc dạng thêm s/es/ed/ing), `exampleVi`; tuỳ chọn `meaningEn`, `synonyms`. Chạy `npm run content:check` để kiểm tra trước khi commit — seed và test cũng chặn dữ liệu lỗi.

### Thêm / sửa bài ngữ pháp

Có 38 chủ đề chia 6 level (A1 → C1), gắn nhãn mục tiêu TOEIC / IELTS / Giao tiếp. Front-matter của file `.md`:

```
---
slug: present-perfect
title: Thì hiện tại hoàn thành
titleEn: Present Perfect
level: A2            # A1 | A2 | B1 | B2 | C1
stage: 2             # level lộ trình 1–6
category: Thì
goals: [TOEIC, IELTS, SPEAKING]
order: 10
summary: Một câu tóm tắt.
---
```

Nội dung bắt buộc có các mục `## Cách dùng`, `## Cấu trúc` (dạng bảng), `## Ví dụ`, `## Lỗi thường gặp…`, `## Tóm tắt…`. Câu ví dụ viết `>> English sentence. :: Bản dịch.` (hiện nút 🔊), ghi chú viết `> …`, lỗi sai viết `~~câu sai~~`.

Bài tập (`type`): `MULTIPLE_CHOICE` (`options`, `answer`), `FILL_BLANK` (một chỗ `___`, `answer` là mảng các đáp án chấp nhận), `WORD_ORDER` (`options` là các mảnh theo đúng thứ tự), `ERROR_CORRECTION` (câu có đúng 4 phần `[...]`, `answer: {index, fix[]}`), `TRANSFORM` (`options: {instruction, start}`), `MATCH` (`options: {left[], right[]}` theo đúng cặp). Mỗi câu cần `key` cố định và `explanation` tiếng Việt. Chấm điểm bỏ qua hoa/thường, dấu câu cuối và tự hiểu dạng viết tắt (I've = I have).

### Người dùng tự tạo bộ từ

Trong app: **Bộ từ của tôi → Tạo bộ từ**. Gõ từ tiếng Anh, app tự điền phiên âm và loại từ (từ dictionaryapi.dev); hoặc dán từ Excel/CSV ở tab _Nhập CSV / Excel_. Mỗi bộ có nút **Xuất CSV**.

### Thêm bộ từ hệ thống bằng CSV (dành cho quản trị)

```bash
npm run import:deck -- tu-vung.csv --title "TOEIC: Ngân hàng" --category TOEIC --level "TOEIC 600" --save
```

- Dòng đầu là tiêu đề cột: `term, meaningVi, phonetic, partOfSpeech, example, exampleVi` (thêm `meaningEn`, `synonyms` cách nhau bởi `|` nếu muốn). Dán từ Excel (tab) hoặc CSV phẩy đều được.
- Lỗi được báo theo từng dòng; từ trùng bị bỏ qua.
- `--category`: TOEIC, IELTS_ACADEMIC, IELTS_GENERAL, THPT, COMMON_3000, TOPIC.
- `--save` ghi thêm file JSON vào `content/decks/` để lần deploy sau tự nạp lên production.

## Cấu trúc thư mục

```
app/
  (auth)/         trang đăng nhập, đăng ký
  (app)/          khu vực đã đăng nhập (sidebar + thanh dưới mobile)
  (focus)/        màn học tập trung: /learn, /practice/[deck], /review/play
  api/auth/       route handler của Auth.js
components/
  ui/             component shadcn/ui
  layout/         sidebar, topbar, thanh điều hướng mobile
  auth/           form đăng nhập/đăng ký
lib/
  i18n/vi.ts      toàn bộ chữ trên giao diện
  auth/           session (requireUser), server actions đăng nhập
  content/        schema + kiểm tra + đồng bộ nội dung vào DB
  srs.ts          thuật toán lặp lại ngắt quãng (hàm thuần + test)
  practice/       logic phiên học: chấm đáp án, tạo câu hỏi, StudyEngine
  data/           truy vấn đọc (Server Components)
  actions/        server actions (ghi dữ liệu)
  tts/            phát âm (Web Speech API + dictionaryapi.dev)
  db.ts           Prisma client (singleton)
  env.ts          kiểm tra biến môi trường
content/          bộ từ và lộ trình mẫu (JSON)
prisma/           schema, migrations, seed.ts
scripts/          check-content, import-deck
auth.ts, auth.config.ts, proxy.ts   cấu hình Auth.js và proxy
```

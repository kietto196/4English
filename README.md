# 4English — Học từ vựng tiếng Anh cho người Việt

Web app học từ vựng bằng flashcard và lặp lại ngắt quãng (SRS), nhiều chế độ luyện tập, trò chơi, lộ trình theo kỳ thi và phần ngữ pháp.

> Trạng thái: **Giai đoạn 1 — Khởi tạo** (đăng ký/đăng nhập, layout, schema DB). Xem kế hoạch đầy đủ trong [AGENTS.md](AGENTS.md) và các quyết định kỹ thuật trong [docs/DECISIONS.md](docs/DECISIONS.md).

## Công nghệ

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 + shadcn/ui · PostgreSQL (Neon) · Prisma 7 · Auth.js v5 · Zod · Vitest

## Chạy ở máy local

Yêu cầu: Node.js ≥ 20.19 (khuyên dùng 22).

```bash
npm install                 # tự chạy prisma generate
cp .env.example .env        # rồi điền giá trị (xem bên dưới)
npx prisma migrate dev      # tạo bảng
npm run dev                 # http://localhost:3000
```

### Cơ sở dữ liệu cho local

Chọn một trong các cách:

- **Không cần cài gì:** `npx prisma dev -n wordup -d` chạy Postgres local ở chế độ nền và in ra chuỗi kết nối dạng
  `postgres://postgres:postgres@localhost:51214/template1?sslmode=disable` → dán vào `DATABASE_URL`.
- **Docker:** `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17` → `DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres`.
- **Neon:** tạo một branch riêng cho dev và dùng chuỗi kết nối của nó.

### Biến môi trường

| Biến | Bắt buộc | Ghi chú |
|---|---|---|
| `DATABASE_URL` | ✅ | Chuỗi kết nối PostgreSQL |
| `DATABASE_URL_UNPOOLED` | | Kết nối trực tiếp cho `prisma migrate` (Neon cung cấp) |
| `AUTH_SECRET` | ✅ | Tạo bằng `npx auth secret` |
| `AUTH_URL` | | Chỉ cần ở local, vd. `http://localhost:3000` |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | | Có cả hai thì hiện nút "Tiếp tục với Google" |
| `AI_PROVIDER`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `AI_DAILY_LIMIT` | | Tính năng AI (giai đoạn 9). Không có key thì ẩn |

Thiếu biến bắt buộc thì server dừng ngay khi khởi động và in ra danh sách biến cần đặt.

## Các lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev server |
| `npm run build` / `npm start` | Build và chạy bản production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Unit test (Vitest) |
| `npm run format` | Prettier |
| `npm run db:migrate` | Tạo/áp migration khi sửa `prisma/schema.prisma` |
| `npm run db:studio` | Mở Prisma Studio xem dữ liệu |

## Deploy lên Vercel

1. Đẩy code lên GitHub, rồi vào Vercel → **Add New → Project** → chọn repo.
2. Trong project trên Vercel → tab **Storage** (Marketplace) → cài **Neon** → kết nối với project. Vercel tự thêm `DATABASE_URL` (và `DATABASE_URL_UNPOOLED`).
3. Vào **Settings → Environment Variables**, thêm `AUTH_SECRET` (tạo bằng `npx auth secret`) và các key tuỳ chọn. Không cần đặt `AUTH_URL` trên Vercel.
4. Build command: để mặc định. Vercel sẽ chạy script `vercel-build` trong `package.json`:
   `prisma generate && prisma migrate deploy && next build`.
5. Nếu bật Google OAuth: trong Google Cloud Console thêm redirect URI
   `https://<domain-cua-ban>/api/auth/callback/google`.

Seed dữ liệu (từ giai đoạn 2): chạy `npx prisma db seed` ở máy local với `DATABASE_URL` trỏ tới DB production.

## Cấu trúc thư mục

```
app/
  (auth)/         trang đăng nhập, đăng ký
  (app)/          khu vực đã đăng nhập (sidebar + thanh dưới mobile)
  api/auth/       route handler của Auth.js
components/
  ui/             component shadcn/ui
  layout/         sidebar, topbar, thanh điều hướng mobile
  auth/           form đăng nhập/đăng ký
lib/
  i18n/vi.ts      toàn bộ chữ trên giao diện
  auth/           session (requireUser), server actions đăng nhập
  db.ts           Prisma client (singleton)
  env.ts          kiểm tra biến môi trường
prisma/           schema và migrations
auth.ts, auth.config.ts, proxy.ts   cấu hình Auth.js và proxy
```

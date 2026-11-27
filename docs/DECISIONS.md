# Các quyết định & giả định

Ghi lại những chỗ AGENTS.md chưa nói rõ hoặc phải điều chỉnh theo phiên bản thư viện thực tế.

## Giai đoạn 1 — Khởi tạo

| # | Quyết định | Lý do |
|---|---|---|
| 1 | **Next.js 16.4** (bản ổn định mới nhất lúc khởi tạo), App Router, Turbopack. | Theo mục 2. |
| 2 | **Tắt `cacheComponents`** (create-next-app bật mặc định). | Gần như mọi trang phụ thuộc phiên đăng nhập và tiến độ cá nhân. Render động theo request là đơn giản và đúng nhất; khỏi phải bọc mọi lần đọc session trong `<Suspense>`. Có thể bật lại sau nếu cần tối ưu. |
| 3 | Dùng **`proxy.ts`** (Next 16 đổi tên `middleware` → `proxy`). | Proxy chỉ đọc JWT để chuyển hướng lạc quan; kiểm tra thật nằm ở `requireUser()` trong `lib/auth/session.ts`. |
| 4 | **Prisma 7.10** (bản ổn định; tag `latest` của CLI đang trỏ tới 8.0 RC). Generator `prisma-client`, client sinh ra ở `generated/prisma` (không commit, tạo lại bằng `postinstall`). Kết nối qua driver adapter `@prisma/adapter-pg`. | Prisma 7 bắt buộc driver adapter và `prisma.config.ts`. `adapter-pg` chạy tốt với Neon (chuỗi pooled) và Postgres local. |
| 5 | `prisma.config.ts` dùng `DATABASE_URL_UNPOOLED` nếu có (cho migrate), nếu không thì `DATABASE_URL`. App lúc chạy luôn dùng `DATABASE_URL`. | Thay cho `directUrl` của Prisma 6. |
| 6 | **Auth.js v5 (next-auth 5.0.0-beta.32)**, phiên **JWT** + `PrismaAdapter`. | Provider Credentials bắt buộc dùng JWT. Adapter vẫn cần để tạo User/Account khi đăng nhập Google. |
| 7 | Google OAuth chỉ bật khi có cả `AUTH_GOOGLE_ID` và `AUTH_GOOGLE_SECRET`. Không bật `allowDangerousEmailAccountLinking`. | An toàn mặc định: nếu email đã đăng ký bằng mật khẩu thì báo người dùng đăng nhập bằng mật khẩu. |
| 8 | Mật khẩu: 8–72 ký tự, bcryptjs cost 10. Email được trim + chữ thường. | bcrypt chỉ dùng 72 byte đầu. |
| 9 | Biến môi trường kiểm tra bằng Zod trong `lib/env.ts`, gọi lúc khởi động qua `instrumentation.ts`. | Mục 2: "báo lỗi rõ ràng ngay lúc khởi động". |
| 10 | `callbackUrl` chỉ giữ phần path + query (bỏ host). | Chống open redirect; Auth.js truyền URL tuyệt đối. |
| 11 | Schema bổ sung vài trường so với gợi ý: `User.soundEffects`, `User.emailVerified` (Auth.js cần), `Deck.topic`, `LearningPath.emoji`, `Word @@unique([deckId, term])`, `GrammarExercise.key` (upsert ổn định khi seed), `GrammarProgress.lastScore/passStreak/reviewStage` (cho luật "≥80% hai lần liên tiếp" và bậc ôn 3→7→21→60 ngày). | Giữ đủ ý mục 4 và phục vụ các giai đoạn sau. |
| 12 | Trạng thái thu gọn thanh bên lưu trong cookie `sidebar_collapsed`. | Server render đúng trạng thái, không bị nháy. |
| 13 | Thanh dưới mobile: Trang chủ · Ôn tập · Học (→ Thư viện) · Ngữ pháp · Tôi (mở menu chứa các mục còn lại). | Mục 3. |
| 14 | Màu chủ đạo **xanh lá** (oklch hue ~158), bo góc `0.875rem`, font **Be Vietnam Pro**. | Mục 10. |
| 15 | Các trang chưa làm hiển thị trang "Sắp ra mắt ở giai đoạn N" để điều hướng không bị 404. | Sẽ thay dần ở từng giai đoạn. |
| 16 | Script `vercel-build` chạy `prisma generate && prisma migrate deploy && next build`; `build` chỉ chạy `next build`. | Vercel tự dùng `vercel-build` nếu có; `npm run build` ở local không cần kết nối DB. |
| 17 | Streak trên thanh trên tạm hiển thị 0. | Tính từ `DailyStat` ở giai đoạn 7. |

## Điều chỉnh theo yêu cầu (27/11/2026)

| # | Quyết định | Lý do |
|---|---|---|
| 18 | Đổi tên ứng dụng thành **4English** (logo "4E" nền gradient xanh lá → xanh dương). | Theo yêu cầu người dùng. Tên gói npm vẫn là `wordup` (không ảnh hưởng người dùng). |
| 19 | Trang giới thiệu và trang đăng nhập/đăng ký dùng **theme thiên hà**: tinh vân, 3 lớp sao lấp lánh xoay chậm, sao băng, hệ mặt trời 3D (6 hành tinh quay quanh mặt trời, Trái Đất có mặt trăng, Sao Thổ có vành đai). Các trang này luôn ở chế độ tối. | Theo yêu cầu. Làm hoàn toàn bằng CSS (transform/opacity, không JS, không thư viện) để giữ Lighthouse cao; tắt chuyển động khi người dùng bật `prefers-reduced-motion`. Khu vực học sau đăng nhập giữ giao diện sạch, tập trung. |

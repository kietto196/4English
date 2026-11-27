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

## Giai đoạn 2 — Nội dung & thư viện

| # | Quyết định | Lý do |
|---|---|---|
| 20 | 25 bộ từ (TOEIC 7, IELTS 7, THPT 5, 3000 từ thông dụng 6), mỗi bộ 20 từ, IPA Anh–Anh (RP); 4 lộ trình. Chỉ 3 từ xuất hiện ở 2 bộ khác kỳ thi (applicant, qualification, innovative — TOEIC & THPT), chấp nhận được vì mỗi lộ trình học độc lập. | Mục 11. Nội dung tự soạn, được kiểm tra tự động. |
| 21 | Kiểm tra dữ liệu bằng Zod (`lib/content/schema.ts`): IPA trong `/…/`, loại từ thuộc danh sách cho phép, câu ví dụ phải chứa từ (hoặc biến thể s/es/ed/ing/y→ies…, không tính dạng bất quy tắc), không trùng từ trong bộ. Cùng một hàm `findTerm` sẽ dùng cho chế độ "Điền từ vào câu". | Mục 11 + 6.6. |
| 22 | **Seed tự chạy trong `vercel-build`**, chỉ ghi phần thay đổi. | Người dùng không phải tự chạy seed lên production; nội dung luôn khớp với `content/`. Nội dung lỗi sẽ làm build thất bại thay vì đưa dữ liệu hỏng lên. |
| 23 | Tìm kiếm không dấu: cột `Word.searchText` (term + nghĩa, chữ thường, bỏ dấu, đ→d) tính lúc ghi; truy vấn `contains`. | Đơn giản, chạy được trên mọi Postgres (không cần extension `unaccent`). Đủ nhanh với vài nghìn từ. |
| 24 | Bộ từ người dùng chỉ thấy: bộ hệ thống + bộ của chính mình (bỏ qua `isPublic` cho bộ người khác). | Ngoài phạm vi chia sẻ/cộng đồng. |
| 25 | "Thêm vào bộ của tôi" ở trang tìm kiếm: nếu chưa có bộ tự tạo thì tự tạo bộ **"Từ đã lưu"**; nếu có thì chọn bộ. "Sao chép thành bộ của tôi" tạo bộ CUSTOM riêng tư. | Ít bấm nhất. |
| 26 | Phát âm: Web Speech API theo giọng/tốc độ trong cài đặt; nếu trình duyệt không có giọng tiếng Anh thì lấy audio từ dictionaryapi.dev (chỉ với từ/cụm ngắn). | Mục 2. |
| 27 | Thao tác trên từ (sao, tạm ẩn, đặt lại) tạo `CardProgress` ở trạng thái NEW nếu chưa có. | Không cần bảng riêng. |
| 28 | Các nút Học/Ôn/Luyện tập/Chơi game đã trỏ đúng route; trang đích hiện "Sắp ra mắt" tới giai đoạn 3–4/8. | Mục 3. |
| 29 | Local: `prisma dev` cần `SHADOW_DATABASE_URL` (cổng 51215) cho `migrate dev`. Prisma 7 không tự chạy `generate` sau migrate → chạy `npx prisma generate`. | Ghi chú môi trường dev. |

## Điều chỉnh theo yêu cầu (27/11/2026, lần 2) — làm sớm SRS, phiên học và luyện tập

| # | Quyết định | Lý do |
|---|---|---|
| 30 | Làm luôn phần của giai đoạn 3–4 (SRS, Flashcard, Ôn tập, Học từ mới, 6 chế độ luyện tập + Trộn ngẫu nhiên) theo yêu cầu người dùng. | Người dùng cần chơi được ngay khi bấm "Học từ mới". |
| 31 | Thêm trang **/practice** (Luyện tập): chọn bộ từ, bộ lọc (tất cả / chưa học / đang học / đến hạn / từ khó / gắn sao / đã thuộc), thứ tự, số lượng → lưới thẻ dạng bài có màu. Mục "Luyện tập" trên thanh bên; nút "Học" ở thanh dưới mobile trỏ tới đây. | Theo ảnh tham khảo người dùng gửi (chỉ lấy ý tưởng bố cục). **Không làm "xu"/điểm thưởng** vì nằm ngoài phạm vi (mục 1). |
| 32 | Màn học dùng route group `(focus)`: không thanh bên, chỉ thanh tiến độ + nút thoát. Ôn tập: `/review` (chọn dạng bài) → `/review/play`. | Mục 10. |
| 33 | Phiên **Học từ mới**: làm quen từng từ → 1 lượt nối từ (≥ 4 từ) → mỗi từ phải đúng 2 lần (lần 1 nhận biết EN→VI, lần 2 nhớ lại: gõ / nghe / điền / VI→EN); sai thì về cuối hàng. Mỗi câu gọi `schedule()` nên 2 lần "Nhớ" = tốt nghiệp (ôn lại sau 1 ngày). | Mục 6.4 + 5. |
| 34 | Luyện tập tự do dùng `applyPracticeResult`: thẻ chưa đến hạn trả lời đúng thì giữ nguyên lịch, sai thì tính là quên. Ôn tập và học mới dùng `schedule` đầy đủ. Trò chơi không đụng thẻ NEW. | Tránh "bơm" interval khi luyện ngoài lịch. |
| 35 | Ôn tập/luyện tập: câu sai được gặp lại 1 lần ở cuối phiên. | Giống Anki relearning trong phiên. |
| 36 | Giọng đọc: tự chọn giọng **nữ, en-US, chất lượng cao nhất** có trên thiết bị (Microsoft Aria/Jenny Natural, Google US English, Samantha/Ava…), loại giọng nam/giọng "vui". Nút **🔊 %** cho chọn giọng + tốc độ, lưu trên thiết bị (localStorage). | Người dùng thấy giọng cũ khó nghe. Giọng phụ thuộc trình duyệt/hệ điều hành nên lưu theo thiết bị. |
| 37 | Thêm 40 bộ "Thông dụng" × 25 từ (~1000 từ) → tổng **65 bộ, 1500 từ**. Lộ trình "Từ vựng thông dụng hằng ngày" xếp đầu, 5 chặng A1 → B1. | Người dùng muốn nhiều từ hằng ngày. |
| 38 | Bộ máy phiên học là class thuần `StudyEngine` (lib/practice/session.ts, có test) giữ trong `useState`; không dùng Zustand. | Đơn giản, test được, tuân thủ luật React Compiler. |
| 39 | `npm audit` báo 3 lỗ hổng ở gói `effect` do **Prisma CLI** dùng (chỉ chạy lúc build/migrate, không có trong mã chạy trên web). Bản sửa duy nhất là hạ xuống Prisma 6 → giữ nguyên, theo dõi bản cập nhật Prisma 7. | Đánh giá rủi ro thấp. |

## Điều chỉnh theo yêu cầu (27/11/2026, lần 3) — lộ trình theo nhóm, thêm nội dung, nền tối đen

| # | Quyết định | Lý do |
|---|---|---|
| 40 | **Không lấy API/dữ liệu từ luyentu.com** dù người dùng gợi ý; chỉ làm theo bố cục/ý tưởng trong ảnh chụp, toàn bộ nội dung tự soạn. | Mục "Lưu ý bản quyền" của AGENTS.md cấm sao chép dữ liệu từ vựng/văn bản của luyentu.com. |
| 41 | `LearningPath` thêm `group` (LEVEL / THPT / IELTS / TOEIC / WORK / SCHOOL) và `difficulty` (1–5). Trang /paths: tab theo nhóm, mỗi nhóm một hàng thẻ cuộn ngang có thanh độ khó đổi màu và thanh cuộn. | Theo ảnh tham khảo. |
| 42 | Trang chi tiết lộ trình: thẻ đầu trang (số bộ, số từ, % hoàn thành, độ khó, Ghim, "Học ngắt quãng" → học bộ đầu tiên còn từ mới) + lưới bộ từ đánh số liên tục qua các chặng, nút ▶ học ngay. **Không khoá PRO**. | Mục 6.2 ("Tất cả mở sẵn, không khoá"); không có thanh toán (mục 1). |
| 43 | Thêm 3 loại bộ từ: GENERAL (theo trình độ B2/C1), PROFESSIONAL (chuyên ngành), SCHOOL (THCS & Tiểu học). Thêm 72 bộ × 20 từ, 19 lộ trình. Một bộ có thể nằm trong nhiều lộ trình (vd. bộ thông dụng A1 vừa ở "A1" vừa ở "Từ vựng thông dụng hằng ngày"). | Người dùng muốn nhiều chủ đề, nhiều bộ từ. |
| 44 | Cho phép một số từ trùng giữa các bộ khác loại (vd. bộ Tiểu học trùng từ cơ bản với bộ Thông dụng); không trùng trong cùng một bộ/cùng loại. Tiến độ tính theo từng bộ. | Mỗi lộ trình độc lập, người học trẻ em cần từ cơ bản. |
| 45 | Chế độ tối dùng nền **đen trung tính** (oklch 0.145, không ánh xanh), thẻ xám đậm, màu chủ đạo xanh lá sáng. | Người dùng thấy nền xanh khó chịu. |

## Điều chỉnh theo yêu cầu (27/11/2026, lần 4) — giọng đọc dễ nghe hơn

| # | Quyết định | Lý do |
|---|---|---|
| 46 | Phát âm theo 3 tầng: (1) **bản ghi âm người thật** từ dictionaryapi.dev cho từ/cụm ≤ 3 từ (ưu tiên giọng US, có thì dùng UK); (2) **giọng AI OpenAI** qua `/api/tts` khi có `OPENAI_API_KEY` (mặc định `gpt-4o-mini-tts`, giọng `nova`); (3) giọng máy của trình duyệt. Người dùng có thể chọn "chỉ giọng máy". | Giọng máy phụ thuộc thiết bị và thường nghe như robot. Bản ghi âm miễn phí, phủ khoảng 2/3 từ đơn. |
| 47 | `/api/tts` yêu cầu đăng nhập, giới hạn 300 ký tự, trả `Cache-Control: public, s-maxage=1 năm` để CDN của Vercel cache — mỗi câu chỉ gọi API trả phí một lần cho mọi người dùng. Không có key → route trả 404, tính năng ẩn. | Mục 2: "Không gọi API trả phí nếu không có key". |
| 48 | Phiên học tải trước bản ghi âm của các từ trong phiên; loại các giọng "vui"/hiệu ứng của macOS khỏi danh sách giọng. | Bấm 🔊 phát ngay, danh sách giọng gọn. |

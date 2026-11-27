# CONTEXT: Xây web học tiếng Anh "WordUp" (tên tạm, có thể đổi)

> File này là bản mô tả dự án đầy đủ dành cho AI agent lập trình.
> Đặt file này ở thư mục gốc dự án (có thể đổi tên thành `CLAUDE.md` / `AGENTS.md`) và yêu cầu agent đọc kỹ trước khi code.
> Agent làm theo đúng thứ tự các giai đoạn ở mục 12. Xong giai đoạn nào thì dừng lại cho người dùng kiểm tra.

---

## 1. Mục tiêu

Xây một web app **học tiếng Anh cho người Việt**, lấy cảm hứng từ luyentu.com: học từ vựng bằng flashcard và **lặp lại ngắt quãng (SRS)**, nhiều chế độ luyện tập, trò chơi ôn từ, lộ trình theo kỳ thi (TOEIC, IELTS, THPT…), có thêm **phần học ngữ pháp**. Deploy lên **Vercel**, có **cơ sở dữ liệu** để lưu tài khoản và tiến độ học.

- Giao diện **tiếng Việt**, nội dung học tiếng Anh.
- Chạy tốt trên điện thoại, máy tính bảng và máy tính (mobile-first).
- Ưu tiên: **học hiệu quả, nhanh, ít bấm**. Mọi tính năng phải phục vụ trực tiếp việc học.

### Trong phạm vi (LÀM)
- Học từ vựng: bộ từ, lộ trình, flashcard, SRS, 6 chế độ luyện tập, 6 trò chơi
- Tự tạo bộ từ (nhập tay, nhập CSV, tạo bằng AI nếu có API key)
- Ngữ pháp: bài học theo chủ đề và trình độ, bài tập nhiều dạng, ôn tập lại
- Phát âm (Text-to-Speech), nghe viết
- Thống kê cá nhân, chuỗi ngày học (streak), mục tiêu mỗi ngày
- Tài khoản: đăng ký, đăng nhập, cài đặt, xuất dữ liệu

### Ngoài phạm vi (KHÔNG LÀM)
- Cộng đồng, bình luận, diễn đàn, kết bạn, theo dõi, chat
- Bảng xếp hạng giữa người dùng, xu và đồ trang trí hồ sơ
- Lớp học, giáo viên, giao bài tập
- Thanh toán, gói Pro, quảng cáo
- App mobile native (chỉ làm web responsive; PWA là tuỳ chọn ở giai đoạn cuối)

### Lưu ý bản quyền
Chỉ bắt chước **tính năng và luồng học**. KHÔNG sao chép logo, tên, giao diện y hệt, văn bản hay dữ liệu từ vựng của luyentu.com hay bất kỳ trang nào. Toàn bộ nội dung mẫu (bộ từ, bài ngữ pháp, câu ví dụ) agent **tự soạn**.

---

## 2. Công nghệ

| Hạng mục | Chọn dùng |
|---|---|
| Framework | **Next.js (App Router, bản ổn định mới nhất) + TypeScript (strict)** |
| Giao diện | **Tailwind CSS + shadcn/ui**, icon `lucide-react`, font hỗ trợ tiếng Việt (vd. *Be Vietnam Pro* qua `next/font`) |
| Database | **PostgreSQL trên Neon**, cài qua **Vercel Marketplace** (Vercel tự thêm biến `DATABASE_URL`) |
| ORM | **Prisma** (migrate + seed) |
| Đăng nhập | **Auth.js (NextAuth v5)**: email + mật khẩu (bcrypt) và Google OAuth (tuỳ chọn, bật khi có biến môi trường) |
| Kiểm tra dữ liệu | **Zod** cho mọi input của server action / API |
| Biểu đồ | **Recharts** |
| State phía client | React state + Zustand cho phiên học (không lạm dụng) |
| Phát âm | **Web Speech API** (`speechSynthesis`, giọng en-US / en-GB), dự phòng bằng file audio từ `https://api.dictionaryapi.dev` |
| AI (tuỳ chọn) | Gọi OpenAI hoặc Anthropic qua biến môi trường. **Không có key thì ẩn hẳn tính năng AI**, app vẫn chạy đủ |
| Test | **Vitest** cho logic (SRS, chấm điểm, so khớp đáp án); Playwright cho vài luồng chính (tuỳ chọn) |
| Lint/format | ESLint + Prettier |

Nguyên tắc kỹ thuật:
- Ghi dữ liệu bằng Server Actions; đọc dữ liệu bằng Server Components. Chỉ dùng Route Handler (`/api/...`) khi thật cần (vd. gọi AI theo dạng stream).
- Mọi truy vấn tiến độ đều lọc theo `userId` của phiên đăng nhập; không tin `userId` gửi từ client.
- Dùng Prisma client dạng singleton (tránh tạo nhiều kết nối khi dev).
- Không chạy được mà thiếu biến môi trường bắt buộc thì báo lỗi rõ ràng ngay lúc khởi động.

---

## 3. Sơ đồ trang (routes)

```
/                       Trang giới thiệu (chưa đăng nhập) / chuyển về /dashboard nếu đã đăng nhập
/login  /register       Đăng nhập, đăng ký
/dashboard              Trang chính sau đăng nhập
/review                 Ôn tập các từ đến hạn (SRS) trên tất cả bộ từ
/paths                  Danh sách lộ trình (TOEIC, IELTS, THPT, 3000 từ thông dụng…)
/paths/[slug]           Chi tiết lộ trình: các chặng, mỗi chặng gồm nhiều bộ từ
/decks                  Thư viện bộ từ hệ thống (lọc theo kỳ thi, trình độ, chủ đề; tìm kiếm)
/decks/mine             Bộ từ của tôi
/decks/new              Tạo bộ từ (nhập tay / CSV / AI)
/decks/[id]             Chi tiết bộ từ: danh sách từ, tiến độ, nút học, luyện tập, chơi game
/decks/[id]/edit        Sửa bộ từ của tôi
/learn/[deckId]         Phiên học từ mới
/practice/[deckId]?mode=flashcard|quiz|match|typing|dictation|cloze|sentence
/games                  Danh sách trò chơi
/games/[game]?deck=...  Chơi một trò chơi
/notebook               Sổ tay: từ đã đánh dấu sao + "Từ khó" (tự động)
/grammar                Danh sách chủ đề ngữ pháp theo trình độ A1 → C1
/grammar/[slug]         Bài học lý thuyết + nút làm bài tập
/grammar/[slug]/practice  Làm bài tập ngữ pháp
/grammar/review         Ôn lại các chủ đề ngữ pháp đến hạn / làm sai nhiều
/stats                  Thống kê chi tiết
/settings               Cài đặt
/search?q=              Tìm từ trong toàn bộ thư viện, thêm nhanh vào bộ từ của tôi
```

Bố cục chung: **thanh bên trái** (Dashboard, Ôn tập [badge số từ đến hạn], Lộ trình, Thư viện, Bộ từ của tôi, Ngữ pháp, Trò chơi, Sổ tay, Thống kê, Cài đặt), thu gọn được; trên mobile là **thanh điều hướng dưới đáy** với 5 mục chính (Trang chủ, Ôn tập, Học, Ngữ pháp, Tôi) và các mục còn lại đưa vào menu. Thanh trên có ô tìm kiếm, streak 🔥 và avatar.

---

## 4. Mô hình dữ liệu (Prisma, gợi ý)

Agent được phép điều chỉnh tên trường cho hợp lý nhưng phải giữ đủ ý.

```prisma
model User {
  id             String   @id @default(cuid())
  email          String   @unique
  name           String?
  passwordHash   String?
  image          String?
  // cài đặt học
  dailyNewWords  Int      @default(10)     // số từ mới mỗi ngày
  dailyReviewCap Int      @default(200)    // giới hạn số lượt ôn mỗi ngày
  accent         String   @default("en-US") // en-US | en-GB
  speechRate     Float    @default(1.0)
  autoPlayAudio  Boolean  @default(true)
  theme          String   @default("system")
  timezone       String   @default("Asia/Ho_Chi_Minh")
  createdAt      DateTime @default(now())
  // + các quan hệ, và các bảng Account/Session/VerificationToken của Auth.js
}

model Deck {
  id          String   @id @default(cuid())
  ownerId     String?                       // null = bộ từ hệ thống
  slug        String?  @unique
  title       String
  description String?
  category    String                         // TOEIC | IELTS_ACADEMIC | IELTS_GENERAL | THPT | COMMON_3000 | TOPIC | CUSTOM
  level       String?                        // vd "TOEIC 450-600", "IELTS 5.0-6.0", "A2"
  emoji       String?
  isPublic    Boolean  @default(true)
  words       Word[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Word {
  id           String   @id @default(cuid())
  deckId       String
  term         String                         // "negotiate"
  phonetic     String?                        // "/nɪˈɡəʊʃieɪt/"
  partOfSpeech String?                        // noun | verb | adj | adv | phrase ...
  meaningVi    String                         // "đàm phán, thương lượng"
  meaningEn    String?
  example      String?                        // câu ví dụ tiếng Anh, có chứa term
  exampleVi    String?
  synonyms     String[]
  imageUrl     String?
  audioUrl     String?
  order        Int      @default(0)
  @@index([deckId])
}

model LearningPath { id, slug @unique, title, exam, description, levelFrom, levelTo, order, stages PathStage[] }
model PathStage    { id, pathId, order, title, targetLevel, decks PathStageDeck[] }
model PathStageDeck{ stageId, deckId, order  @@id([stageId, deckId]) }

model UserDeck {                              // bộ từ người dùng đã thêm/ghim
  userId String; deckId String; pinned Boolean @default(false); addedAt DateTime @default(now())
  @@id([userId, deckId])
}

model UserPath { userId, pathId, pinned, startedAt  @@id([userId, pathId]) }

model CardProgress {                          // trạng thái SRS của 1 từ với 1 người
  id             String   @id @default(cuid())
  userId         String
  wordId         String
  state          String   @default("NEW")  // NEW | LEARNING | REVIEW | RELEARNING
  step           Int      @default(0)       // bước hiện tại trong learning steps
  ease           Float    @default(2.5)
  intervalDays   Float    @default(0)
  dueAt          DateTime @default(now())
  reps           Int      @default(0)
  lapses         Int      @default(0)
  lastReviewedAt DateTime?
  starred        Boolean  @default(false)
  suspended      Boolean  @default(false)
  @@unique([userId, wordId])
  @@index([userId, dueAt])
}

model ReviewLog {
  id String @id @default(cuid())
  userId String; wordId String
  mode String                                 // flashcard | quiz | match | typing | dictation | cloze | sentence | game:<name>
  grade Int                                   // 1 Again, 2 Hard, 3 Good, 4 Easy
  correct Boolean
  durationMs Int?
  createdAt DateTime @default(now())
  @@index([userId, createdAt])
}

model DailyStat {
  userId String; date String                  // "YYYY-MM-DD" theo timezone của user
  newLearned Int @default(0); reviewed Int @default(0)
  correct Int @default(0); total Int @default(0)
  grammarDone Int @default(0); secondsStudied Int @default(0)
  @@id([userId, date])
}

model GrammarTopic {
  id String @id @default(cuid())
  slug String @unique
  title String                                // "Thì hiện tại hoàn thành"
  titleEn String?                             // "Present Perfect"
  level String                                // A1 | A2 | B1 | B2 | C1
  category String                             // Tenses | Verbs | Clauses | Nouns & Articles | ...
  order Int
  summary String
  contentMd String                            // nội dung lý thuyết (Markdown)
  exercises GrammarExercise[]
}

model GrammarExercise {
  id String @id @default(cuid())
  topicId String
  type String                                 // MULTIPLE_CHOICE | FILL_BLANK | WORD_ORDER | ERROR_CORRECTION | TRANSFORM | MATCH
  prompt String
  options Json?                               // các lựa chọn / các mảnh câu
  answer Json                                 // đáp án (mảng các đáp án chấp nhận được)
  explanation String                          // giải thích tiếng Việt
  difficulty Int @default(1)
}

model GrammarProgress {
  userId String; topicId String
  status String @default("NOT_STARTED")      // NOT_STARTED | LEARNING | MASTERED
  bestScore Int @default(0)                  // %
  attempts Int @default(0)
  dueAt DateTime?                            // ngày nên ôn lại
  lastStudiedAt DateTime?
  @@id([userId, topicId])
}

model GrammarAttempt { id, userId, exerciseId, correct Boolean, answer Json, createdAt }

model GameScore { id, userId, game String, deckId String?, score Int, durationMs Int, createdAt  @@index([userId, game]) }

model AiUsage { id, userId, kind String, createdAt }   // để giới hạn số lần gọi AI mỗi ngày
```

---

## 5. Thuật toán SRS (lặp lại ngắt quãng)

Dùng biến thể **SM-2 kiểu Anki**, viết trong `lib/srs.ts` dưới dạng **hàm thuần** (không đụng DB) và có unit test đầy đủ.

```
schedule(card, grade, now) -> card mới
grade: 1 = Quên (Again), 2 = Khó (Hard), 3 = Nhớ (Good), 4 = Dễ (Easy)
```

**Learning steps:** `[1 phút, 10 phút]`. **Relearning steps:** `[10 phút]`.

- **NEW / LEARNING**
  - Again → về bước 0, due = now + 1 phút
  - Hard → giữ bước, due = now + (trung bình bước hiện tại và bước kế)
  - Good → sang bước kế; nếu hết bước thì **tốt nghiệp**: state = REVIEW, interval = 1 ngày
  - Easy → tốt nghiệp ngay: interval = 4 ngày, ease += 0.15
- **REVIEW**
  - Again → lapses += 1, ease = max(1.3, ease − 0.2), state = RELEARNING, interval mới = max(1, interval × 0.5)
  - Hard → interval × 1.2, ease −= 0.15
  - Good → interval × ease
  - Easy → interval × ease × 1.3, ease += 0.15
  - Interval mới luôn ≥ interval cũ + 1 (trừ Again); cộng ngẫu nhiên ±5% (fuzz) với interval ≥ 3 ngày; tối đa 365 ngày
- **RELEARNING**: giống LEARNING nhưng dùng relearning steps; Good ở bước cuối → về REVIEW với interval đã tính.

**Quy đổi kết quả các chế độ luyện tập sang grade** (khi không phải flashcard):
- Đúng ngay lần đầu, nhanh → Good (3); đúng và rất nhanh (< 3 giây) ở chế độ gõ/nghe → có thể Easy (4)
- Đúng nhưng đã dùng gợi ý hoặc sai 1 lần rồi sửa → Hard (2)
- Sai → Again (1)

**Mức độ hiển thị cho người dùng** (chấm màu cạnh mỗi từ):
| Mức | Điều kiện | Nhãn |
|---|---|---|
| 0 | NEW | Chưa học |
| 1 | LEARNING / RELEARNING | Đang học |
| 2 | interval < 3 ngày | Mới nhớ |
| 3 | 3–7 ngày | Nhớ tạm |
| 4 | 7–21 ngày | Nhớ khá |
| 5 | ≥ 21 ngày | **Đã thuộc** |

**Hàng đợi ôn tập:** các thẻ có `dueAt <= now`, không bị suspended, sắp theo dueAt; giới hạn `dailyReviewCap`. Số từ mới mỗi ngày theo `dailyNewWords`.
**Từ khó:** lapses ≥ 3 → tự xuất hiện trong mục "Từ khó" ở Sổ tay.
Hiển thị **dự báo**: dưới mỗi nút đánh giá ghi trước khoảng thời gian sẽ ôn lại (vd. "Quên · 1 phút", "Nhớ · 3 ngày").

---

## 6. Tính năng học từ vựng

### 6.1 Dashboard (`/dashboard`)
- Lời chào + **streak** 🔥 (số ngày học liên tiếp) + vòng tròn **mục tiêu hôm nay** (từ mới + số lượt ôn).
- 2 nút lớn: **"Ôn tập ngay (N từ đến hạn)"** và **"Học từ mới"** (tiếp tục bộ từ/lộ trình đang học dở).
- Thẻ số liệu: Tổng từ đã học · Đã thuộc · Cần ôn hôm nay · Độ chính xác 7 ngày.
- Lộ trình đã ghim kèm % tiến độ; bộ từ học gần nhất.
- Gợi ý ngữ pháp: chủ đề tiếp theo nên học / chủ đề đến hạn ôn.
- Biểu đồ nhỏ: số lượt ôn trong 7 ngày gần nhất và dự báo số từ đến hạn 7 ngày tới.

### 6.2 Lộ trình (`/paths`)
Có sẵn các lộ trình (dữ liệu seed):
- **TOEIC**: 450 → 600 → 750 → 900+ (mỗi chặng gồm các bộ từ theo chủ đề: văn phòng, hợp đồng, marketing, tài chính, du lịch, nhân sự…)
- **IELTS Academic** 5.0 → 6.5 → 8.0+ và **IELTS General** (chủ đề: môi trường, giáo dục, công nghệ, sức khoẻ, đô thị…)
- **THPT Quốc gia** (theo các unit / chủ đề thường gặp)
- **3000 từ thông dụng** (chia theo tần suất và chủ đề, mỗi bộ 20–30 từ)

Trang chi tiết hiển thị các chặng dạng timeline, mỗi bộ từ có thanh tiến độ. Tất cả mở sẵn, không khoá. Có nút **Ghim lộ trình**.

### 6.3 Thư viện & chi tiết bộ từ
- Lọc theo kỳ thi, trình độ, chủ đề; ô tìm kiếm; thẻ bộ từ hiện emoji, tên, số từ, % đã thuộc.
- **Chi tiết bộ từ**: danh sách từ (từ, phiên âm IPA, 🔊, loại từ, nghĩa, chấm mức độ, ⭐). Bấm vào từ mở popup: nghĩa, ví dụ kèm bản dịch, từ đồng nghĩa.
- Các nút: **Học từ mới**, **Ôn tập bộ này**, chọn **chế độ luyện tập**, **Chơi game**, **Thêm vào thư viện của tôi**, **Sao chép thành bộ của tôi** để chỉnh sửa.
- Thao tác trên từng từ: đánh dấu sao, tạm ẩn (suspend), đặt lại tiến độ.

### 6.4 Phiên **Học từ mới** (`/learn/[deckId]`)
1. Lấy N từ NEW đầu tiên của bộ (N = `dailyNewWords` còn lại hôm nay, mặc định 10; cho phép học thêm).
2. **Làm quen**: lần lượt từng từ hiện thẻ đầy đủ (từ, IPA, tự đọc phát âm, nghĩa, ví dụ). Nút "Đã biết từ này" → chuyển thẳng sang REVIEW với interval dài (vd. 30 ngày).
3. **Luyện ngay**: trộn các dạng bài (trắc nghiệm EN→VI, VI→EN, nối từ, gõ từ, nghe viết). Từ nào làm sai thì đưa lại cuối hàng đợi. Mỗi từ cần **đúng 2 lần** mới coi là xong phiên.
4. **Tổng kết**: số từ đã học, độ chính xác, từ hay sai, lịch ôn tiếp theo. Nút "Học tiếp 10 từ" / "Về trang chủ".
5. Thanh tiến độ trên cùng; nút thoát hỏi xác nhận; tiến độ được lưu sau **mỗi câu trả lời** (thoát giữa chừng không mất).

### 6.5 Phiên **Ôn tập** (`/review`)
- Lấy hàng đợi đến hạn trên tất cả bộ từ (hoặc lọc theo một bộ).
- Người dùng chọn chế độ: **Flashcard** (mặc định), **Trộn ngẫu nhiên**, hoặc một chế độ cụ thể.
- Mỗi câu trả lời cập nhật SRS ngay. Hết hàng đợi → màn hình chúc mừng + thống kê nhanh.

### 6.6 Bảy chế độ luyện tập (dùng chung cho học, ôn và luyện tự do)
1. **Flashcard**: mặt trước là từ + IPA + 🔊 (tự đọc nếu bật). Lật bằng click / phím Space / chạm. Mặt sau: nghĩa, loại từ, ví dụ, ảnh (nếu có). 4 nút **Quên / Khó / Nhớ / Dễ** (phím 1–4) kèm dự báo thời gian. Trên mobile vuốt trái = Quên, vuốt phải = Nhớ. Có tuỳ chọn đảo mặt (hiện nghĩa trước).
2. **Trắc nghiệm**: 2 chiều EN→VI và VI→EN, 4 đáp án; đáp án nhiễu lấy từ cùng bộ, ưu tiên cùng loại từ. Phím 1–4 để chọn. Đúng/sai có màu và âm báo nhẹ (tắt được), hiện đáp án đúng kèm ví dụ.
3. **Nối từ**: lưới 5–6 cặp (từ ↔ nghĩa), bấm 2 ô để nối, đúng thì mờ đi, sai thì rung; có đồng hồ.
4. **Gõ từ**: hiện nghĩa tiếng Việt (+ loại từ, số chữ cái dạng `_ _ _ _`), người dùng gõ từ tiếng Anh. Không phân biệt hoa/thường, bỏ khoảng trắng thừa. Nút **Gợi ý** mở từng chữ cái (khi chấm sẽ tính Hard). Sai → hiện so sánh từng ký tự (ký tự sai tô đỏ).
5. **Nghe viết**: phát âm thanh (nút tốc độ thường / chậm 0.7×, phát lại không giới hạn), gõ lại từ nghe được. Chấm như chế độ Gõ từ.
6. **Điền từ vào câu**: lấy câu ví dụ, che từ cần học (`The two companies ______ a new contract.`), gõ hoặc chọn đáp án. Chấp nhận các biến thể đơn giản (s/es/ed/ing) nếu câu ví dụ dùng dạng biến thể đó.
7. **Đặt câu với AI** (chỉ hiện khi có API key): người dùng viết 1 câu có dùng từ đang học; AI trả về JSON `{ correct, score 0–10, corrected, explanationVi }`, nhận xét ngữ pháp và cách dùng từ bằng tiếng Việt. Có giới hạn số lần mỗi ngày.

Quy tắc chung cho các chế độ:
- Phím tắt: Enter = kiểm tra / câu tiếp theo, Space = phát âm lại (khi không ở ô nhập).
- Sau mỗi câu luôn có phản hồi đúng/sai rõ ràng và cho xem lại từ.
- Ghi `ReviewLog` và cập nhật `DailyStat` cho mỗi câu trả lời.

### 6.7 Sáu trò chơi (`/games`)
Chọn bộ từ (hoặc "Từ đến hạn ôn" / "Từ khó") trước khi chơi. Chỉ lưu **điểm cao nhất của chính người dùng**, không có bảng xếp hạng.
1. **Lật thẻ ghép đôi (Memory Match)**: lưới thẻ úp, lật 2 thẻ, từ khớp với nghĩa thì giữ lại; tính thời gian và số lần lật.
2. **Xếp chữ (Word Scramble)**: chữ cái bị xáo trộn, bấm hoặc gõ để xếp lại thành từ đúng; hiện nghĩa làm gợi ý.
3. **Thử thách nghe (Listening Challenge)**: nghe một từ, chọn đúng từ trong 4 lựa chọn; tốc độ tăng dần, sai 3 lần là thua.
4. **Tốc độ 60 giây (Speed Quiz)**: trắc nghiệm liên tục trong 60 giây, có combo nhân điểm.
5. **Đoán chữ (Hangman)**: đoán từng chữ cái của từ, có nghĩa làm gợi ý, tối đa 6 lần sai.
6. **Mưa từ (Falling Words)**: nghĩa tiếng Việt rơi xuống, gõ đúng từ tiếng Anh trước khi chạm đáy; level càng cao rơi càng nhanh.

Kết quả trò chơi cũng được ghi nhận nhẹ vào SRS: đúng → Good, sai → Again, nhưng **chỉ với những từ đã học rồi** (không đụng tới thẻ NEW).

### 6.8 Bộ từ của tôi (`/decks/new`, `/decks/[id]/edit`)
- **Nhập tay**: bảng thêm/sửa/xoá dòng nhanh. Gõ từ tiếng Anh xong thì **tự điền phiên âm, loại từ và audio** từ `https://api.dictionaryapi.dev/api/v2/entries/en/<word>` (miễn phí, không cần key). Người dùng chỉ cần nhập nghĩa tiếng Việt.
- **Nhập CSV / dán từ Excel**: các cột `term, meaningVi, phonetic, partOfSpeech, example, exampleVi`; cho xem trước, báo lỗi theo từng dòng, bỏ qua từ trùng.
- **Tạo bằng AI** (khi có key): nhập chủ đề + trình độ + số từ (10–50). AI trả về JSON đúng schema `Word`; người dùng xem trước và sửa trước khi lưu.
- **Xuất CSV** bộ từ.

### 6.9 Sổ tay (`/notebook`)
- Tab **Đã đánh dấu sao** và tab **Từ khó** (lapses ≥ 3 hoặc tỉ lệ sai cao).
- Có thể luyện tập / chơi game trực tiếp với danh sách này.

### 6.10 Tìm kiếm (`/search`)
Tìm trong tất cả từ của thư viện (không phân biệt dấu ở phần nghĩa tiếng Việt). Kết quả hiện nghĩa, IPA, 🔊, bộ từ chứa nó, nút **Thêm vào bộ của tôi**.

---

## 7. Ngữ pháp

### 7.1 Nội dung
Seed tối thiểu **30 chủ đề** từ A1 đến C1, nội dung tiếng Việt **do agent tự soạn**, ví dụ:
- **Thì**: Hiện tại đơn, hiện tại tiếp diễn, hiện tại hoàn thành, hiện tại hoàn thành tiếp diễn, quá khứ đơn, quá khứ tiếp diễn, quá khứ hoàn thành, tương lai đơn, *be going to*, tương lai tiếp diễn, tương lai hoàn thành
- **Động từ**: động từ khuyết thiếu, câu bị động, thể nhờ bảo (*have/get something done*), *used to / be used to*, V-ing hay to-V
- **Câu**: câu điều kiện loại 0/1/2/3 và hỗn hợp, câu ước (*wish*), mệnh đề quan hệ, câu tường thuật, câu hỏi đuôi, đảo ngữ
- **Danh từ, mạo từ**: a/an/the, danh từ đếm được và không đếm được, lượng từ
- **Tính từ, trạng từ**: so sánh hơn và so sánh nhất, trật tự tính từ
- **Giới từ**: chỉ thời gian, chỉ nơi chốn
- **Liên từ** và mệnh đề trạng ngữ

Mỗi bài lý thuyết (Markdown) gồm:
- **Cách dùng**
- **Cấu trúc**, trình bày dạng bảng: khẳng định / phủ định / nghi vấn
- **Dấu hiệu nhận biết**
- **Ví dụ** song ngữ, các ví dụ có nút 🔊
- **Lỗi thường gặp của người Việt**
- **Tóm tắt nhanh** trong 3 dòng

### 7.2 Bài tập
Mỗi chủ đề có **ít nhất 12 câu**, trộn các dạng:
- `MULTIPLE_CHOICE`: chọn đáp án đúng
- `FILL_BLANK`: điền dạng đúng của động từ trong ngoặc; chấp nhận nhiều đáp án, kể cả dạng viết tắt (`I've` / `I have`)
- `WORD_ORDER`: kéo thả hoặc bấm các mảnh để sắp thành câu đúng
- `ERROR_CORRECTION`: câu được chia thành 4 phần gạch chân, chọn phần sai rồi sửa
- `TRANSFORM`: viết lại câu sao cho nghĩa không đổi (vd. chuyển chủ động sang bị động); chấm bằng cách so khớp đã chuẩn hoá với danh sách đáp án
- `MATCH`: nối vế câu

Luồng làm bài:
1. Mỗi lượt làm **10 câu ngẫu nhiên**.
2. Trả lời xong câu nào thì phản hồi ngay câu đó, kèm **giải thích tiếng Việt**.
3. Cuối lượt hiện điểm %, danh sách câu sai và nút **Làm lại các câu sai**.
4. Điểm ≥ 80% hai lần liên tiếp thì chủ đề chuyển sang **MASTERED**. Chủ đề MASTERED được hẹn ôn lại theo SRS đơn giản ở cấp chủ đề: 3 → 7 → 21 → 60 ngày. Ôn lại mà dưới 60% thì quay về **LEARNING**.
5. Nếu có AI: thêm nút **"Giải thích thêm"** cho câu sai, AI giải thích chi tiết hơn bằng tiếng Việt.

### 7.3 Trang danh sách ngữ pháp
- Nhóm theo trình độ (A1 → C1) và theo nhóm chủ đề.
- Mỗi chủ đề hiện trạng thái (chưa học / đang học / đã thuộc), điểm cao nhất, và nhãn "Đến hạn ôn" nếu đã tới ngày ôn.
- Nút **Ôn ngữ pháp** gom câu hỏi từ các chủ đề đến hạn và các câu hay sai.

---

## 8. Thống kê (`/stats`)
- **Bản đồ nhiệt 365 ngày** (giống GitHub): màu đậm nhạt theo số lượt học mỗi ngày.
- **Streak** hiện tại và streak dài nhất. Một ngày được tính là "có học" khi có ít nhất 1 lượt ôn hoặc 1 bài ngữ pháp.
- Biểu đồ cột: số từ theo **mức độ ghi nhớ** (0–5).
- Biểu đồ đường 30 ngày: số lượt ôn, số từ mới, độ chính xác.
- Độ chính xác theo **từng chế độ luyện tập**.
- **Dự báo** số từ đến hạn trong 14 ngày tới.
- Tổng thời gian học; tiến độ từng lộ trình; số chủ đề ngữ pháp đã thuộc.
- Mọi phép tính ngày dùng **timezone của người dùng** (mặc định Asia/Ho_Chi_Minh).

---

## 9. Cài đặt (`/settings`)
- Số từ mới mỗi ngày, giới hạn lượt ôn mỗi ngày
- Giọng đọc US/UK, tốc độ đọc, tự phát âm khi hiện từ, âm báo đúng/sai
- Giao diện sáng / tối / theo hệ thống
- Đổi tên, đổi mật khẩu
- **Xuất toàn bộ dữ liệu** (JSON), **đặt lại tiến độ**, **xoá tài khoản** (đều có hộp xác nhận)

---

## 10. Giao diện & trải nghiệm
- Phong cách sạch, sáng, thân thiện; có **dark mode**. Một màu chủ đạo (vd. xanh lá hoặc xanh dương), góc bo lớn, đổ bóng nhẹ.
- Màn học **tập trung**: ẩn thanh bên, chỉ còn thanh tiến độ, nút thoát và nội dung câu hỏi; chữ to và rõ.
- Hiệu ứng ngắn (lật thẻ, rung khi sai, pháo giấy khi xong phiên); tôn trọng `prefers-reduced-motion`.
- Có thể dùng hoàn toàn bằng bàn phím trong các phiên học; trên mobile, các nút bấm cao tối thiểu 44px.
- Có trạng thái loading (skeleton), trạng thái rỗng có hướng dẫn, và thông báo lỗi bằng tiếng Việt.
- Đạt mức **Lighthouse ≥ 90** cho Performance và Accessibility ở trang dashboard và trang học.
- Toàn bộ chữ trên giao diện để trong một file `lib/i18n/vi.ts`, để sau này đổi câu chữ cho dễ.

---

## 11. Dữ liệu mẫu (seed)
- `prisma/seed.ts` đọc dữ liệu từ thư mục `content/`:
  - `content/decks/*.json`: các bộ từ
  - `content/paths/*.json`: các lộ trình
  - `content/grammar/*.md`: bài lý thuyết, có front-matter
  - `content/grammar/*.exercises.json`: bài tập của từng chủ đề
- Tối thiểu khi bàn giao:
  - **25 bộ từ, mỗi bộ 20 từ**, phân bố cho TOEIC, IELTS, THPT và 3000 từ thông dụng. Mỗi từ có đủ IPA, loại từ, nghĩa, câu ví dụ và bản dịch câu ví dụ.
  - **4 lộ trình**.
  - **30 chủ đề ngữ pháp**, mỗi chủ đề có ít nhất 12 bài tập.
- Script `npm run import:deck -- <file.csv>` để người dùng tự nạp thêm bộ từ hệ thống từ CSV.
- Seed phải **chạy lại được nhiều lần** mà không tạo dữ liệu trùng (dùng upsert theo slug).
- Kiểm tra chất lượng dữ liệu: câu ví dụ phải chứa đúng từ cần học; không có từ trùng trong cùng một bộ.

---

## 12. Thứ tự triển khai (agent làm lần lượt, xong mỗi giai đoạn thì dừng lại báo cáo)

1. **Khởi tạo**: tạo project Next.js + TypeScript + Tailwind + shadcn/ui, cài Prisma, viết schema, kết nối Neon, cài Auth.js (email/mật khẩu), làm layout chung (thanh bên trái + thanh điều hướng dưới trên mobile), trang đăng nhập và đăng ký. Deploy thử lên Vercel ngay từ giai đoạn này.
2. **Nội dung và thư viện**: dữ liệu seed, các trang lộ trình, thư viện bộ từ, chi tiết bộ từ, phát âm (TTS), tìm kiếm.
3. **SRS + Flashcard + Ôn tập**: viết `lib/srs.ts` kèm unit test, làm chế độ flashcard, trang `/review`, dashboard bản đầu tiên.
4. **Phiên Học từ mới** và **6 chế độ luyện tập** còn lại (chế độ AI để sau).
5. **Bộ từ của tôi**: nhập tay (tự điền IPA từ dictionaryapi), nhập và xuất CSV; Sổ tay.
6. **Ngữ pháp**: các trang, bài tập, chấm điểm, ôn tập.
7. **Thống kê**, streak, mục tiêu ngày, trang cài đặt, xuất và xoá dữ liệu.
8. **6 trò chơi**.
9. **AI (tuỳ chọn)**: tạo bộ từ, đặt câu, giải thích ngữ pháp; giới hạn số lần mỗi ngày.
10. **Hoàn thiện**: dark mode, tối ưu hiệu năng, accessibility, PWA (tuỳ chọn), viết README.

---

## 13. Biến môi trường

```
DATABASE_URL=            # Vercel tự thêm khi cài Neon từ Marketplace
DATABASE_URL_UNPOOLED=   # dùng cho prisma migrate (directUrl), nếu Neon cung cấp
AUTH_SECRET=             # tạo bằng: npx auth secret
AUTH_URL=                # chỉ cần khi chạy local, vd http://localhost:3000
AUTH_GOOGLE_ID=          # tuỳ chọn
AUTH_GOOGLE_SECRET=      # tuỳ chọn
AI_PROVIDER=             # tuỳ chọn: openai | anthropic
OPENAI_API_KEY=          # tuỳ chọn
ANTHROPIC_API_KEY=       # tuỳ chọn
AI_DAILY_LIMIT=20        # số lần gọi AI tối đa mỗi người mỗi ngày
```

Tạo sẵn file `.env.example` liệt kê các biến trên. **Không commit file `.env`.**

## 14. Deploy lên Vercel (agent ghi rõ các bước này vào README)
1. Đẩy code lên GitHub, rồi vào Vercel → **Add New → Project** → chọn repo.
2. Trong project trên Vercel → tab **Storage / Marketplace** → cài **Neon** → kết nối với project (Vercel tự thêm `DATABASE_URL`).
3. Thêm `AUTH_SECRET` (và các key tuỳ chọn) trong **Settings → Environment Variables**.
4. Build command: `prisma generate && prisma migrate deploy && next build`. Seed dữ liệu một lần bằng `npx prisma db seed` (chạy ở máy local nhưng trỏ tới DB production, hoặc dùng một script riêng).
5. Nếu bật Google OAuth: thêm redirect URI `https://<domain>/api/auth/callback/google`.

## 15. Tiêu chí hoàn thành
- [ ] Đăng ký, đăng nhập, đăng xuất được; tiến độ được lưu vào DB và đồng bộ giữa các thiết bị.
- [ ] Học 10 từ mới → các từ đó xuất hiện trong hàng ôn đúng lịch SRS. Unit test của `lib/srs.ts` chạy qua.
- [ ] Cả 6 chế độ luyện tập (không tính chế độ AI) và 6 trò chơi chạy tốt trên điện thoại lẫn máy tính.
- [ ] Tạo bộ từ bằng cách nhập tay và bằng CSV được; khi nhập tay, IPA và audio được tự điền.
- [ ] Có 30 chủ đề ngữ pháp, mỗi chủ đề ≥ 12 bài tập, có chấm điểm, giải thích và ôn lại.
- [ ] Trang thống kê hiện đúng streak, bản đồ nhiệt và dự báo.
- [ ] Không có API key AI thì app vẫn chạy đủ, các nút AI bị ẩn.
- [ ] `npm run build` và `npm run lint` không lỗi; deploy Vercel thành công.
- [ ] README tiếng Việt: cách chạy local, cách seed dữ liệu, cách thêm bộ từ, cách deploy.

## 16. Quy tắc làm việc cho agent
- Trước khi làm mỗi giai đoạn, đọc lại file này. Mục nào chưa rõ thì **chọn phương án đơn giản nhất, hợp lý nhất** rồi ghi lại giả định vào `docs/DECISIONS.md`.
- Không thêm tính năng ngoài phạm vi ở mục 1 (cộng đồng, bảng xếp hạng, thanh toán…).
- Commit nhỏ, message rõ ràng; chạy lint, test và build trước khi báo xong một giai đoạn.
- Không hardcode secret. Không gọi API trả phí nếu không có key.
- Viết code có kiểu rõ ràng, chia component nhỏ, đặt logic dùng chung trong `lib/`.

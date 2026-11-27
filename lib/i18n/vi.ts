// Toàn bộ chữ hiển thị trên giao diện. Sửa câu chữ ở đây, không viết cứng trong component.

export const vi = {
  app: {
    name: "4English",
    tagline: "Học từ vựng tiếng Anh thông minh với lặp lại ngắt quãng",
    description:
      "Học từ vựng bằng flashcard và lặp lại ngắt quãng, luyện tập nhiều chế độ, ôn ngữ pháp và theo lộ trình TOEIC, IELTS, THPT.",
  },

  nav: {
    dashboard: "Trang chủ",
    review: "Ôn tập",
    paths: "Lộ trình",
    library: "Thư viện",
    myDecks: "Bộ từ của tôi",
    grammar: "Ngữ pháp",
    games: "Trò chơi",
    notebook: "Sổ tay",
    stats: "Thống kê",
    settings: "Cài đặt",
    learn: "Học",
    me: "Tôi",
    more: "Thêm",
    collapse: "Thu gọn thanh bên",
    expand: "Mở rộng thanh bên",
    mainNav: "Điều hướng chính",
    mobileNav: "Điều hướng",
    menuTitle: "Menu",
  },

  topbar: {
    searchPlaceholder: "Tìm từ vựng…",
    searchLabel: "Tìm từ vựng",
    streak: (n: number) => `Chuỗi ${n} ngày học liên tiếp`,
    account: "Tài khoản",
    signOut: "Đăng xuất",
  },

  landing: {
    heroTitleLead: "Nhớ từ vựng",
    heroTitleAccent: "lâu hơn",
    heroTitleTail: ", mỗi ngày chỉ vài phút",
    heroSubtitle:
      "Flashcard, lặp lại ngắt quãng và nhiều chế độ luyện tập giúp bạn học đúng từ cần ôn, đúng lúc sắp quên.",
    ctaStart: "Bắt đầu miễn phí",
    ctaLogin: "Đăng nhập",
    features: [
      { title: "Lặp lại ngắt quãng", body: "Ôn đúng lúc sắp quên, ghi nhớ lâu với ít thời gian hơn." },
      {
        title: "Lộ trình theo kỳ thi",
        body: "TOEIC, IELTS, THPT và 3000 từ thông dụng, chia chặng rõ ràng.",
      },
      { title: "Luyện tập đa dạng", body: "Trắc nghiệm, gõ từ, nghe viết, điền từ và trò chơi ôn từ." },
      { title: "Ngữ pháp A1 → C1", body: "Bài học ngắn gọn bằng tiếng Việt kèm bài tập có giải thích." },
    ],
  },

  auth: {
    loginTitle: "Đăng nhập",
    loginSubtitle: "Chào mừng bạn quay lại! Tiếp tục hành trình học nhé.",
    registerTitle: "Tạo tài khoản",
    registerSubtitle: "Miễn phí. Tiến độ được lưu và đồng bộ trên mọi thiết bị.",
    name: "Tên hiển thị",
    namePlaceholder: "Ví dụ: Hoàng Kiệt",
    email: "Email",
    emailPlaceholder: "ban@example.com",
    password: "Mật khẩu",
    passwordHint: "Tối thiểu 8 ký tự",
    confirmPassword: "Nhập lại mật khẩu",
    submitLogin: "Đăng nhập",
    submitRegister: "Tạo tài khoản",
    submitting: "Đang xử lý…",
    or: "hoặc",
    google: "Tiếp tục với Google",
    noAccount: "Chưa có tài khoản?",
    hasAccount: "Đã có tài khoản?",
    toRegister: "Đăng ký",
    toLogin: "Đăng nhập",
    showPassword: "Hiện mật khẩu",
    hidePassword: "Ẩn mật khẩu",
    errors: {
      invalidCredentials: "Email hoặc mật khẩu không đúng.",
      emailTaken: "Email này đã được đăng ký. Hãy đăng nhập.",
      generic: "Có lỗi xảy ra. Vui lòng thử lại.",
      nameRequired: "Vui lòng nhập tên.",
      nameTooLong: "Tên tối đa 50 ký tự.",
      emailInvalid: "Email không hợp lệ.",
      passwordTooShort: "Mật khẩu cần ít nhất 8 ký tự.",
      passwordTooLong: "Mật khẩu tối đa 72 ký tự.",
      passwordRequired: "Vui lòng nhập mật khẩu.",
      passwordMismatch: "Mật khẩu nhập lại không khớp.",
      oauthAccountNotLinked: "Email này đã đăng ký bằng mật khẩu. Hãy đăng nhập bằng email và mật khẩu.",
    },
  },

  dashboard: {
    greeting: (name: string) => `Xin chào, ${name}! 👋`,
    greetingFallback: "Xin chào! 👋",
    subtitle: "Hôm nay mình học gì nhỉ?",
    reviewNow: (n: number) => `Ôn tập ngay (${n} từ đến hạn)`,
    learnNew: "Học từ mới",
  },

  comingSoon: {
    title: "Sắp ra mắt",
    body: (stage: number) => `Tính năng này sẽ được hoàn thiện ở giai đoạn ${stage}.`,
    backHome: "Về trang chủ",
  },

  pages: {
    review: "Ôn tập",
    paths: "Lộ trình học",
    library: "Thư viện bộ từ",
    myDecks: "Bộ từ của tôi",
    grammar: "Ngữ pháp",
    games: "Trò chơi",
    notebook: "Sổ tay",
    stats: "Thống kê",
    settings: "Cài đặt",
    search: "Tìm kiếm",
  },

  errors: {
    notFoundTitle: "Không tìm thấy trang",
    notFoundBody: "Trang bạn tìm không tồn tại hoặc đã bị chuyển đi.",
    errorTitle: "Đã có lỗi xảy ra",
    errorBody: "Xin lỗi, có sự cố khi tải trang. Bạn thử lại nhé.",
    retry: "Thử lại",
    backHome: "Về trang chủ",
  },

  theme: {
    toggle: "Đổi giao diện sáng/tối",
  },
} as const;

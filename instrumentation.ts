// Chạy một lần khi server khởi động: kiểm tra biến môi trường để báo lỗi sớm và rõ ràng.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getServerEnv } = await import("./lib/env");
    getServerEnv();
  }
}

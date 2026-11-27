import type { NextConfig } from "next";

// Không bật `cacheComponents`: gần như mọi trang đều phụ thuộc phiên đăng nhập và
// tiến độ cá nhân, nên render động theo request là đơn giản và đúng nhất (xem docs/DECISIONS.md).
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

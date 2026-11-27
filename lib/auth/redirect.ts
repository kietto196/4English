/**
 * Chỉ trả về đường dẫn nội bộ để tránh open redirect.
 * Auth.js truyền callbackUrl dạng URL tuyệt đối, nên ta chỉ giữ phần path + query
 * (host bên ngoài bị bỏ đi, vd. "https://evil.com/x" → "/x").
 */
export function safeCallbackUrl(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || value === "") return fallback;
  if (value.startsWith("/") && (value.startsWith("//") || value.startsWith("/\\"))) return fallback;

  let path: string;
  try {
    const url = new URL(value, "http://internal.invalid");
    path = url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }

  if (!path.startsWith("/") || path.startsWith("//")) return fallback;
  if (path === "/" || path.startsWith("/login") || path.startsWith("/register") || path.startsWith("/api/")) {
    return fallback;
  }
  return path;
}

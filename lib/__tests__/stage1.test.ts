import { describe, expect, it } from "vitest";
import { getServerEnv } from "@/lib/env";
import { safeCallbackUrl } from "@/lib/auth/redirect";
import { loginSchema, registerSchema } from "@/lib/validation/auth";
import { isActive } from "@/lib/nav";

describe("getServerEnv", () => {
  it("báo lỗi rõ ràng khi thiếu biến bắt buộc", () => {
    expect(() => getServerEnv({})).toThrow(/DATABASE_URL[\s\S]*AUTH_SECRET/);
  });

  it("coi chuỗi rỗng là chưa đặt và áp giá trị mặc định", () => {
    const env = getServerEnv({
      DATABASE_URL: "postgres://x",
      AUTH_SECRET: "a".repeat(32),
      AI_PROVIDER: "",
      AI_DAILY_LIMIT: "",
    });
    expect(env.AI_PROVIDER).toBeUndefined();
    expect(env.AI_DAILY_LIMIT).toBe(20);
  });
});

describe("safeCallbackUrl", () => {
  it.each([
    ["/decks/abc", "/decks/abc"],
    ["/search?q=hello", "/search?q=hello"],
    ["http://localhost:3000/stats", "/stats"],
    ["https://evil.com/steal", "/steal"],
    ["https://evil.com", "/dashboard"],
    ["javascript:alert(1)", "/dashboard"],
    ["//evil.com", "/dashboard"],
    ["/\\evil.com", "/dashboard"],
    ["/login", "/dashboard"],
    [undefined, "/dashboard"],
  ])("%s → %s", (input, expected) => {
    expect(safeCallbackUrl(input)).toBe(expected);
  });
});

describe("registerSchema", () => {
  const valid = {
    name: " Lan ",
    email: " Lan@Example.COM ",
    password: "12345678",
    confirmPassword: "12345678",
  };

  it("chuẩn hoá email và tên", () => {
    const r = registerSchema.parse(valid);
    expect(r.email).toBe("lan@example.com");
    expect(r.name).toBe("Lan");
  });

  it("từ chối mật khẩu ngắn và mật khẩu nhập lại không khớp", () => {
    const r = registerSchema.safeParse({ ...valid, password: "123", confirmPassword: "456" });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toContain("password");
  });

  it("báo lỗi ở confirmPassword khi không khớp", () => {
    const r = registerSchema.safeParse({ ...valid, confirmPassword: "87654321" });
    expect(r.success).toBe(false);
    expect(r.error!.issues[0].path).toEqual(["confirmPassword"]);
  });

  it("loginSchema từ chối email sai định dạng", () => {
    expect(loginSchema.safeParse({ email: "abc", password: "x" }).success).toBe(false);
  });
});

describe("isActive", () => {
  it("ưu tiên mục cụ thể hơn", () => {
    expect(isActive("/decks/mine", "/decks/mine")).toBe(true);
    expect(isActive("/decks/mine", "/decks")).toBe(false);
    expect(isActive("/decks/abc123", "/decks")).toBe(true);
    expect(isActive("/dashboard", "/decks")).toBe(false);
  });
});

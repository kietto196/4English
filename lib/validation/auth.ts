import { z } from "zod";
import { vi } from "@/lib/i18n/vi";

const e = vi.auth.errors;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: e.emailInvalid }));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, e.passwordRequired).max(72, e.passwordTooLong),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, e.nameRequired).max(50, e.nameTooLong),
    email,
    // bcrypt chỉ dùng 72 byte đầu nên giới hạn để tránh hiểu nhầm
    password: z.string().min(8, e.passwordTooShort).max(72, e.passwordTooLong),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    error: e.passwordMismatch,
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

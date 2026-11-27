import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterForm } from "@/components/auth/register-form";
import { GoogleButton } from "@/components/auth/google-button";
import { isGoogleAuthEnabled } from "@/lib/env";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.auth.registerTitle };
// Đọc biến môi trường lúc chạy (bật/tắt nút Google) nên không prerender tĩnh.
export const dynamic = "force-dynamic";

export default function RegisterPage() {
  return (
    <Card className="galaxy-glass rounded-2xl shadow-[0_0_40px_rgba(56,189,248,0.12)]">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">{vi.auth.registerTitle}</CardTitle>
        <CardDescription>{vi.auth.registerSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <RegisterForm />
        {isGoogleAuthEnabled() && <GoogleButton />}
        <p className="text-muted-foreground mt-6 text-center text-sm">
          {vi.auth.hasAccount}{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">
            {vi.auth.toLogin}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

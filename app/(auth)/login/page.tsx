import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";
import { GoogleButton } from "@/components/auth/google-button";
import { isGoogleAuthEnabled } from "@/lib/env";
import { safeCallbackUrl } from "@/lib/auth/redirect";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.auth.loginTitle };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const callbackUrl = safeCallbackUrl(sp.callbackUrl);
  const initialError =
    sp.error === "OAuthAccountNotLinked"
      ? vi.auth.errors.oauthAccountNotLinked
      : sp.error
        ? vi.auth.errors.generic
        : undefined;

  return (
    <Card className="galaxy-glass rounded-2xl shadow-[0_0_40px_rgba(56,189,248,0.12)]">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">{vi.auth.loginTitle}</CardTitle>
        <CardDescription>{vi.auth.loginSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm callbackUrl={callbackUrl} initialError={initialError} />
        {isGoogleAuthEnabled() && <GoogleButton callbackUrl={callbackUrl} />}
        <p className="text-muted-foreground mt-6 text-center text-sm">
          {vi.auth.noAccount}{" "}
          <Link href="/register" className="text-primary font-medium hover:underline">
            {vi.auth.toRegister}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

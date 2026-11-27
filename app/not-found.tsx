import Link from "next/link";
import { Button } from "@/components/ui/button";
import { vi } from "@/lib/i18n/vi";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <p className="text-primary text-6xl font-bold">404</p>
      <h1 className="mt-4 text-2xl font-bold">{vi.errors.notFoundTitle}</h1>
      <p className="text-muted-foreground mt-2">{vi.errors.notFoundBody}</p>
      <Button asChild className="mt-6 h-11 rounded-xl px-5">
        <Link href="/">{vi.errors.backHome}</Link>
      </Button>
    </div>
  );
}

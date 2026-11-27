import { googleSignInAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { vi } from "@/lib/i18n/vi";

export function GoogleButton({ callbackUrl }: { callbackUrl?: string }) {
  return (
    <>
      <div className="text-muted-foreground my-5 flex items-center gap-3 text-xs uppercase">
        <span className="bg-border h-px flex-1" />
        {vi.auth.or}
        <span className="bg-border h-px flex-1" />
      </div>
      <form action={googleSignInAction}>
        {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
        <Button type="submit" variant="outline" className="h-11 w-full rounded-xl text-base">
          <svg viewBox="0 0 24 24" aria-hidden className="size-5">
            <path
              fill="#4285F4"
              d="M22.6 12.2c0-.8-.1-1.4-.2-2.1H12v4h6c-.1 1-.8 2.5-2.3 3.5v2.8h3.7c2.1-2 3.2-4.9 3.2-8.2z"
            />
            <path
              fill="#34A853"
              d="M12 23c3 0 5.6-1 7.4-2.7l-3.7-2.8c-1 .7-2.3 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2v2.9C3.8 20.6 7.6 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.8 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2c-.8 1.5-1.2 3.2-1.2 5s.4 3.5 1.2 5l3.8-2.9z"
            />
            <path
              fill="#EA4335"
              d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.6 2.1 15 1 12 1 7.6 1 3.8 3.4 2 7l3.8 2.9C6.7 7.3 9.1 5.4 12 5.4z"
            />
          </svg>
          {vi.auth.google}
        </Button>
      </form>
    </>
  );
}

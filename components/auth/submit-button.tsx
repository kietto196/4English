"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { vi } from "@/lib/i18n/vi";

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" disabled={pending} className="h-11 w-full rounded-xl text-base">
      {pending ? (
        <>
          <Loader2 className="animate-spin" /> {vi.auth.submitting}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { vi } from "@/lib/i18n/vi";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex flex-col items-center py-20 text-center">
      <h1 className="text-xl font-bold">{vi.errors.errorTitle}</h1>
      <p className="text-muted-foreground mt-2">{vi.errors.errorBody}</p>
      <Button onClick={reset} className="mt-6 h-11 rounded-xl px-5">
        {vi.errors.retry}
      </Button>
    </div>
  );
}

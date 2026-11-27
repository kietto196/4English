"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "@/lib/auth/actions";
import { FormField } from "@/components/auth/form-field";
import { SubmitButton } from "@/components/auth/submit-button";
import { FormError } from "@/components/auth/form-error";
import { vi } from "@/lib/i18n/vi";

export function LoginForm({ callbackUrl, initialError }: { callbackUrl?: string; initialError?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {
    error: initialError,
  });

  return (
    <form action={action} className="space-y-4" noValidate>
      {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
      <FormError message={state.error} />
      <FormField
        label={vi.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder={vi.auth.emailPlaceholder}
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
        autoFocus
      />
      <FormField
        label={vi.auth.password}
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        required
      />
      <SubmitButton pending={pending}>{vi.auth.submitLogin}</SubmitButton>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { registerAction, type FormState } from "@/lib/auth/actions";
import { FormField } from "@/components/auth/form-field";
import { SubmitButton } from "@/components/auth/submit-button";
import { FormError } from "@/components/auth/form-error";
import { vi } from "@/lib/i18n/vi";

export function RegisterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(registerAction, {});

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <FormField
        label={vi.auth.name}
        name="name"
        autoComplete="name"
        placeholder={vi.auth.namePlaceholder}
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        required
        autoFocus
      />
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
      />
      <FormField
        label={vi.auth.password}
        name="password"
        type="password"
        autoComplete="new-password"
        hint={vi.auth.passwordHint}
        error={state.fieldErrors?.password}
        required
      />
      <FormField
        label={vi.auth.confirmPassword}
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
        required
      />
      <SubmitButton pending={pending}>{vi.auth.submitRegister}</SubmitButton>
    </form>
  );
}

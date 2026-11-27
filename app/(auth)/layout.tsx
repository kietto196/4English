import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="from-secondary/60 to-background flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b px-4 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <main className="w-full max-w-sm">{children}</main>
    </div>
  );
}

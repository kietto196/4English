import { Logo } from "@/components/logo";
import { GalaxyBackground } from "@/components/galaxy/galaxy-background";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="dark text-foreground relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <GalaxyBackground />
      <div className="relative z-10 mb-6">
        <Logo />
      </div>
      <main className="relative z-10 w-full max-w-sm">{children}</main>
    </div>
  );
}

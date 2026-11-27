import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpenText, Brain, Route, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { GalaxyBackground } from "@/components/galaxy/galaxy-background";
import { SolarSystem } from "@/components/galaxy/solar-system";
import { vi } from "@/lib/i18n/vi";

const featureIcons = [Brain, Route, Sparkles, BookOpenText];

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    // `dark`: trang thiên hà luôn dùng bảng màu tối, bất kể cài đặt giao diện.
    <div className="dark text-foreground relative flex min-h-dvh flex-col overflow-hidden">
      <GalaxyBackground />

      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 md:px-8">
        <Logo />
        <Button asChild variant="ghost" className="h-11 rounded-xl px-4 text-slate-100 hover:bg-white/10">
          <Link href="/login">{vi.landing.ctaLogin}</Link>
        </Button>
      </header>

      <main className="relative z-10 flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-6 pb-10 md:grid-cols-[1fr_1.1fr] md:px-8 md:pt-12">
          <div className="order-2 text-center md:order-1 md:text-left">
            <h1 className="text-4xl font-bold tracking-tight text-balance text-white md:text-5xl lg:text-6xl">
              {vi.landing.heroTitleLead}{" "}
              <span className="text-cosmic whitespace-nowrap">{vi.landing.heroTitleAccent}</span>
              {vi.landing.heroTitleTail}
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-pretty text-slate-300 md:mx-0">
              {vi.landing.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row md:justify-start">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-xl px-6 text-base shadow-[0_0_28px_rgba(45,212,191,0.45)] transition-shadow hover:shadow-[0_0_40px_rgba(45,212,191,0.65)]"
              >
                <Link href="/register">{vi.landing.ctaStart}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="galaxy-glass h-12 rounded-xl px-6 text-base text-slate-100 hover:bg-white/10"
              >
                <Link href="/login">{vi.landing.ctaLogin}</Link>
              </Button>
            </div>
          </div>

          <div className="order-1 flex justify-center md:order-2">
            <SolarSystem />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-16 sm:grid-cols-2 md:px-8 lg:grid-cols-4">
          {vi.landing.features.map((f, i) => {
            const Icon = featureIcons[i];
            return (
              <div
                key={f.title}
                className="galaxy-glass rounded-2xl border p-5 transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="mb-3 grid size-11 place-items-center rounded-xl bg-gradient-to-br from-sky-500/25 to-teal-400/25 text-teal-200 ring-1 ring-white/10">
                  <Icon className="size-5" />
                </span>
                <h2 className="font-semibold text-white">{f.title}</h2>
                <p className="mt-1 text-sm text-slate-300">{f.body}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="relative z-10 py-6 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} {vi.app.name}
      </footer>
    </div>
  );
}

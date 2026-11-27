import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpenText, Brain, Route, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { vi } from "@/lib/i18n/vi";

const featureIcons = [Brain, Route, Sparkles, BookOpenText];

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 md:px-8">
        <Logo />
        <Button asChild variant="ghost" className="h-11 rounded-xl px-4">
          <Link href="/login">{vi.landing.ctaLogin}</Link>
        </Button>
      </header>

      <main className="flex-1">
        <section className="from-secondary/70 to-background bg-gradient-to-b">
          <div className="mx-auto max-w-3xl px-4 py-16 text-center md:py-24">
            <h1 className="text-4xl font-bold tracking-tight text-balance md:text-5xl">
              {vi.landing.heroTitle}
            </h1>
            <p className="text-muted-foreground mx-auto mt-4 max-w-xl text-lg text-pretty">
              {vi.landing.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 rounded-xl px-6 text-base shadow-sm">
                <Link href="/register">{vi.landing.ctaStart}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-xl px-6 text-base">
                <Link href="/login">{vi.landing.ctaLogin}</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 sm:grid-cols-2 md:px-8 lg:grid-cols-4">
          {vi.landing.features.map((f, i) => {
            const Icon = featureIcons[i];
            return (
              <div key={f.title} className="bg-card rounded-2xl border p-5 shadow-sm">
                <span className="bg-secondary text-primary mb-3 grid size-11 place-items-center rounded-xl">
                  <Icon className="size-5" />
                </span>
                <h2 className="font-semibold">{f.title}</h2>
                <p className="text-muted-foreground mt-1 text-sm">{f.body}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="text-muted-foreground py-6 text-center text-sm">
        © {new Date().getFullYear()} {vi.app.name}
      </footer>
    </div>
  );
}

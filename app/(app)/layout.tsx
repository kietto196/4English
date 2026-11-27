import { cookies } from "next/headers";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { requireUser } from "@/lib/auth/session";
import { isCloudTtsEnabled } from "@/lib/env";
import { countDueCards } from "@/lib/data/progress";
import { SIDEBAR_COOKIE } from "@/lib/nav";
import { SpeechProvider } from "@/components/speech/speech-provider";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const [dueCount, cookieStore] = await Promise.all([countDueCards(user.id), cookies()]);
  const collapsed = cookieStore.get(SIDEBAR_COOKIE)?.value === "1";
  const streak = 0; // Tính từ DailyStat ở giai đoạn 7

  return (
    <SpeechProvider
      accent={user.accent}
      rate={user.speechRate}
      autoPlay={user.autoPlayAudio}
      soundEffects={user.soundEffects}
      cloud={isCloudTtsEnabled()}
    >
      <div className="flex min-h-dvh">
        <AppSidebar dueCount={dueCount} defaultCollapsed={collapsed} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar user={user} streak={streak} />
          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 md:px-8 md:pb-10">
            {children}
          </main>
        </div>
        <MobileNav dueCount={dueCount} />
      </div>
    </SpeechProvider>
  );
}

import { SpeechProvider } from "@/components/speech/speech-provider";
import { requireUser } from "@/lib/auth/session";
import { isCloudTtsEnabled } from "@/lib/env";

/** Màn học tập trung: không có thanh bên, chỉ thanh tiến độ + nút thoát + nội dung. */
export default async function FocusLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <SpeechProvider
      accent={user.accent}
      rate={user.speechRate}
      autoPlay={user.autoPlayAudio}
      soundEffects={user.soundEffects}
      cloud={isCloudTtsEnabled()}
    >
      <div className="bg-background flex min-h-dvh flex-col">{children}</div>
    </SpeechProvider>
  );
}

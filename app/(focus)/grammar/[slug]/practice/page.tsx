import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GrammarSession } from "@/components/grammar/grammar-session";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getTopicPractice } from "@/lib/data/grammar";
import { vi } from "@/lib/i18n/vi";

export const metadata: Metadata = { title: vi.grammar.title };

export default async function GrammarPracticePage({ params }: PageProps<"/grammar/[slug]/practice">) {
  const { slug } = await params;
  const user = await requireUser();
  const topic = await db.grammarTopic.findUnique({ where: { slug }, select: { id: true, title: true } });
  if (!topic) notFound();
  const items = await getTopicPractice(topic.id, user.id);
  if (!items.length) notFound();
  return (
    <GrammarSession
      items={items}
      mode="topic"
      topicId={topic.id}
      title={topic.title}
      exitHref={`/grammar/${slug}`}
      lessonHref={`/grammar/${slug}`}
    />
  );
}

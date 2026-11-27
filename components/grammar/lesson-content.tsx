import { Lightbulb } from "lucide-react";
import { SpeakButton } from "@/components/speech/speak-button";
import { parseInline, parseLesson, plainText, type Block } from "@/lib/grammar/markdown";

function Rich({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((x, i) => {
        if (x.kind === "bold")
          return (
            <strong key={i} className="text-foreground font-semibold">
              {x.text}
            </strong>
          );
        if (x.kind === "italic") return <em key={i}>{x.text}</em>;
        if (x.kind === "del")
          return (
            <del key={i} className="text-rose-600 decoration-rose-500/70 dark:text-rose-400">
              {x.text}
            </del>
          );
        if (x.kind === "code")
          return (
            <code
              key={i}
              className="bg-primary/10 text-primary rounded-md px-1.5 py-0.5 text-[0.92em] font-semibold"
            >
              {x.text}
            </code>
          );
        return <span key={i}>{x.text}</span>;
      })}
    </>
  );
}

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case "h2":
      return (
        <h2 id={slug(b.text)} className="mt-10 mb-3 scroll-mt-20 text-xl font-bold first:mt-0 sm:text-2xl">
          <Rich text={b.text} />
        </h2>
      );
    case "h3":
      return (
        <h3 className="mt-6 mb-2 text-lg font-semibold">
          <Rich text={b.text} />
        </h3>
      );
    case "p":
      return (
        <p className="text-foreground/85 my-3 leading-relaxed">
          <Rich text={b.text} />
        </p>
      );
    case "note":
      return (
        <div className="my-4 flex gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-relaxed">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-amber-500" aria-hidden />
          <p>
            <Rich text={b.text} />
          </p>
        </div>
      );
    case "ul":
    case "ol": {
      const List = b.kind === "ul" ? "ul" : "ol";
      return (
        <List
          className={
            b.kind === "ul"
              ? "text-foreground/85 my-3 list-disc space-y-1.5 pl-6 leading-relaxed marker:text-emerald-500"
              : "text-foreground/85 my-3 list-decimal space-y-1.5 pl-6 leading-relaxed marker:font-semibold"
          }
        >
          {b.items.map((it, i) => (
            <li key={i}>
              <Rich text={it} />
            </li>
          ))}
        </List>
      );
    }
    case "table":
      return (
        <div className="my-4 overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead className="bg-muted/70">
              <tr>
                {b.head.map((h, i) => (
                  <th key={i} scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <Rich text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {b.rows.map((r, i) => (
                <tr key={i} className="align-top">
                  {r.map((c, j) => (
                    <td
                      key={j}
                      className={j === 0 ? "px-3 py-2.5 font-medium whitespace-nowrap" : "px-3 py-2.5"}
                    >
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "examples":
      return (
        <ul className="my-4 space-y-2">
          {b.items.map((ex, i) => (
            <li key={i} className="bg-card flex items-start gap-2 rounded-2xl border p-3 shadow-xs">
              <SpeakButton text={plainText(ex.en)} size="sm" className="shrink-0" />
              <div className="min-w-0 pt-1">
                <p className="leading-snug font-medium">
                  <Rich text={ex.en} />
                </p>
                {ex.vi && (
                  <p className="text-muted-foreground mt-0.5 text-sm">
                    <Rich text={ex.vi} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      );
  }
}

/** Nội dung bài lý thuyết (Markdown tối giản) — câu ví dụ có nút 🔊. */
export function LessonContent({ md }: { md: string }) {
  return (
    <article>
      {parseLesson(md).map((b, i) => (
        <BlockView key={i} b={b} />
      ))}
    </article>
  );
}

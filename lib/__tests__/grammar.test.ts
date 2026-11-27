import { describe, expect, it } from "vitest";
import {
  correctAnswerText,
  gradeExercise,
  matchesAny,
  normalizeAnswer,
  splitErrorSentence,
} from "@/lib/grammar/grade";
import {
  applyTopicResult,
  emptyProgress,
  isDue,
  scorePercent,
  type TopicProgress,
} from "@/lib/grammar/progress";
import { parseInline, parseLesson } from "@/lib/grammar/markdown";
import { parseFrontMatter } from "@/lib/content/grammar";
import { toDbColumns, toExercise, type Exercise, type ExerciseBody } from "@/lib/grammar/types";

describe("normalizeAnswer / matchesAny", () => {
  it("bỏ hoa thường, khoảng trắng, dấu câu cuối và mở rộng viết tắt", () => {
    expect(normalizeAnswer("  I've   FINISHED it. ")).toBe("i have finished it");
    expect(normalizeAnswer("She doesn’t like it!")).toBe("she does not like it");
    expect(normalizeAnswer("I won't go , ok?")).toBe("i will not go, ok");
    expect(normalizeAnswer("can't")).toBe("can not");
  });
  it("chấp nhận cả dạng viết tắt và viết đầy đủ", () => {
    expect(matchesAny("I have lived", ["I've lived"])).toBe(true);
    expect(matchesAny("they're", ["they are"])).toBe(true);
    expect(matchesAny("", ["x"])).toBe(false);
    expect(matchesAny("has live", ["has lived"])).toBe(false);
  });
});

describe("gradeExercise", () => {
  const ex = (e: ExerciseBody): Exercise => ({ ...e, id: "x", explanation: "" });

  it("trắc nghiệm và điền từ", () => {
    const mc = ex({ type: "MULTIPLE_CHOICE", prompt: "p", options: ["a", "b"], answer: "b" });
    expect(gradeExercise(mc, "b")).toBe(true);
    expect(gradeExercise(mc, "a")).toBe(false);
    const fill = ex({ type: "FILL_BLANK", prompt: "I ___ (be) here.", answer: ["am", "'m"] });
    expect(gradeExercise(fill, " AM ")).toBe(true);
    expect(gradeExercise(fill, "is")).toBe(false);
  });

  it("sắp xếp câu, viết lại câu, nối vế", () => {
    const wo = ex({
      type: "WORD_ORDER",
      prompt: "",
      options: ["She", "is", "here."],
      answer: ["She is here."],
    });
    expect(gradeExercise(wo, ["She", "is", "here."])).toBe(true);
    expect(gradeExercise(wo, ["is", "She", "here."])).toBe(false);
    const tr = ex({
      type: "TRANSFORM",
      prompt: "They built it.",
      options: { instruction: "bị động", start: "It" },
      answer: ["It was built."],
    });
    expect(gradeExercise(tr, "it was built")).toBe(true);
    const m = ex({ type: "MATCH", prompt: "", options: { left: ["a", "b", "c"], right: ["1", "2", "3"] } });
    expect(gradeExercise(m, [0, 1, 2])).toBe(true);
    expect(gradeExercise(m, [1, 0, 2])).toBe(false);
  });

  it("tìm và sửa lỗi sai", () => {
    const er = ex({
      type: "ERROR_CORRECTION",
      prompt: "She [have] lived [here] [since] [2020].",
      answer: { index: 0, fix: ["has"] },
    });
    expect(splitErrorSentence(er.prompt).filter((p) => p.part !== null)).toHaveLength(4);
    expect(gradeExercise(er, { index: 0, fix: "Has" })).toBe(true);
    expect(gradeExercise(er, { index: 1, fix: "has" })).toBe(false);
    expect(gradeExercise(er, { index: 0, fix: "had" })).toBe(false);
    expect(correctAnswerText(er)).toBe("have → has");
  });

  it("chuyển đổi DB ↔ Exercise", () => {
    const body = {
      type: "MATCH" as const,
      prompt: "",
      options: { left: ["a", "b", "c"], right: ["1", "2", "3"] },
    };
    const cols = toDbColumns(body);
    const back = toExercise({ id: "1", type: "MATCH", prompt: "", explanation: "e", ...cols });
    expect(back?.type).toBe("MATCH");
    expect(
      toExercise({
        id: "1",
        type: "FILL_BLANK",
        prompt: "no blank",
        options: null,
        answer: ["a"],
        explanation: "",
      }),
    ).toBeNull();
  });
});

describe("applyTopicResult", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  const day = 86_400_000;

  it("≥ 80% hai lượt liên tiếp → MASTERED, hẹn ôn sau 3 ngày", () => {
    let p = applyTopicResult(emptyProgress(), 90, now);
    expect(p.status).toBe("LEARNING");
    expect(p.passStreak).toBe(1);
    p = applyTopicResult(p, 70, now);
    expect(p.passStreak).toBe(0);
    p = applyTopicResult(applyTopicResult(p, 80, now), 100, now);
    expect(p.status).toBe("MASTERED");
    expect(p.dueAt!.getTime() - now.getTime()).toBe(3 * day);
    expect(p.bestScore).toBe(100);
    expect(p.attempts).toBe(4);
  });

  it("ôn đúng hạn lên bậc 3 → 7 → 21 → 60 ngày, tối đa 60", () => {
    let p: TopicProgress = { ...emptyProgress(), status: "MASTERED", dueAt: now, reviewStage: 0 };
    const gaps: number[] = [];
    let t = now;
    for (let i = 0; i < 4; i++) {
      p = applyTopicResult(p, 90, t);
      gaps.push(Math.round((p.dueAt!.getTime() - t.getTime()) / day));
      t = p.dueAt!;
    }
    expect(gaps).toEqual([7, 21, 60, 60]);
  });

  it("ôn dưới 60% → LEARNING; 60–79% giữ bậc; làm sớm không đổi lịch", () => {
    const m: TopicProgress = { ...emptyProgress(), status: "MASTERED", dueAt: now, reviewStage: 2 };
    expect(applyTopicResult(m, 50, now).status).toBe("LEARNING");
    const keep = applyTopicResult(m, 70, now);
    expect(keep.reviewStage).toBe(2);
    expect(keep.dueAt!.getTime() - now.getTime()).toBe(21 * day);
    const early = applyTopicResult({ ...m, dueAt: new Date(now.getTime() + day) }, 100, now);
    expect(early.dueAt!.getTime()).toBe(now.getTime() + day);
    expect(isDue(m, now)).toBe(true);
    expect(scorePercent(7, 10)).toBe(70);
  });
});

describe("markdown + front-matter", () => {
  it("phân tích bài học", () => {
    const md = [
      "## Cách dùng",
      "Dùng cho **thói quen**.",
      "",
      "- một",
      "- hai",
      "",
      "| Thể | Cấu trúc |",
      "|---|---|",
      "| Khẳng định | S + V |",
      "",
      ">> I work here. :: Tôi làm ở đây.",
      ">> She works. :: Cô ấy làm việc.",
      "> Mẹo: nhớ thêm s.",
    ].join("\n");
    const b = parseLesson(md);
    expect(b.map((x) => x.kind)).toEqual(["h2", "p", "ul", "table", "examples", "note"]);
    expect(b[3]).toEqual({ kind: "table", head: ["Thể", "Cấu trúc"], rows: [["Khẳng định", "S + V"]] });
    expect(b[4]).toMatchObject({
      items: [{ en: "I work here.", vi: "Tôi làm ở đây." }, { en: "She works." }],
    });
    expect(parseInline("a **b** `c` *d* ~~e~~").map((x) => x.kind)).toEqual([
      "text",
      "bold",
      "text",
      "code",
      "text",
      "italic",
      "text",
      "del",
    ]);
  });
  it("đọc front-matter", () => {
    const { meta, body } = parseFrontMatter('---\nslug: x\ngoals: [TOEIC, IELTS]\ntitle: "A: B"\n---\n# Hi');
    expect(meta).toEqual({ slug: "x", goals: ["TOEIC", "IELTS"], title: "A: B" });
    expect(body).toBe("# Hi");
  });
});

describe("nội dung ngữ pháp", () => {
  it("mọi đáp án chuẩn đều được chấm đúng, mọi chủ đề đủ bài tập", async () => {
    const { loadGrammar } = await import("@/lib/content/grammar");
    const { join } = await import("node:path");
    const { topics, errors } = loadGrammar(join(process.cwd(), "content/grammar"));
    expect(errors).toEqual([]);
    expect(topics.length).toBeGreaterThanOrEqual(30);
    const failures: string[] = [];
    for (const t of topics) {
      for (const e of t.exercises) {
        const ex = { ...e, id: e.key } as Exercise;
        const answers: Parameters<typeof gradeExercise>[1][] =
          e.type === "MULTIPLE_CHOICE"
            ? [e.answer]
            : e.type === "WORD_ORDER"
              ? [e.options]
              : e.type === "ERROR_CORRECTION"
                ? e.answer.fix.map((fix) => ({ index: e.answer.index, fix }))
                : e.type === "MATCH"
                  ? [e.options.left.map((_, i) => i)]
                  : e.answer;
        for (const a of answers) if (!gradeExercise(ex, a)) failures.push(`${t.slug}/${e.key}`);
      }
    }
    expect(failures).toEqual([]);
  });
});

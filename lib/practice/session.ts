// Bộ máy phiên học (thuần, không React): tạo câu hỏi, xử lý kết quả, đưa từ sai về cuối hàng đợi.
import { buildCloze, buildOptions, shuffle, type ClozeTask, type OptionWord } from "@/lib/practice/answer";
import type { CardSnapshot, PoolWord, PracticeMode, SessionWord } from "@/lib/practice/types";

export type Task =
  | { key: string; kind: "flashcard"; wordId: string }
  | { key: string; kind: "quiz"; wordId: string; dir: "en-vi" | "vi-en"; options: OptionWord[] }
  | { key: string; kind: "typing"; wordId: string }
  | { key: string; kind: "dictation"; wordId: string }
  | { key: string; kind: "cloze"; wordId: string; cloze: ClozeTask }
  | { key: string; kind: "match"; wordIds: string[] };

export type TaskKind = Task["kind"];

export type WordResult = { wordId: string; correct: boolean; grade: 1 | 2 | 3 | 4 };

let seq = 0;
const nextKey = () => `t${++seq}`;

export type EngineConfig = {
  /** learn: mỗi từ cần đúng `need` lần; review/practice: 1 lần, sai thì gặp lại 1 lần. */
  kind: "learn" | "review" | "practice";
  mode: PracticeMode;
  words: SessionWord[];
  pool: PoolWord[];
  random?: () => number;
};

const SINGLE_KINDS: Exclude<TaskKind, "match">[] = ["flashcard", "quiz", "typing", "dictation", "cloze"];

export class StudyEngine {
  readonly words: Map<string, SessionWord>;
  readonly need: number;
  queue: Task[] = [];
  done: Task[] = [];
  correctCount = new Map<string, number>();
  mistakes = new Map<string, number>();
  requeued = new Set<string>();
  answers = 0;
  correctAnswers = 0;
  readonly startedAt = Date.now();
  finishedAt: number | null = null;
  /** Lịch ôn mới của từng từ (server trả về sau mỗi câu). */
  nextCards = new Map<string, CardSnapshot>();
  private optionPool: OptionWord[];
  private random: () => number;

  constructor(private cfg: EngineConfig) {
    this.random = cfg.random ?? Math.random;
    this.words = new Map(cfg.words.map((w) => [w.id, w]));
    this.need = cfg.kind === "learn" ? 2 : 1;
    const seen = new Set<string>();
    this.optionPool = [...cfg.words, ...cfg.pool].filter((w) => !seen.has(w.id) && seen.add(w.id));
    this.queue = this.initialTasks();
  }

  get current(): Task | undefined {
    return this.queue[0];
  }

  get finished(): boolean {
    return this.queue.length === 0;
  }

  /** Tiến độ 0..1 theo số lần đúng cần đạt. */
  get progress(): number {
    const total = this.words.size * this.need;
    if (total === 0) return 1;
    let got = 0;
    for (const id of this.words.keys()) {
      const c = Math.min(this.need, this.correctCount.get(id) ?? 0);
      // review/practice: từ sai rồi làm lại cũng tính là xong
      got +=
        this.need === 1 && this.requeued.has(id) && !this.queue.some((t) => taskWords(t).includes(id))
          ? 1
          : c;
    }
    return got / total;
  }

  private canCloze(w: SessionWord) {
    return buildCloze(w.term, w.example) !== null;
  }

  /** Tạo câu hỏi một từ theo dạng. `round` dùng cho phiên học mới: 0 = nhận biết, 1 = nhớ lại. */
  makeTask(wordId: string, kind: Exclude<TaskKind, "match">): Task {
    const w = this.words.get(wordId)!;
    switch (kind) {
      case "flashcard":
        return { key: nextKey(), kind, wordId };
      case "quiz": {
        const dir = this.random() < 0.5 ? "en-vi" : "vi-en";
        return this.quiz(w, dir);
      }
      case "typing":
      case "dictation":
        return { key: nextKey(), kind, wordId };
      case "cloze": {
        const cloze = buildCloze(w.term, w.example);
        return cloze ? { key: nextKey(), kind, wordId, cloze } : { key: nextKey(), kind: "typing", wordId };
      }
    }
  }

  private quiz(w: SessionWord, dir: "en-vi" | "vi-en"): Task {
    const options = buildOptions(w, this.optionPool, dir === "en-vi" ? "meaningVi" : "term", 4, this.random);
    return { key: nextKey(), kind: "quiz", wordId: w.id, dir, options };
  }

  private randomKind(w: SessionWord, exclude: TaskKind[] = []): Exclude<TaskKind, "match"> {
    const kinds = (["quiz", "typing", "dictation", "cloze"] as const).filter(
      (k) => !exclude.includes(k) && (k !== "cloze" || this.canCloze(w)),
    );
    return kinds[Math.floor(this.random() * kinds.length)];
  }

  /** Câu hỏi tiếp theo cho một từ trong phiên học mới. */
  private learnTask(wordId: string, round: number): Task {
    const w = this.words.get(wordId)!;
    if (round === 0) return this.quiz(w, "en-vi");
    const kinds = (["quiz", "typing", "dictation", "cloze"] as const).filter(
      (k) => k !== "cloze" || this.canCloze(w),
    );
    const k = kinds[Math.floor(this.random() * kinds.length)];
    return k === "quiz" ? this.quiz(w, "vi-en") : this.makeTask(wordId, k);
  }

  private initialTasks(): Task[] {
    const ids = this.cfg.words.map((w) => w.id);
    const { mode, kind } = this.cfg;

    if (kind === "learn") {
      // Vòng nhận biết: 1 lượt nối từ cho tối đa 6 từ đầu (nếu đủ 4 từ), còn lại trắc nghiệm EN→VI.
      const tasks: Task[] = [];
      let rest = ids;
      if (ids.length >= 4) {
        const group = ids.slice(0, 6);
        tasks.push({ key: nextKey(), kind: "match", wordIds: group });
        rest = ids.slice(6);
      }
      tasks.push(...rest.map((id) => this.learnTask(id, 0)));
      return tasks;
    }

    if (mode === "match") {
      if (ids.length < 3) return ids.map((id) => this.makeTask(id, "quiz"));
      const groups: string[][] = [];
      for (let i = 0; i < ids.length; i += 6) groups.push(ids.slice(i, i + 6));
      // nhóm cuối quá nhỏ → gộp vào nhóm trước
      if (groups.length > 1 && groups[groups.length - 1].length < 3) {
        const last = groups.pop()!;
        groups[groups.length - 1].push(...last);
      }
      return groups.map((g) => ({ key: nextKey(), kind: "match" as const, wordIds: g }));
    }

    if (mode === "mixed") {
      const tasks: Task[] = [];
      let rest = ids;
      if (ids.length >= 8) {
        tasks.push({ key: nextKey(), kind: "match", wordIds: ids.slice(0, 5) });
        rest = ids.slice(5);
      }
      tasks.push(...rest.map((id) => this.makeTask(id, this.randomKind(this.words.get(id)!))));
      return shuffleKeepFirstMatch(tasks, this.random);
    }

    const k = (SINGLE_KINDS as string[]).includes(mode) ? (mode as Exclude<TaskKind, "match">) : "quiz";
    return ids.map((id) => this.makeTask(id, k));
  }

  /**
   * Ghi nhận kết quả câu hiện tại. Với nối từ, gọi một lần khi xong cả lượt với kết quả từng cặp.
   * Trả về các từ bị đưa lại hàng đợi.
   */
  submit(results: WordResult[]): void {
    const task = this.queue.shift();
    if (!task) return;
    this.done.push(task);
    this.applyResults(task, results);
    if (this.queue.length === 0) this.finishedAt = Date.now();
  }

  /** Bỏ một từ khỏi phiên (vd. "Đã biết từ này" ở bước làm quen). */
  removeWord(wordId: string): void {
    this.words.delete(wordId);
    this.queue = this.queue
      .map((t) => (t.kind === "match" ? { ...t, wordIds: t.wordIds.filter((id) => id !== wordId) } : t))
      .map((t) => (t.kind === "match" && t.wordIds.length === 1 ? this.makeTask(t.wordIds[0], "quiz") : t))
      .filter((t) => (t.kind === "match" ? t.wordIds.length >= 2 : t.wordId !== wordId));
    if (this.queue.length === 0) this.finishedAt = Date.now();
  }

  get elapsedSeconds(): number {
    return Math.round(((this.finishedAt ?? Date.now()) - this.startedAt) / 1000);
  }

  private applyResults(task: Task, results: WordResult[]): void {
    for (const r of results) {
      this.answers++;
      if (r.correct) this.correctAnswers++;
      if (!r.correct || r.grade <= 2) this.mistakes.set(r.wordId, (this.mistakes.get(r.wordId) ?? 0) + 1);

      if (this.cfg.kind === "learn") {
        if (r.correct) {
          const c = (this.correctCount.get(r.wordId) ?? 0) + 1;
          this.correctCount.set(r.wordId, c);
          if (c < this.need) this.insertSpaced(this.learnTask(r.wordId, c));
        } else {
          this.queue.push(this.learnTask(r.wordId, this.correctCount.get(r.wordId) ?? 0));
        }
      } else if (r.correct) {
        this.correctCount.set(r.wordId, 1);
      } else if (!this.requeued.has(r.wordId)) {
        // gặp lại 1 lần ở cuối phiên (cùng dạng, riêng nối từ đổi thành trắc nghiệm)
        this.requeued.add(r.wordId);
        const again =
          task.kind === "match" ? this.makeTask(r.wordId, "quiz") : this.makeTask(r.wordId, task.kind);
        this.queue.push(again);
      }
    }
  }

  /** Chèn câu hỏi cách vài câu (lặp lại ngắt quãng trong phiên). */
  private insertSpaced(t: Task) {
    const pos = Math.min(this.queue.length, 2 + Math.floor(this.random() * 3));
    this.queue.splice(pos, 0, t);
  }

  /** Từ hay sai nhất (để hiện ở màn tổng kết). */
  hardWords(limit = 8): SessionWord[] {
    return [...this.mistakes.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => this.words.get(id)!)
      .filter(Boolean);
  }
}

export function taskWords(t: Task): string[] {
  return t.kind === "match" ? t.wordIds : [t.wordId];
}

function shuffleKeepFirstMatch(tasks: Task[], random: () => number): Task[] {
  const [first, ...rest] = tasks;
  if (first?.kind === "match") return [first, ...shuffle(rest, random)];
  return shuffle(tasks, random);
}

// Bộ dựng Markdown tối giản cho bài ngữ pháp (không cần thư viện, không cho phép HTML thô).
// Hỗ trợ: ## / ### tiêu đề, đoạn văn, danh sách - và 1., bảng | a | b |,
// ghi chú "> ...", và dòng ví dụ song ngữ ">> English :: Tiếng Việt" (hiện kèm nút 🔊).
// Inline: **đậm**, *nghiêng*, `mã`, ~~sai~~ (gạch ngang, tô đỏ).

export type Inline = { kind: "text" | "bold" | "italic" | "code" | "del"; text: string };

export type Block =
  | { kind: "h2" | "h3" | "p" | "note"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "examples"; items: { en: string; vi: string }[] };

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

export function parseLesson(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();
    const t = line.trim();
    if (!t) {
      flush();
      continue;
    }
    if (t.startsWith("### ")) {
      flush();
      blocks.push({ kind: "h3", text: t.slice(4).trim() });
    } else if (t.startsWith("## ")) {
      flush();
      blocks.push({ kind: "h2", text: t.slice(3).trim() });
    } else if (t.startsWith(">>")) {
      flush();
      const [en, vi = ""] = t.slice(2).split("::");
      const item = { en: en.trim(), vi: vi.trim() };
      const last = blocks.at(-1);
      if (last?.kind === "examples") last.items.push(item);
      else blocks.push({ kind: "examples", items: [item] });
    } else if (t.startsWith(">")) {
      flush();
      const text = t.slice(1).trim();
      const last = blocks.at(-1);
      if (last?.kind === "note") last.text += " " + text;
      else blocks.push({ kind: "note", text });
    } else if (/^[-*] /.test(t) || /^\d+[.)] /.test(t)) {
      flush();
      const kind = /^\d/.test(t) ? "ol" : "ul";
      const text = t.replace(/^([-*]|\d+[.)]) /, "");
      const last = blocks.at(-1);
      if (last?.kind === kind) last.items.push(text);
      else blocks.push({ kind, items: [text] });
    } else if (t.startsWith("|")) {
      flush();
      const head = cells(t);
      const rows: string[][] = [];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
        i++;
        const row = cells(lines[i]);
        if (row.every((c) => /^:?-{2,}:?$/.test(c))) continue; // dòng phân cách
        rows.push(row);
      }
      blocks.push({ kind: "table", head, rows });
    } else {
      para.push(t);
    }
  }
  flush();
  return blocks;
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|`(.+?)`|~~(.+?)~~|\*(.+?)\*/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ kind: "bold", text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: "code", text: m[2] });
    else if (m[3] !== undefined) out.push({ kind: "del", text: m[3] });
    else out.push({ kind: "italic", text: m[4] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/** Bỏ ký hiệu Markdown để đọc to / tìm kiếm. */
export function plainText(text: string): string {
  return parseInline(text)
    .map((x) => x.text)
    .join("");
}

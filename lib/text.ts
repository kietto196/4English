/** Chuẩn hoá để tìm kiếm: chữ thường, bỏ dấu tiếng Việt (kể cả đ → d), gộp khoảng trắng. */
export function normalizeSearch(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Chuỗi tìm kiếm lưu trong Word.searchText. */
export function wordSearchText(w: { term: string; meaningVi: string; meaningEn?: string | null }): string {
  return normalizeSearch([w.term, w.meaningVi, w.meaningEn ?? ""].join(" | "));
}

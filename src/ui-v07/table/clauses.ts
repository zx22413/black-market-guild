// A rule sentence as its clauses, one per line on a card: the rule texts join their clauses with 「；」 (or "; " in
// English; labels.ts, v08Text.ts). Only the layout changes; the words stay the text source's. A separator inside
// brackets belongs to its clause.

const OPEN = new Set(['（', '(']);
const CLOSE = new Set(['）', ')']);

export function clauses(text: string): readonly string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  [...text].forEach((ch, i, all) => {
    if (OPEN.has(ch)) depth += 1;
    else if (CLOSE.has(ch)) depth = Math.max(0, depth - 1);
    const end = i === all.length - 1;
    // The English separator is a semicolon and a space; a lone semicolon is just punctuation.
    const separator = ch === '；' || (ch === ';' && all[i + 1] === ' ');
    if ((separator && depth === 0) || end) {
      parts.push(all.slice(from, separator && depth === 0 ? i : i + 1).join(''));
      from = i + 1;
    }
  });
  return parts.map((p) => p.trim()).filter((p) => p !== '');
}

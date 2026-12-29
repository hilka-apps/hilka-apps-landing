import type { ReactNode } from "react";
import "./DocPage.css";

type Block =
  | { type: "p" | "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

type Section = { heading: string; body: Block[] };

const TABLE_SEPARATOR = /^\|(\s*:?-+:?\s*\|)+$/;

function tableCells(line: string): string[] {
  return line
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

/** The Markdown the legal docs use: `###`, `- ` lists, pipe tables; any other line is a paragraph. */
function parseBlocks(md: string): Block[] {
  const lines = md.split("\n").map((line) => line.trim());
  const blocks: Block[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    if (line.startsWith("|") && TABLE_SEPARATOR.test(lines[i + 1] ?? "")) {
      const rows: string[][] = [];
      let next = i + 2;
      while (lines[next]?.startsWith("|")) rows.push(tableCells(lines[next++]));
      blocks.push({ type: "table", head: tableCells(line), rows });
      i = next - 1;
      continue;
    }

    const item = line.match(/^[-*] (.+)/);
    if (item) {
      const last = blocks.at(-1);
      if (last?.type === "ul") last.items.push(item[1]);
      else blocks.push({ type: "ul", items: [item[1]] });
      continue;
    }

    const h3 = line.match(/^### (.+)/);
    blocks.push(h3 ? { type: "h3", text: h3[1] } : { type: "p", text: line });
  }
  return blocks;
}

function parseMarkdown(md: string): { intro: Block[]; sections: Section[] } {
  const [intro, ...sections] = md.split(/^## /m);
  return {
    intro: parseBlocks(intro),
    sections: sections.map((section) => {
      const [heading, ...body] = section.split("\n");
      return { heading: heading.trim(), body: parseBlocks(body.join("\n")) };
    }),
  };
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*.+?\*\*|\[.+?\]\(.+?\))/g).map((part, i) => {
    const bold = part.match(/^\*\*(.+)\*\*$/);
    if (bold) return <strong key={i}>{renderInline(bold[1])}</strong>;
    const link = part.match(/^\[(.+?)\]\((.+?)\)$/);
    if (link) return <a key={i} href={link[2]} className="textlink">{link[1]}</a>;
    return part;
  });
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, i) => {
    switch (block.type) {
      case "h3":
        return <h3 key={i} className="doc-h3">{renderInline(block.text)}</h3>;
      case "ul":
        return (
          <ul key={i} className="doc-list">
            {block.items.map((item, j) => <li key={j}>{renderInline(item)}</li>)}
          </ul>
        );
      case "table":
        // Scrolls on its own on narrow screens, so it has to be reachable by keyboard.
        return (
          <div key={i} className="doc-table" role="group" aria-label={block.head.join(", ")} tabIndex={0}>
            <table>
              <thead>
                <tr>{block.head.map((cell, j) => <th key={j} scope="col">{renderInline(cell)}</th>)}</tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r}>{row.map((cell, j) => <td key={j}>{renderInline(cell)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      default:
        return <p key={i}>{renderInline(block.text)}</p>;
    }
  });
}

export default function DocPage({
  h1,
  updated,
  markdown,
  bodyLang,
  note,
}: {
  h1: string;
  updated: string;
  markdown: string;
  /** Set when the body is not in the page language (a fallback): marks it with `lang`. */
  bodyLang?: string;
  /** Shown above a fallback body, e.g. "available in English only". */
  note?: string;
}) {
  const { intro, sections } = parseMarkdown(markdown);

  return (
    <div className="doc-layout">
      <header className="doc-header page-hero">
        <div className="wrap doc-wrap">
          <h1 className="h1 page-h1">{h1}</h1>
          <p className="doc-updated">{updated}</p>
        </div>
      </header>

      <section className="section white">
        <div className="wrap doc-wrap">
          {note && <p className="doc-lang-note">{note}</p>}
          <div lang={bodyLang}>
            {intro.length > 0 && <div className="doc-intro"><Blocks blocks={intro} /></div>}
            {sections.map((sec, i) => (
              <div key={i} className="doc-section">
                <h2 className="doc-h2">{sec.heading}</h2>
                <Blocks blocks={sec.body} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

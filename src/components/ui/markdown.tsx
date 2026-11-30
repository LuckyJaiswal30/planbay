import { Fragment, type ReactNode } from "react";
import { parseMarkdown, type Inline } from "@/lib/markdown";
import styles from "./markdown.module.css";

function inline(tokens: Inline[]): ReactNode[] {
  return tokens.map((t, i) => {
    if (t.type === "code") return <code key={i}>{t.text}</code>;
    if (t.type === "bold") return <strong key={i}>{t.text}</strong>;
    if (t.type === "italic") return <em key={i}>{t.text}</em>;
    if (t.type === "link")
      return (
        <a key={i} href={t.href} target="_blank" rel="noopener noreferrer">
          {t.text}
        </a>
      );
    return <Fragment key={i}>{t.text}</Fragment>;
  });
}

/** Renders a note. Checklist items can be ticked when `onToggleTask` is given. */
export function Markdown({ source, onToggleTask }: { source: string; onToggleTask?: (line: number) => void }) {
  return (
    <div className={styles.md}>
      {parseMarkdown(source).map((block, i) => {
        if (block.type === "heading") {
          const Heading = (["h2", "h3", "h4"] as const)[block.level - 1];
          return <Heading key={i}>{inline(block.content)}</Heading>;
        }
        if (block.type === "code")
          return (
            <pre key={i}>
              <code>{block.text}</code>
            </pre>
          );
        if (block.type === "quote") return <blockquote key={i}>{inline(block.content)}</blockquote>;
        if (block.type === "paragraph")
          return (
            <p key={i}>
              {block.lines.map((line, n) => (
                <Fragment key={n}>
                  {n > 0 && <br />}
                  {inline(line)}
                </Fragment>
              ))}
            </p>
          );
        const List = block.ordered ? "ol" : "ul";
        return (
          <List key={i}>
            {block.items.map((item) => (
              <li key={item.line} data-task={item.checked !== undefined || undefined}>
                {item.checked !== undefined && (
                  <input type="checkbox" checked={item.checked} readOnly={!onToggleTask} onChange={() => onToggleTask?.(item.line)} aria-label="Done" />
                )}
                {inline(item.content)}
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}

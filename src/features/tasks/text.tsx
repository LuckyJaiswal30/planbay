/** Renders `backticks` in a task title as inline code. */
export const withCode = (text: string) =>
  text.split(/(`[^`]+`)/).map((part, i) => (part.length > 2 && part.startsWith("`") && part.endsWith("`") ? <code key={i}>{part.slice(1, -1)}</code> : part));

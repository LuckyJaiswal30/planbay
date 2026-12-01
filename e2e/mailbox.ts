/** Reads the local Supabase inbox (Mailpit), so tests can follow the links that real emails carry. */
const MAILPIT = "http://127.0.0.1:54324/api/v1";

export async function latestLink(to: string, timeout = 15_000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    const list = await (await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    const id = list.messages?.[0]?.ID;
    if (id) {
      const message = await (await fetch(`${MAILPIT}/message/${id}`)).json();
      const href = /href="([^"]+\/auth\/confirm[^"]+)"/.exec(message.HTML)?.[1];
      if (href) return href.replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email with a link arrived for ${to}`);
}

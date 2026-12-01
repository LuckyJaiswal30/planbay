import type { IconName } from "@/components/ui/icon";

export type FileKind = "image" | "doc" | "code" | "archive" | "other";

const CODE = ["ts", "tsx", "js", "jsx", "json", "py", "go", "rs", "sql", "sh", "css", "html", "yml", "yaml", "toml"];
const DOCS = ["pdf", "md", "txt", "doc", "docx", "csv", "xlsx", "key", "pptx"];

export function kindOf(file: { name: string; mime: string }): FileKind {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (file.mime.startsWith("image/")) return "image";
  if (["zip", "tar", "gz", "7z", "rar"].includes(ext)) return "archive";
  if (CODE.includes(ext)) return "code";
  if (DOCS.includes(ext)) return "doc";
  return "other";
}

export const KIND_ICON: Record<FileKind, IconName> = { image: "image", doc: "doc", code: "code", archive: "archive", other: "doc" };
export const KIND_NAME: Record<FileKind, string> = { image: "Images", doc: "Documents", code: "Code", archive: "Archives", other: "Other" };

/** Types the bucket serves as themselves. Everything else, including HTML and SVG that could run script, is stored as plain bytes. */
const SAFE = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/zip",
  "application/gzip",
  "application/x-tar",
]);

export const storedType = (type: string) => (SAFE.has(type) || /^(audio|video)\/[\w.+-]+$/.test(type) ? type : "application/octet-stream");
export const opensInBrowser = (type: string) => SAFE.has(type);

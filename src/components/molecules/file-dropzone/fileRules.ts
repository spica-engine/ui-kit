export type TypeFileRejection = { file: File; message: string };

/** "0 B", "512 B", "1.5 KB", "5 MB", "12 MB" (binary units, one decimal under 10). */
export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${Math.max(0, Math.round(bytes || 0))} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  return `${Number(value.toFixed(value < 10 ? 1 : 0))} ${units[i]}`;
};

const tokens = (accept?: string) =>
  (accept ?? "")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

const MIME_NAMES: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/jpg": "JPG",
  "image/svg+xml": "SVG",
  "text/plain": "TXT",
  "text/csv": "CSV",
  "application/json": "JSON",
  "application/pdf": "PDF",
  "application/zip": "ZIP",
};

/** A short, human name for one `accept` token: ".png" → "PNG", "image/*" → "images". */
const tokenName = (token: string) => {
  if (token.startsWith("."))
    return token
      .slice(1)
      .toUpperCase()
      .replace(/^JPEG$/, "JPG");
  if (token.endsWith("/*")) {
    const group = token.slice(0, -2);
    return group === "audio" ? "audio files" : `${group}s`;
  }
  return MIME_NAMES[token] ?? (token.split("/")[1] ?? token).toUpperCase();
};

/** "image/png,image/jpeg,.jpg" → "PNG, JPG". */
export const describeAccept = (accept?: string) =>
  [...new Set(tokens(accept).map(tokenName))].join(", ");

/** Same rules as the browser's `accept`: extensions, exact MIME types and "type/*" wildcards. */
export const matchesAccept = (file: File, accept?: string) => {
  const list = tokens(accept);
  if (!list.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return list.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
    return type === token || (token === "image/jpeg" && type === "image/jpg");
  });
};

/**
 * Splits picked files into accepted and rejected ones (wrong type, too large, or more than
 * `maxFiles` once added to the `existing` count), with a message for each rejection.
 */
export const validateFiles = (
  files: File[],
  {
    accept,
    maxSize,
    maxFiles,
    existing = 0,
  }: { accept?: string; maxSize?: number; maxFiles?: number; existing?: number }
) => {
  const accepted: File[] = [];
  const rejected: TypeFileRejection[] = [];
  for (const file of files) {
    if (!matchesAccept(file, accept))
      rejected.push({ file, message: `Only ${describeAccept(accept)} allowed` });
    else if (maxSize !== undefined && file.size > maxSize)
      rejected.push({ file, message: `File is larger than ${formatBytes(maxSize)}` });
    else if (maxFiles !== undefined && existing + accepted.length >= maxFiles)
      rejected.push({
        file,
        message: `You can add up to ${maxFiles} ${maxFiles === 1 ? "file" : "files"}`,
      });
    else accepted.push(file);
  }
  return { accepted, rejected };
};

/** Splits a long file name so the middle can be cut: the tail keeps the extension visible. */
export const splitForEllipsis = (name: string, tail = 8): [string, string] =>
  name.length <= tail * 2 ? [name, ""] : [name.slice(0, -tail), name.slice(-tail)];

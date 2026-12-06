// Escape tag starts inside bundled JavaScript: the host also searches for
// head/body tags when placing its other index injections.
export function escapeInlineScript(source) {
  return source.replace(/<(?=\/?(?:script|head|body)\b)/gi, "\\x3c");
}

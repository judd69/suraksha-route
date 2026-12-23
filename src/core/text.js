/* Pure text helpers. No DOM access — unit-tested in tests/core.test.mjs. */
export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
export function inr(n) { return "₹" + n.toLocaleString("en-IN"); }

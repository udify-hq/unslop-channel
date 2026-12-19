/** The text shown for an error that ends a run, in the CLI and the MCP tools. */
export function errorText(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  // Node's fetch throws a bare TypeError("fetch failed") when the connection drops or times out; the reason is in its cause (#194).
  if (err instanceof TypeError && err.message === "fetch failed") {
    const cause = err.cause as { code?: unknown; message?: unknown } | undefined;
    const why = typeof cause?.code === "string" ? cause.code : typeof cause?.message === "string" ? cause.message : "";
    return `Could not reach YouTube: the connection failed${why ? ` (${why})` : ""}. Nothing was checked. Check the internet connection, then run the check again.`;
  }
  return err.message;
}

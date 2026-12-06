// Shown at once while the next page renders on the server, so a tap gives immediate feedback
// instead of the old page freezing. See .shell-loading in shell.css.
export default function Loading() {
  return <div className="shell-loading" role="status" aria-label="Loading" />;
}

// A template (unlike a layout) is re-mounted on every navigation, so the CSS enter animation
// in shell.css replays each time the page changes.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="shell-page">{children}</div>;
}

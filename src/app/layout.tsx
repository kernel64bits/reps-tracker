import type { Metadata } from "next";
import "./globals.css";
import "../components/ui.css";
export const metadata: Metadata = {
  title: "Reps tracker",
  description: "Personal gym rep tracking",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

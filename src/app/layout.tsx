import type { Metadata, Viewport } from "next";
import "./globals.css";
import "../components/ui.css";
export const metadata: Metadata = {
  title: "Reps tracker",
  description: "Personal gym rep tracking",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Reps" },
};
export const viewport: Viewport = { themeColor: "#6d28d9" };
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

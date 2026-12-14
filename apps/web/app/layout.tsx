import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Universal | Communication without borders",
  description:
    "A privacy-first communication workspace designed to preserve meaning across languages.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

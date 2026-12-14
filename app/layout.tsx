import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Koma",
  description: "Anime frontend for the Taberu API",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

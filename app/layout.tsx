import type { Metadata } from "next";
import Link from "next/link";
import { Archivo, Archivo_Narrow, Dela_Gothic_One } from "next/font/google";
import "./globals.css";

const dela = Dela_Gothic_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dela",
});

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
});

const archivoNarrow = Archivo_Narrow({
  subsets: ["latin"],
  variable: "--font-archivo-narrow",
});

export const metadata: Metadata = {
  title: { default: "Koma", template: "%s · Koma" },
  description: "Anime frontend for the Taberu API",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dela.variable} ${archivo.variable} ${archivoNarrow.variable} bg-paper`}
    >
      <body className="min-h-dvh bg-paper font-body text-base/normal text-ink antialiased">
        <header className="sticky top-0 z-50 border-b-3 border-ink bg-paper">
          <div className="mx-auto flex h-15 max-w-340 items-center px-4 sm:h-17 sm:px-6">
            <Link
              href="/"
              aria-label="KOMA home"
              className="flex items-center gap-2.5 font-display text-2xl/none tracking-[0.02em]"
            >
              <span aria-hidden="true" className="grid size-8.5 -rotate-6 place-items-center bg-red text-[15px]/none text-on-red">
                コマ
              </span>
              KOMA
            </Link>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}

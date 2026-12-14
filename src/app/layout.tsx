import type { Metadata } from "next";
import { Albert_Sans, Gabarito } from "next/font/google";
import Link from "next/link";
import { CollectionLink } from "@/components/collection-link";
import "./globals.css";

const albert = Albert_Sans({ variable: "--font-albert", subsets: ["latin", "latin-ext"] });
const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "Master set de Eevee", template: "%s | Master set de Eevee" },
  description: "Registro personal del master set de Eevee",
};

const navLink = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${albert.variable} ${gabarito.variable} antialiased`}>
      <body className="min-h-dvh">
        <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 pt-3 text-sm font-medium">
          <nav aria-label="Principal" className="flex flex-wrap gap-x-5">
            <CollectionLink className={navLink}>Colección</CollectionLink>
            <Link className={navLink} href="/agregar">
              Agregar carta
            </Link>
            <Link className={navLink} href="/excluidas">
              Excluidas
            </Link>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-16">{children}</main>
      </body>
    </html>
  );
}

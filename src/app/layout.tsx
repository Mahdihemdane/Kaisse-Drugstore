import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kaisse Drugstore — Caisse Parapharmacie & Supérette",
  description:
    "Caisse tactile avec scan code-barres EAN-13, suivi des lots et alertes de péremption.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}

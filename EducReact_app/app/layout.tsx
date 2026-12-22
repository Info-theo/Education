import { Analytics } from "@vercel/analytics/next";
import { METADATA_BASE, pageMeta } from "../lib/site";
import "./globals.css";

export const metadata = {
  metadataBase: METADATA_BASE,
  ...pageMeta({ path: "/" }),
};

export const viewport = { themeColor: "#7e1d6b" };

// Mesure d'audience Vercel : son script n'existe que sur Vercel (404 sur GitHub Pages).
const surVercel = Boolean(process.env.VERCEL);

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        {children}
        {surVercel && <Analytics />}
      </body>
    </html>
  );
}

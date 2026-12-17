import { METADATA_BASE, pageMeta } from "../lib/site";
import "./globals.css";

export const metadata = {
  metadataBase: METADATA_BASE,
  ...pageMeta({ path: "/" }),
};

export const viewport = { themeColor: "#7e1d6b" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}

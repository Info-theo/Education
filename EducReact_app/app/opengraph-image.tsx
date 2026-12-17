import { imageApercu, OG_ALT, OG_SIZE } from "../lib/og";

export const dynamic = "force-static";
export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return imageApercu({
    titre: "Des cours gratuits de qualité, triés par classe et par matière",
    soustitre: "Cours complets, exercices et vidéos, choisis parmi les meilleurs sites éducatifs.",
  });
}

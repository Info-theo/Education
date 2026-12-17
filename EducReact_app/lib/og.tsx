import { ImageResponse } from "next/og";

/** Format standard des aperçus de lien (WhatsApp, ENT, réseaux sociaux). */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "Ressources pédagogiques : cours gratuits triés par classe et par matière";

/**
 * Image d'aperçu : dégradé prune → corail du site, logo, grand titre et sous-titre.
 * Rendue une fois au build (pages statiques) ; aucun service extérieur n'est appelé.
 */
export function imageApercu({ surtitre, titre, soustitre }: { surtitre?: string; titre: string; soustitre?: string }) {
  const long = titre.length > 34;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          color: "#fff",
          background: "linear-gradient(120deg, #3b0a3f 0%, #7e1d6b 38%, #d0345f 72%, #f2763b 100%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="76" height="76" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="15" fill="rgba(255,255,255,0.16)" />
            <path d="M12 21.5c6.6-2.6 13.4-2.3 18.5 1.6v24.4c-5.2-3.4-11.9-3.8-18.5-1.6z" fill="#fff" />
            <path d="M52 21.5c-6.6-2.6-13.4-2.3-18.5 1.6v24.4c5.2-3.4 11.9-3.8 18.5-1.6z" fill="#fff" fillOpacity="0.86" />
            <path d="M44.5 10.5l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" fill="#ffd9a8" />
          </svg>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -0.5 }}>Ressources pédagogiques</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {surtitre ? (
            <div style={{ fontSize: 30, textTransform: "uppercase", letterSpacing: 4, color: "#ffd9a8" }}>{surtitre}</div>
          ) : null}
          <div style={{ fontSize: long ? 64 : 84, fontWeight: 800, lineHeight: 1.05, letterSpacing: -1.5 }}>{titre}</div>
          {soustitre ? <div style={{ fontSize: 34, color: "rgba(255,255,255,0.86)", lineHeight: 1.3 }}>{soustitre}</div> : null}
        </div>

        <div style={{ display: "flex", fontSize: 28, color: "rgba(255,255,255,0.8)" }}>
          Gratuit · sans inscription · du CP au master
        </div>
      </div>
    ),
    OG_SIZE
  );
}

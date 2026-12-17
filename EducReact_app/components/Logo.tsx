/**
 * Logo du site : un livre ouvert blanc sur le dégradé prune → corail.
 * Même dessin que le favicon (app/icon.svg) et les icônes d'application (public/icon-*.png).
 */
export default function Logo({ size = 34, rounded = true }: { size?: number; rounded?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo">
      <defs>
        <linearGradient id="logo-fond" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b0a3f" />
          <stop offset="0.4" stopColor="#7e1d6b" />
          <stop offset="0.72" stopColor="#d0345f" />
          <stop offset="1" stopColor="#f2763b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx={rounded ? 15 : 0} fill="url(#logo-fond)" />
      <LogoBook />
    </svg>
  );
}

export function LogoBook() {
  return (
    <g fill="#fff">
      <path d="M12 21.5c6.6-2.6 13.4-2.3 18.5 1.6v24.4c-5.2-3.4-11.9-3.8-18.5-1.6z" />
      <path d="M52 21.5c-6.6-2.6-13.4-2.3-18.5 1.6v24.4c5.2-3.4 11.9-3.8 18.5-1.6z" opacity="0.86" />
      <path d="M44.5 10.5l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" fill="#ffd9a8" />
    </g>
  );
}

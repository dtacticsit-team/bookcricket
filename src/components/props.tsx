import { useId, type CSSProperties, type SVGProps } from "react";

interface PropProps {
  className?: string;
  style?: CSSProperties;
}

/** A red and black striped school pencil, seen from above. */
export function Pencil({ className, style }: PropProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 430 26" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d9ab" />
          <stop offset="0.5" stopColor="#dcb279" />
          <stop offset="1" stopColor="#a97840" />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9473b" />
          <stop offset="1" stopColor="#b3332a" />
        </linearGradient>
        <linearGradient id={`${id}-mid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#443c39" />
          <stop offset="0.4" stopColor="#2a2422" />
          <stop offset="1" stopColor="#1c1716" />
        </linearGradient>
      </defs>
      <path d="M346 3 L406 11.6 V14.4 L346 23 Z" fill={`url(#${id}-wood)`} />
      <path d="M394 9.9 L417 12.2 Q419 13 417 13.8 L394 16.1 Q397 13 394 9.9Z" fill="#37322f" />
      <path d="M14 3 H350 Q363 6 351 9.4 H14Z" fill={`url(#${id}-top)`} />
      <path d="M14 9.4 H351 Q368 13 351 16.6 H14Z" fill={`url(#${id}-mid)`} />
      <path d="M14 16.6 H351 Q363 20 350 23 H14Z" fill="#7d1f18" />
      <path d="M20 10.6 H346" stroke="#fff" strokeOpacity="0.28" strokeWidth="0.9" />
      <path d="M8 3 H18 V23 H8 Q3 23 3 18 V8 Q3 3 8 3Z" fill="#ecdcb6" />
      <path d="M18 3 H22 V23 H18Z" fill="#2a2422" />
      <path d="M4 16 H18 V23 H8 Q4 23 4 18Z" fill="#3a2412" fillOpacity="0.28" />
    </svg>
  );
}

export function StarSticker({ className, style }: PropProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 48 48" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbeab0" />
          <stop offset="0.45" stopColor="#dfae4c" />
          <stop offset="0.6" stopColor="#f3d68c" />
          <stop offset="1" stopColor="#b07f2c" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5 L30.3 17 L45 18.8 L34.1 28.9 L37 43.4 L24 36.2 L11 43.4 L13.9 28.9 L3 18.8 L17.7 17Z"
        fill={`url(#${id})`}
        stroke="#8d6420"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 3.5 V24 L30.3 17Z M45 18.8 L24 24 L34.1 28.9Z M37 43.4 L24 24 V36.2Z M11 43.4 L24 24 L13.9 28.9Z M3 18.8 L24 24 L17.7 17Z"
        fill="#7b5618"
        fillOpacity="0.2"
      />
    </svg>
  );
}

/** Outline of the seal, in a 100 by 100 box. The share card draws it too. */
export const SCALLOPS = (() => {
  const lobes = 22;
  let d = "";
  for (let i = 0; i <= lobes * 8; i++) {
    const a = (i / (lobes * 8)) * Math.PI * 2;
    const r = 46 + Math.cos(a * lobes) * 2.6;
    d += `${i ? "L" : "M"}${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`;
  }
  return `${d}Z`;
})();

/** Gold foil seal awarded for a personal best. */
export function BestSeal({ className, seal = ["New", "personal", "best"] }: PropProps & { seal?: string[] }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="New personal best">
      <defs>
        <linearGradient id={id} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#f8e5a6" />
          <stop offset="0.32" stopColor="#d9a848" />
          <stop offset="0.52" stopColor="#f5dc97" />
          <stop offset="1" stopColor="#ab7a2a" />
        </linearGradient>
      </defs>
      <path d={SCALLOPS} fill={`url(#${id})`} stroke="#8d6420" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="37" fill="none" stroke="#7b5618" strokeWidth="1" strokeDasharray="1.2 2" />
      <g fill="#4a330c" fontFamily="var(--font-display)" fontWeight="800" textAnchor="middle">
        <text x="50" y="41" fontSize="17">{seal[0]}</text>
        <text x="50" y="56" fontSize="14.5">{seal[1]}</text>
        <text x="50" y="72.5" fontSize="19">{seal[2]}</text>
      </g>
    </svg>
  );
}

export function WhatsAppGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

import type { SVGProps } from 'react';

/** Tek çizgi kalınlığında, elle çizilmiş simge seti (1.5px, kare uçlar). */
function Svg({ children, size = 18, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

type P = SVGProps<SVGSVGElement> & { size?: number };

export const IconClose = (p: P) => (
  <Svg {...p}>
    <path d="M5 5l10 10M15 5L5 15" />
  </Svg>
);
export const IconPlus = (p: P) => (
  <Svg {...p}>
    <path d="M10 4v12M4 10h12" />
  </Svg>
);
export const IconExpand = (p: P) => (
  <Svg {...p}>
    <path d="M12 3.5h4.5V8M8 16.5H3.5V12M16.5 3.5L11.5 8.5M3.5 16.5l5-5" />
  </Svg>
);
export const IconDownload = (p: P) => (
  <Svg {...p}>
    <path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12" />
  </Svg>
);
export const IconTrash = (p: P) => (
  <Svg {...p}>
    <path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10.5h7.4L14.5 6M8.5 9v5M11.5 9v5" />
  </Svg>
);
export const IconLeft = (p: P) => (
  <Svg {...p}>
    <path d="M12.5 4.5L7 10l5.5 5.5" />
  </Svg>
);
export const IconRight = (p: P) => (
  <Svg {...p}>
    <path d="M7.5 4.5L13 10l-5.5 5.5" />
  </Svg>
);
export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="M4.5 10.5l3.5 3.5 7.5-8" />
  </Svg>
);
export const IconFolder = (p: P) => (
  <Svg {...p}>
    <path d="M3 5.5h5l1.5 2H17v8.5H3z" />
  </Svg>
);
export const IconZip = (p: P) => (
  <Svg {...p}>
    <path d="M5 3h7l3 3v11H5zM9 3v2h2v2H9v2h2v2H9.5" />
  </Svg>
);
export const IconPlayhead = (p: P) => (
  <Svg {...p}>
    <path d="M6 3.5h8l-4 4zM10 7.5v9" />
  </Svg>
);
export const IconFilm = (p: P) => (
  <Svg {...p}>
    <path d="M3 4h14v12H3zM6 4v12M14 4v12M3 7h3M3 10h3M3 13h3M14 7h3M14 10h3M14 13h3" />
  </Svg>
);
export const IconShield = (p: P) => (
  <Svg {...p}>
    <path d="M10 2.8l6 2.2v4.6c0 3.6-2.6 6.1-6 7.6-3.4-1.5-6-4-6-7.6V5z" />
    <path d="M7.3 10l2 2 3.5-3.8" />
  </Svg>
);
/** Vizör köşeleri ve ortada kare: "bu kareyi al". */
export const IconGrab = (p: P) => (
  <Svg {...p}>
    <path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" />
    <path d="M8 8h4v4H8z" />
  </Svg>
);
/** Izgara: kontak baskı. */
export const IconSheet = (p: P) => (
  <Svg {...p}>
    <path d="M3 4h14v12H3zM3 10h14M7.7 4v12M12.3 4v12" />
  </Svg>
);
/** Ekrana inen ok: uygulamayı yükle. */
export const IconInstall = (p: P) => (
  <Svg {...p}>
    <path d="M3 4h14v9H3zM7 17h6M10 6v5M7.5 8.5L10 11l2.5-2.5" />
  </Svg>
);

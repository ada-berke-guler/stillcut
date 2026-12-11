import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';

/** Basit, tekrarlanabilir rastgele sayı üreteci: aynı kare hep aynı halkayı alır. */
function rng(seed: number) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * Yağlı kalemle elle çizilmiş gibi bir halka: tam kapanmayan, ucu biraz taşan,
 * hafif eğik bir elips. Catmull-Rom eğrisiyle yumuşatılır.
 */
function loopPath(seed: number, w: number, h: number): string {
  const r = rng(seed + 7);
  const cx = w / 2 + (r() - 0.5) * w * 0.02;
  const cy = h / 2 + (r() - 0.5) * h * 0.02;
  const rx = (w / 2) * (0.94 + r() * 0.05);
  const ry = (h / 2) * (0.9 + r() * 0.07);
  const tilt = (r() - 0.5) * 0.12;
  const start = -Math.PI * (0.62 + r() * 0.2);
  const sweep = Math.PI * 2 * (1.07 + r() * 0.06);
  const n = 26;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = start + (sweep * i) / n;
    // Kalem baskısı: yarıçap çizgi boyunca hafifçe dalgalanır, sonda içe kayar.
    // Küçük halkalarda oransal titreme görünmez; en az birkaç piksellik el titremesi kalsın.
    const amp = Math.max(0.035, 5 / Math.min(w, h));
    const wobble = 1 + (r() - 0.5) * amp - (i / n) * Math.max(0.05, amp * 1.4);
    const x = Math.cos(a) * rx * wobble;
    const y = Math.sin(a) * ry * wobble;
    pts.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]);
  }
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

export const GreaseLoop = memo(function GreaseLoop({ seed }: { seed: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const b = el.getBoundingClientRect();
      setSize((cur) => (cur && Math.abs(cur.w - b.width) < 1 && Math.abs(cur.h - b.height) < 1 ? cur : { w: b.width, h: b.height }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const d = useMemo(() => (size ? loopPath(seed, size.w, size.h) : ''), [seed, size]);
  return (
    <svg ref={ref} className="loop" viewBox={size ? `0 0 ${size.w} ${size.h}` : undefined} aria-hidden="true" focusable="false">
      {d && <path d={d} pathLength={1} />}
    </svg>
  );
});

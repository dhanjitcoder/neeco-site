'use client';
import { useEffect, useRef, useState } from 'react';
export default function ScaledFrame({ src, width = 1280 }: { src: string; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / width));
    ro.observe(ref.current); return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className="h-full w-full overflow-hidden">
      <iframe src={src} title="Preview" className="origin-top-left border-0" style={{ width, height: `${100 / scale}%`, transform: `scale(${scale})` }} />
    </div>
  );
}

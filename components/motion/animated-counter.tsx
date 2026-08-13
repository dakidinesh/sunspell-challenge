"use client";

import { useEffect, useState } from "react";

export function AnimatedCounter({
  value,
  decimals = 0,
}: {
  value: number;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    const frames = 40;
    const id = requestAnimationFrame(function tick() {
      frame += 1;
      const t = Math.min(1, frame / frames);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [value]);

  return (
    <>
      {decimals > 0
        ? display.toFixed(decimals)
        : Math.round(display).toLocaleString()}
    </>
  );
}

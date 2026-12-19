import { useEffect, useRef } from 'react';
import { strings } from '../lib/strings';
import styles from '../pages/Journey.module.css';

// Front-facing intersections of an orthographic camera's rays with a unit sphere.
// Cache the normals and sunlight once; dragging changes only texture coordinates.
const side = 320;
const normals = new Float32Array(side * side * 4);
for (let y = 0; y < side; y++) {
  for (let x = 0; x < side; x++) {
    const nx = (2 * x + 1) / side - 1,
      ny = 1 - (2 * y + 1) / side;
    const square = 1 - nx * nx - ny * ny;
    if (square <= 0) continue;
    const nz = Math.sqrt(square);
    const light = 0.14 + 0.98 * Math.max(0, -0.66 * nx + 0.52 * ny + 0.54 * nz);
    normals.set([nx, ny, nz, light], (y * side + x) * 4);
  }
}
export function PlanetGlobe({
  map,
  name,
  onLand,
}: {
  map: string;
  name: string;
  onLand: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const orientation = useRef({ lon: 0, lat: 0.15 });
  const pointer = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    const texture = new Image();
    let frame = 0,
      disposed = false,
      last = 0;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    texture.onload = () => {
      if (disposed) return;
      const buffer = document.createElement('canvas');
      buffer.width = 1024;
      buffer.height = 512;
      const bc = buffer.getContext('2d');
      if (!bc) return;
      bc.drawImage(texture, 0, 0, 1024, 512);
      const pixels = bc.getImageData(0, 0, 1024, 512).data;
      const result = ctx.createImageData(side, side);
      let oldLon = Infinity,
        oldLat = Infinity;
      function paint(now: number) {
        if (disposed || !ctx) return;
        frame = requestAnimationFrame(paint);
        if (now - last < 60 || document.hidden) return;
        if (!motion.matches && !pointer.current)
          orientation.current.lon += Math.min(now - last, 90) * 0.00007;
        last = now;
        const { lon, lat } = orientation.current;
        if (lon === oldLon && lat === oldLat) return;
        oldLon = lon;
        oldLat = lat;
        const c = Math.cos(lat),
          s = Math.sin(lat);
        for (let i = 0; i < normals.length; i += 4) {
          const z = normals[i + 2];
          if (!z) continue;
          const y = normals[i + 1],
            v = Math.max(-1, Math.min(1, y * c - z * s));
          const u = 0.5 + (Math.atan2(normals[i], y * s + z * c) + lon) / (Math.PI * 2);
          const offset =
            (Math.min(511, Math.floor((0.5 - Math.asin(v) / Math.PI) * 512)) * 1024 +
              (Math.floor(u * 1024) & 1023)) *
            4;
          const light = normals[i + 3];
          for (let channel = 0; channel < 3; channel++)
            result.data[i + channel] = pixels[offset + channel] * light;
          result.data[i + 3] = Math.min(255, z * side * 9);
        }
        ctx.putImageData(result, 0, 0);
      }
      frame = requestAnimationFrame(paint);
    };
    texture.src = map;
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
    };
  }, [map]);
  return (
    <button
      className={styles.globeButton}
      aria-label={strings.journey.land(name)}
      onClick={(e) => {
        if (e.detail === 0) onLand();
      }}
    >
      <canvas
        className={styles.globe}
        ref={ref}
        width={side}
        height={side}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.current = { x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={(e) => {
          const p = pointer.current;
          if (!p) return;
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
          if (!p.moved && Math.hypot(dx, dy) < 3) return;
          p.moved = true;
          orientation.current.lon -= dx * 0.013;
          orientation.current.lat = Math.max(
            -1.45,
            Math.min(1.45, orientation.current.lat + dy * 0.012),
          );
          p.x = e.clientX;
          p.y = e.clientY;
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onPointerUp={() => {
          const p = pointer.current;
          pointer.current = null;
          if (p && !p.moved) onLand();
        }}
      />
    </button>
  );
}

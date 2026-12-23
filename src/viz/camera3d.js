// Lightweight 3D orbit camera with perspective projection and HiDPI canvas helpers.

import { clamp } from '../math/vec.js';

export function resizeHiDPICanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

export class OrbitCamera3D {
  constructor({ yaw = 0.62, pitch = 0.44, distance = 9.2, fov = 3.2 } = {}) {
    this.yaw = yaw;
    this.pitch = pitch;
    this.distance = distance;
    this.fov = fov;
  }

  // Transform world (x, y, z) where z is up (slice normal) into camera space
  worldToCamera(x, y, z) {
    const cy = Math.cos(this.yaw),
      sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch),
      sp = Math.sin(this.pitch);

    // Rotate around z-axis by yaw
    const x1 = cy * x - sy * y;
    const y1 = sy * x + cy * y;
    const z1 = z;

    // Tilt by pitch around x-axis so z points upward on screen
    const cx = x1;
    const cyCam = cp * z1 - sp * y1;
    const cz = sp * z1 + cp * y1; // depth towards viewer

    return { cx, cy: cyCam, cz };
  }

  project(x, y, z, width, height) {
    const { cx, cy, cz } = this.worldToCamera(x, y, z);
    const depth = this.distance - cz;
    const scale = (Math.min(width, height) * 0.42 * this.fov) / Math.max(depth, 0.8);
    return {
      sx: width * 0.5 + cx * scale,
      sy: height * 0.5 - cy * scale,
      depth,
      scale,
      cz,
    };
  }

  attachPointerControls(canvas, onChange) {
    const pointers = new Map();
    let lastPinchDist = 0;

    const getPinchDist = () => {
      const pts = [...pointers.values()];
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      if (pointers.size === 2) {
        lastPinchDist = getPinchDist();
      }
      canvas.classList.toggle('is-orbiting', pointers.size === 1);
    };
    const onMove = (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;

      if (pointers.size === 1) {
        this.yaw -= dx * 0.0075;
        this.pitch = clamp(this.pitch + dy * 0.0075, -Math.PI * 0.48, Math.PI * 0.48);
        onChange();
      } else if (pointers.size === 2) {
        const dist = getPinchDist();
        if (lastPinchDist > 0 && dist > 0) {
          this.distance = clamp(this.distance * (lastPinchDist / dist), 4.2, 18);
          onChange();
        }
        lastPinchDist = dist;
      }
    };
    const onUp = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinchDist = 0;
      canvas.classList.toggle('is-orbiting', pointers.size === 1);
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
    };
    const onWheel = (e) => {
      e.preventDefault();
      this.distance = clamp(this.distance * (1 + e.deltaY * 0.001), 4.2, 18);
      onChange();
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
  }
}

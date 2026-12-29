import { Box3, Vector3 } from 'three';

// A sparse 3 m grid built once, before meshes are merged by material.
export function createHeightMap() {
  const cells = new Map(),
    box = new Box3();
  const cell = (n) => Math.floor(n / 3);
  const key = (x, z) => x * 65536 + z;
  return {
    include(bounds, matrix) {
      box.copy(bounds);
      if (matrix) box.applyMatrix4(matrix);
      const { min, max } = box;
      if (max.y < 0.3 || max.x - min.x > 3500 || max.z - min.z > 3500) return;
      for (let x = cell(min.x - 0.9); x <= cell(max.x + 0.9); x++)
        for (let z = cell(min.z - 0.9); z <= cell(max.z + 0.9); z++) {
          const id = key(x, z);
          if ((cells.get(id) ?? 0) < max.y) cells.set(id, max.y);
        }
    },
    floor(x, z) {
      return 2.4 + (cells.get(key(cell(x), cell(z))) ?? 0);
    },
    raise(point) {
      point.y = Math.max(point.y, this.floor(point.x, point.z));
      return point;
    },
  };
}
export function viewFor(place, aspect, map) {
  const [aim, eye] = place.v;
  const target = new Vector3(...aim),
    pos = new Vector3(...eye);
  pos
    .sub(target)
    .multiplyScalar(aspect < 1 ? Math.min(1.5, aspect ** -0.6) : 1)
    .add(target);
  return [map.raise(pos), target];
}

// Sample the route at intervals shorter than half a cell. Smooth approach and
// descent with a bidirectional slope limiter, while preserving clear endpoints.
export function route(from, to, map) {
  const distance = from.distanceTo(to);
  const count = Math.max(24, Math.ceil(distance / 1.25));
  const y = new Float64Array(count + 1),
    point = new Vector3();
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    point.lerpVectors(from, to, t);
    y[i] = Math.max(
      map.floor(point.x, point.z),
      point.y + Math.sin(Math.PI * t) * Math.min(190, distance * 0.126),
    );
  }
  const delta = Math.max(0.35, (distance / count) * 0.75);
  for (let i = 1; i < count; i++) y[i] = Math.max(y[i], y[i - 1] - delta);
  for (let i = count - 1; i > 0; i--) y[i] = Math.max(y[i], y[i + 1] - delta);
  return function sample(t, out) {
    const u = Math.max(0, Math.min(1, t)) * count;
    const k = Math.min(Math.floor(u), count - 1);
    out.lerpVectors(from, to, u / count);
    out.y = y[k] + (y[k + 1] - y[k]) * (u - k);
    return map.raise(out);
  };
}

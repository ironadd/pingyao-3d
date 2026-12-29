import { Shape, ExtrudeGeometry, Vector3, BoxGeometry } from 'three';

// A true tunnel, with a continuous intrados and stone edging on both faces.
// The holes extend all the way down to the road, so model them as a contour.
export function gatehouse({ frame, width, depth, height, openings, body, trim, add, base = 0 }) {
  const path = new Shape();
  path.moveTo(-width / 2, base);
  for (const [x, w, h] of [...openings].sort((a, b) => a[0] - b[0])) {
    const r = w / 2,
      spring = h - r;
    path.lineTo(x - r, base);
    path.lineTo(x - r, spring);
    path.absarc(x, spring, r, Math.PI, 0, true);
    path.lineTo(x + r, base);
    for (const side of [-1, 1]) {
      const face = (side * depth) / 2;
      for (const jamb of [-1, 1]) {
        const block = new BoxGeometry(0.38, spring - base, 0.32);
        add(trim, block.translate(x + jamb * (r + 0.19), (spring + base) / 2, face), frame);
      }
      // Slightly proud keystone at the crown.
      const count = 17;
      for (let k = 0; k < count; k++) {
        const a = (k * Math.PI) / count,
          b = ((k + 1) * Math.PI) / count;
        const outer = r + (k === 8 ? 0.56 : 0.39);
        const stone = new Shape();
        stone.moveTo(r * Math.cos(a), r * Math.sin(a));
        stone.lineTo(outer * Math.cos(a), outer * Math.sin(a));
        stone.lineTo(outer * Math.cos(b), outer * Math.sin(b));
        stone.lineTo(r * Math.cos(b), r * Math.sin(b));
        stone.closePath();
        const part = new ExtrudeGeometry(stone, { depth: k === 8 ? 0.47 : 0.32, bevelEnabled: false });
        part.translate(x, spring, face - (k === 8 ? 0.235 : 0.16));
        add(trim, part, frame);
      }
    }
  }
  path.lineTo(width / 2, base);
  path.lineTo(width / 2, height);
  path.lineTo(-width / 2, height);
  path.closePath();
  const masonry = new ExtrudeGeometry(path, { depth, curveSegments: 18, bevelEnabled: false });
  masonry.translate(0, 0, -depth / 2);
  const uv = masonry.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 2.2, uv.getY(k) / 2.2);
  add(body, masonry, frame);
}

// Split the older continuous wall mesh at each gate rather than hiding
// the wall behind the arch. Works for either direction and arbitrary yaw.
export function wallRuns(start, end, clearances, build) {
  const length = start.distanceTo(end);
  const direction = new Vector3().subVectors(end, start).normalize();
  const along = (t) => start.clone().addScaledVector(direction, t);
  const cuts = [];
  for (const [center, radius] of clearances) {
    const offset = new Vector3().subVectors(center, start);
    const s = offset.dot(direction);
    if (s <= 0 || s >= length || offset.addScaledVector(direction, -s).length() > 0.1) continue;
    cuts.push([s - radius, s + radius]);
  }
  let prev = 0;
  for (const [left, right] of cuts.sort((a, b) => a[0] - b[0])) {
    if (left > prev) build(along(prev), along(left));
    prev = Math.max(prev, right);
  }
  if (prev < length) build(along(prev), end.clone());
}

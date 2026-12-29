import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  InstancedMesh,
  CylinderGeometry,
  BoxGeometry,
} from 'three';

// Each slope has a separate parameterization. Reverse only the incorrect face.
function orient(surface, sign) {
  // At a pyramidal apex multiple vertices coincide. Discard collapsed
  // triangles so roundoff there does not flip adjacent normals.
  const src = surface.index.array,
    p = surface.attributes.position,
    keep = [];
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3();
  for (let i = 0; i < src.length; i += 3) {
    a.fromBufferAttribute(p, src[i]);
    b.fromBufferAttribute(p, src[i + 1]).sub(a);
    c.fromBufferAttribute(p, src[i + 2]).sub(a);
    if (b.cross(c).lengthSq() > 1e-12) keep.push(src[i], src[i + 1], src[i + 2]);
  }
  surface.setIndex(keep);
  surface.computeVertexNormals();
  const normals = surface.getAttribute('normal');
  let y = 0;
  for (let i = 0; i < normals.count; i++) y += normals.getY(i);
  if (y * sign < 0) {
    const idx = surface.index.array;
    for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    surface.computeVertexNormals();
  }
}

function strip(vertices, indices, uv) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Close the exposed thickness of curved eaves. The first row runs along the drip edge.
export function finishRoof(profile, options, matrix, add, trim) {
  const cols = options.nv ?? 10,
    rows = options.nu ?? 8;
  profile.top.forEach((top, side) => {
    const soffit = profile.under[side];
    orient(top, 1);
    orient(soffit, -1);
    const p = top.attributes.position,
      q = soffit.attributes.position;
    const front = side % 2 === 0,
      dir = side < 2 ? 1 : -1;
    const vertices = [],
      indices = [],
      uv = [];
    for (let j = 0; j <= cols; j++) {
      const i = (front ? dir < 0 : dir > 0) ? cols - j : j;
      for (const a of [p, q]) vertices.push(a.getX(i), a.getY(i), a.getZ(i));
      uv.push(j, 1, j, 0);
      if (j) {
        const k = 2 * j;
        indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
    }
    add(trim, strip(vertices, indices, uv), matrix);
    // Raised tile rolls follow the actual curved roof, tapering at the hips.
    if (options.a < 8 || options.b < 4 || rows < 6) return;
    const span = front ? options.a : options.b;
    const count = Math.min(78, Math.ceil((2 * span) / 0.52));
    const pos = [],
      faces = [],
      tex = [];
    const point = new Vector3(),
      tmp = new Vector3();
    for (let j = 1; j < count; j++) {
      const u = (cols * j) / count,
        base = Math.floor(u);
      let prev = -1;
      for (let row = 0; row <= rows; row++) {
        const offset = row * (cols + 1);
        const a = point.fromBufferAttribute(p, offset + base);
        const b = tmp.fromBufferAttribute(p, offset + base + 1);
        const width = Math.min(0.082, ((a.distanceTo(b) * cols) / count) * 0.22);
        if (width < 0.025) break;
        point.lerp(b, u - base);
        const start = pos.length / 3;
        for (let k = -1; k <= 1; k++) {
          const shift = k * width * (front ? dir : -dir);
          pos.push(
            point.x + (front ? shift : 0),
            point.y + (k ? -0.012 : width * 0.94),
            point.z + (front ? 0 : shift),
          );
          tex.push((k + 1) / 2, row);
        }
        if (prev >= 0)
          for (let k = 0; k < 2; k++) {
            const m = prev + k;
            faces.push(m, m + 1, m + 3, m + 1, m + 4, m + 3);
          }
        prev = start;
      }
    }
    if (faces.length) add(trim, strip(pos, faces, tex), matrix);
  });
}

// Use shared prototypes for column bases and two tiers of projecting bracket arms.
export function details(materials, stone) {
  return {
    baseDrum: [new CylinderGeometry(1, 1.17, 1, 12).translate(0, 0.5, 0), materials[stone]],
    bracket: [new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), materials.band],
    collar: [new CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0), materials.gold],
  };
}

export function columnLine({ frame, width, depth, height, base, bays, radius, back, ornate }, place) {
  const step = width / bays,
    foot = radius * 0.68;
  for (let i = 0; i <= bays; i++) {
    const x = -width / 2 + i * step;
    for (const side of back ? [1, -1] : [1]) {
      const z = side * (depth / 2 + radius * 1.06);
      const put = (type, y, w, h, d = w, dz = 0) =>
        place(type, frame, x, base + y, z + side * dz, w, h, d);
      put('baseDrum', 0, radius * 1.32, foot);
      put('col', foot, radius, height - foot);
      if (!ornate) continue;
      put('collar', height - radius * 0.55, radius * 1.06, radius * 0.19);
      put('bracket', height, 1.62 * radius, 0.7 * radius, 2.65 * radius, 0.4 * radius);
      put(
        'bracket',
        height + 0.7 * radius,
        Math.min(step * 0.76, 4.6 * radius),
        0.62 * radius,
        1.25 * radius,
        0.8 * radius,
      );
    }
  }
}

export function distribute(scene, prototypes, instances, terrain, flags) {
  const center = new Vector3();
  for (const [key, entries] of Object.entries(instances)) {
    const [geometry, material] = prototypes[key];
    geometry.computeBoundingBox();
    const groups = new Map();
    for (const entry of entries) {
      const [matrix, tint] = Array.isArray(entry) ? entry : [entry];
      center.setFromMatrixPosition(matrix);
      if (key !== 'field') terrain.include(geometry.boundingBox, matrix);
      const cell =
        entries.length < 3500 || Math.max(Math.abs(center.x), Math.abs(center.z)) > 920
          ? 'all'
          : [Math.floor(center.x / 620), Math.floor(center.z / 620)].join('/');
      if (!groups.has(cell)) groups.set(cell, []);
      groups.get(cell).push([matrix, tint ?? flags.tint?.(key)]);
    }
    for (const group of groups.values()) {
      const mesh = new InstancedMesh(geometry, material, group.length);
      mesh.name = key;
      group.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        if (tint != null) mesh.setColorAt(i, tint);
      });
      mesh.castShadow = !flags.unlit.includes(key);
      mesh.receiveShadow = !flags.unshaded.includes(key);
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
    delete instances[key];
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { createCity } from '../src/city.js';
import { viewFor, route } from '../src/navigation.js';
import { places, order, markers } from '../src/places.js';

// The tests run the real mesh generators. Canvas drawing is the only stub.
const gradient = { addColorStop() {} };
const context = new Proxy(
  {
    getImageData() {
      return { data: new Uint8ClampedArray(4) };
    },
    createLinearGradient() {
      return gradient;
    },
    createRadialGradient() {
      return gradient;
    },
    measureText() {
      return { width: 36 };
    },
  },
  { get: (obj, k) => obj[k] ?? (() => {}) },
);
const scene = new Scene();
const { terrain, hits } = createCity(scene, () => ({ getContext: () => context }));
const meshes = scene.children.filter((m) => m.isMesh && m.material.visible);
test('every rendered mesh has finite positions, normals, transforms and usable bounds', () => {
  let triangles = 0;
  for (const m of meshes) {
    assert.ok(m.material?.isMaterial, m.name);
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
    assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite), m.name);
    if (m.instanceMatrix) assert.ok(m.instanceMatrix.array.every(Number.isFinite), m.name);
    m.geometry.computeBoundingSphere();
    assert.ok(m.geometry.boundingSphere.radius > 0, m.name);
    triangles +=
      ((m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3) * (m.count || 1);
  }
  console.log({ batches: meshes.length, triangles, hotspots: hits.length });
  assert.ok(triangles > 100000);
  for (const key of ['baseDrum', 'bracket', 'collar', 'col'])
    assert.ok(
      meshes.find((m) => m.name === key),
      key,
    );
});
test('roof undersides consistently face inward', () => {
  const geom = meshes.find((m) => m.name === 'roofUnder').geometry;
  const normals = geom.attributes.normal;
  for (let i = 0; i < normals.count; i++) assert.ok(normals.getY(i) <= 0.001, 'misoriented soffit');
});
test('every hotspot, marker and menu item has a valid destination', () => {
  for (const key of [...hits.map((m) => m.userData.id), ...markers.map((m) => m[0]), ...order])
    assert.ok(Object.hasOwn(places, key), key);
  assert.deepEqual(Object.keys(places).sort(), [...order].sort());
});
for (const aspect of [16 / 9, 9 / 19.5])
  test(
    'all ' +
      order.length * (order.length - 1) +
      ' directed flights maintain clearance at aspect ' +
      aspect,
    () => {
      const p = new Vector3();
      for (const a of order)
        for (const b of order) {
          if (a === b) continue;
          const [from] = viewFor(places[a], aspect, terrain);
          const [to] = viewFor(places[b], aspect, terrain);
          const sample = route(from, to, terrain);
          assert.ok(sample(0, p).distanceTo(from) < 0.001);
          for (let i = 0; i <= 240; i++) {
            sample(i / 240, p);
            assert.ok(p.y >= terrain.floor(p.x, p.z) && Number.isFinite(p.y), a + ' to ' + b);
          }
          assert.ok(p.distanceTo(to) < 0.001);
        }
    },
  );

import { Raycaster } from 'three';
test('passages remain open in both directions on three lines through each gate', () => {
  const passages = [
    [0, 760, 0, 1, 13],
    [-80, -790, 0, 1, 13],
    [-745, 0, 1, 0, 13],
    [-745, -430, 1, 0, 13],
    [745, 0, 1, 0, 13],
    [745, -430, 1, 0, 13],
  ];
  // Exterior barbican exits. The north and three of the side gates turn 90 degrees.
  passages.push(
    [0, 800, 0, 1, 8],
    [-53, -813.25, 1, 0, 8],
    [-768.25, -403, 0, 1, 8],
    [-768.25, 27, 0, 1, 8],
    [768.25, -403, 0, 1, 8],
    [785, 0, 1, 0, 8],
  );
  const solid = meshes.filter((m) =>
    ['brick', 'red', 'cityWall', 'stone', 'terrace', 'marble', 'dark', 'wood', 'hbrick'].includes(
      m.name,
    ),
  );
  for (const [x, z, dx, dz, length] of passages) {
    for (const side of [-1, 1])
      for (const shift of [-1.38, 0, 1.38]) {
        const direction = new Vector3(dx * side, 0, dz * side);
        const origin = new Vector3(x + dz * shift, 2, z + dx * shift).addScaledVector(
          direction,
          -length / 2 - 0.25,
        );
        const hit = new Raycaster(origin, direction, 0, length + 0.5).intersectObjects(solid, false)[0];
        assert.ok(!hit, 'blocked ' + [x, z, shift, hit?.object.name, hit?.distance]);
      }
  }
});

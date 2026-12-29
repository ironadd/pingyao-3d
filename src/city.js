import { gatehouse, wallRuns } from './gates.js';
import {
  Vector3,
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  MeshStandardMaterial,
  DoubleSide,
  MeshBasicMaterial,
  Matrix4,
  Quaternion,
  Euler,
  BufferAttribute,
  BoxGeometry,
  PlaneGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  TubeGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  SphereGeometry,
  Shape,
  ShapeGeometry,
  Color,
  Mesh,
  Vector2,
  CircleGeometry,
  ConeGeometry,
  IcosahedronGeometry,
  Points,
  PointsMaterial,
  AdditiveBlending,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createHeightMap } from './navigation.js';
import { finishRoof, columnLine, details, distribute } from './architecture.js';
export function createCity(scene, createCanvas = () => document.createElement('canvas')) {
  const terrain = createHeightMap(),
    Vec = Vector3;
  let noiseSeed = 43217;
  const surfaceNoise = () => (noiseSeed = (noiseSeed * 16807) % 2147483647) / 2147483647;
  let seed = 1997120,
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function canvasTexture(r, e, t, n = true) {
    let i = createCanvas();
    ((i.width = r), (i.height = e), t(i.getContext('2d'), r, e));
    let s = new CanvasTexture(i);
    return (
      (s.wrapS = s.wrapT = RepeatWrapping),
      n && (s.colorSpace = SRGBColorSpace),
      (s.anisotropy = 4),
      s
    );
  }
  var addGrain = (r, e, t, n) => {
      let i = r.getImageData(0, 0, e, t);
      for (let s = 0; s < i.data.length; s += 4) {
        let a = (surfaceNoise() - 0.5) * n;
        ((i.data[s] += a), (i.data[s + 1] += a), (i.data[s + 2] += a));
      }
      r.putImageData(i, 0, 0);
    },
    tileTexture = (r) =>
      canvasTexture(64, 64, (e, t, n) => {
        let i = e.createLinearGradient(0, 0, t, 0);
        (r.forEach((s, a) => i.addColorStop(a / (r.length - 1), s)),
          (e.fillStyle = i),
          e.fillRect(0, 0, t, n),
          (e.fillStyle = 'rgba(0,0,0,.28)'),
          e.fillRect(0, n - 5, t, 5));
      }),
    greyTiles = tileTexture(['#2e3135', '#5c6168', '#868c94', '#6b7078', '#45494f', '#2a2c30']),
    yellowTiles = tileTexture(['#8d5f0e', '#d9a232', '#ffd86e', '#e2a834', '#a8730f', '#7d520b']),
    greenTiles = tileTexture(['#1f4a2a', '#4f9a5c', '#6fb879', '#3d8150', '#173a20']),
    blueTiles = tileTexture(['#123c55', '#2f84a8', '#5fb4d0', '#2a7396', '#0f3347']),
    brickTexture = canvasTexture(128, 128, (r, e, t) => {
      ((r.fillStyle = '#9a9184'), r.fillRect(0, 0, e, t));
      for (let n = 0; n < 16; n++)
        for (let i = 0; i < 5; i++) {
          let s = i * 28 + (n % 2) * 14 - 14,
            a = 52 + surfaceNoise() * 22;
          ((r.fillStyle = `hsl(32,${8 + surfaceNoise() * 8}%,${a * 0.62}%)`),
            r.fillRect(s + 1, n * 8 + 1, 26, 6.5));
        }
      addGrain(r, e, t, 16);
    }),
    pavingTexture = canvasTexture(256, 256, (r, e, t) => {
      ((r.fillStyle = '#a49b8c'),
        r.fillRect(0, 0, e, t),
        addGrain(r, e, t, 16),
        (r.strokeStyle = 'rgba(80,70,60,.32)'),
        (r.lineWidth = 1.5));
      for (let n = 0; n < 8; n++) {
        (r.beginPath(), r.moveTo(0, n * 32), r.lineTo(e, n * 32), r.stroke());
        for (let i = 0; i < 5; i++) {
          let s = i * 56 + (n % 2) * 28;
          (r.beginPath(), r.moveTo(s, n * 32), r.lineTo(s, n * 32 + 32), r.stroke());
        }
      }
    }),
    stoneTexture = canvasTexture(128, 128, (r, e, t) => {
      ((r.fillStyle = '#7b756c'),
        r.fillRect(0, 0, e, t),
        addGrain(r, e, t, 22),
        (r.strokeStyle = 'rgba(40,35,30,.4)'),
        (r.lineWidth = 1));
      for (let n = 0; n < 8; n++) {
        (r.beginPath(), r.moveTo(0, n * 16), r.lineTo(e, n * 16), r.stroke());
        for (let i = 0; i < 5; i++) {
          let s = i * 30 + (n % 2) * 15;
          (r.beginPath(), r.moveTo(s, n * 16), r.lineTo(s, n * 16 + 16), r.stroke());
        }
      }
    }),
    screenTexture = canvasTexture(128, 128, (r, e, t) => {
      ((r.fillStyle = '#4a2117'), r.fillRect(0, 0, e, t));
      for (let n = 0; n < 2; n++) {
        let i = 8 + n * 58,
          s = 54;
        ((r.fillStyle = '#7e3524'),
          r.fillRect(i, 6, s, t - 10),
          (r.fillStyle = '#e8d6ad'),
          r.fillRect(i + 5, 11, s - 10, 68),
          (r.strokeStyle = '#6a2c1c'),
          (r.lineWidth = 2));
        for (let a = 1; a < 6; a++)
          (r.beginPath(),
            r.moveTo(i + 5 + (a * (s - 10)) / 6, 11),
            r.lineTo(i + 5 + (a * (s - 10)) / 6, 79),
            r.stroke());
        for (let a = 1; a < 7; a++)
          (r.beginPath(),
            r.moveTo(i + 5, 11 + (a * 68) / 7),
            r.lineTo(i + s - 5, 11 + (a * 68) / 7),
            r.stroke());
        ((r.strokeStyle = '#c9a25a'), (r.lineWidth = 1.5), r.strokeRect(i + 6, 88, s - 12, 28));
      }
    }),
    doorTexture = canvasTexture(128, 128, (r, e, t) => {
      ((r.fillStyle = '#000'), r.fillRect(0, 0, e, t), (r.fillStyle = '#ffb35c'));
      for (let n = 0; n < 2; n++) r.fillRect(13 + n * 58, 11, 44, 68);
    }),
    paintTexture = canvasTexture(128, 32, (r, e, t) => {
      ((r.fillStyle = '#25485a'),
        r.fillRect(0, 0, e, t),
        (r.fillStyle = '#2f6b55'),
        r.fillRect(0, 0, e, 13));
      for (let n = 0; n < 4; n++)
        ((r.fillStyle = n % 2 ? '#2e5f8a' : '#357a5c'), r.fillRect(n * 32 + 4, 14, 24, 14));
      ((r.fillStyle = '#caa055'), r.fillRect(0, 12, e, 2), r.fillRect(0, 29, e, 3));
    }),
    storefrontTexture = canvasTexture(256, 128, (r, e, t) => {
      ((r.fillStyle = '#3e2016'), r.fillRect(0, 0, e, t));
      for (let n = 0; n < 4; n++) {
        let i = 6 + n * 62;
        ((r.fillStyle = '#e6d2a6'),
          r.fillRect(i, 8, 54, 46),
          (r.strokeStyle = '#5a2a1a'),
          (r.lineWidth = 2.2));
        for (let s = 1; s < 6; s++)
          (r.beginPath(), r.moveTo(i + s * 9, 8), r.lineTo(i + s * 9, 54), r.stroke());
        for (let s = 1; s < 5; s++)
          (r.beginPath(), r.moveTo(i, 8 + s * 9.2), r.lineTo(i + 54, 8 + s * 9.2), r.stroke());
      }
      ((r.fillStyle = '#6b2a1a'), r.fillRect(0, 58, e, 8));
      for (let n = 0; n < 4; n++) {
        let i = 6 + n * 62;
        if (n === 1 || n === 2)
          ((r.fillStyle = '#24160f'),
            r.fillRect(i, 70, 54, 58),
            (r.fillStyle = '#5a3a24'),
            r.fillRect(i + 6, 100, 42, 10));
        else {
          ((r.fillStyle = '#7a3a24'),
            r.fillRect(i, 70, 54, 58),
            (r.strokeStyle = '#4a2014'),
            (r.lineWidth = 2));
          for (let s = 1; s < 6; s++)
            (r.beginPath(), r.moveTo(i + s * 9, 70), r.lineTo(i + s * 9, 128), r.stroke());
        }
      }
    }),
    shopTexture = canvasTexture(256, 128, (r, e, t) => {
      ((r.fillStyle = '#000'), r.fillRect(0, 0, e, t));
      for (let n = 0; n < 4; n++) {
        let i = 6 + n * 62;
        ((r.fillStyle = '#ffae55'),
          r.fillRect(i, 8, 54, 46),
          (n === 1 || n === 2) && ((r.fillStyle = '#c86a2a'), r.fillRect(i, 70, 54, 58)));
      }
    }),
    signNames = [
      '日升昌记',
      '协同庆',
      '蔚泰厚',
      '百川通',
      '天成亨',
      '平遥牛肉',
      '推光漆器',
      '老陈醋',
      '晋商客栈',
      '茶庄',
      '绸缎庄',
      '当铺',
      '药铺',
      '酒坊',
      '面馆',
      '钱庄',
      '布庄',
      '银楼',
      '杂货',
      '古玩',
      '书局',
      '镖局',
      '糕点',
      '油坊',
      '碗托',
      '剪纸',
      '布鞋',
      '客栈',
      '食府',
      '茶楼',
      '金井古跡',
      '古陶胜境',
    ],
    signTexture = canvasTexture(1024, 512, (r) => {
      signNames.forEach((e, t) => {
        let n = t % 4,
          i = t >> 2,
          s = n * 256,
          a = i * 64,
          o = t >= 30;
        ((r.fillStyle = o ? '#1d3f6e' : t % 3 === 1 ? '#5a1a12' : '#1c1612'),
          r.fillRect(s, a, 256, 64),
          (r.strokeStyle = '#c9a050'),
          (r.lineWidth = 4),
          r.strokeRect(s + 5, a + 5, 246, 54),
          (r.fillStyle = '#f1c862'),
          (r.textAlign = 'center'),
          (r.textBaseline = 'middle'),
          (r.font =
            'bold 38px "KaiTi","STKaiti","Kaiti SC","Noto Serif CJK SC","Noto Sans CJK SC",serif'));
        let l = e.length,
          c = Math.min(54, 200 / l);
        for (let h = 0; h < l; h++) r.fillText(e[h], s + 128 + (h - (l - 1) / 2) * c, a + 34);
      });
    }),
    glowTexture = canvasTexture(64, 64, (r, e, t) => {
      let n = r.createRadialGradient(32, 32, 0, 32, 32, 32);
      (n.addColorStop(0, 'rgba(255,220,160,1)'),
        n.addColorStop(0.25, 'rgba(255,150,60,.55)'),
        n.addColorStop(1, 'rgba(255,90,20,0)'),
        (r.fillStyle = n),
        r.fillRect(0, 0, e, t));
    }),
    standard = (r) =>
      new MeshStandardMaterial(
        Object.assign(
          {
            roughness: 0.85,
            metalness: 0,
            envMapIntensity: 0.45,
          },
          r,
        ),
      ),
    materials = {
      roofGrey: standard({
        map: greyTiles,
        roughness: 0.7,
        side: DoubleSide,
      }),
      roofY: standard({
        map: yellowTiles,
        roughness: 0.42,
        metalness: 0.05,
        side: DoubleSide,
        envMapIntensity: 0.9,
      }),
      roofG: standard({
        map: greenTiles,
        roughness: 0.42,
        metalness: 0.05,
        side: DoubleSide,
        envMapIntensity: 0.9,
      }),
      roofB: standard({
        map: blueTiles,
        roughness: 0.42,
        metalness: 0.05,
        side: DoubleSide,
        envMapIntensity: 0.9,
      }),
      roofUnder: standard({
        color: 3817276,
        roughness: 0.9,
        side: DoubleSide,
      }),
      ridge: standard({
        color: 14261803,
        roughness: 0.4,
        metalness: 0.05,
      }),
      ridgeGrey: standard({
        color: 3882563,
        roughness: 0.8,
      }),
      gable: standard({
        color: 7223846,
        roughness: 0.8,
        side: DoubleSide,
      }),
      gableGrey: standard({
        color: 9077624,
        roughness: 0.9,
        side: DoubleSide,
      }),
      wood: standard({
        color: 8009254,
        roughness: 0.8,
      }),
      col: standard({
        color: 7022104,
        roughness: 0.6,
      }),
      door: standard({
        map: screenTexture,
        roughness: 0.7,
      }),
      band: standard({
        map: paintTexture,
        roughness: 0.8,
      }),
      stone: standard({
        color: 11840928,
        roughness: 0.9,
      }),
      pave: standard({
        map: pavingTexture,
        roughness: 0.95,
      }),
      road: standard({
        map: stoneTexture,
        roughness: 1,
      }),
      roadOut: standard({
        color: 10127980,
        roughness: 1,
      }),
      brick: standard({
        map: brickTexture,
        roughness: 0.95,
      }),
      hbrick: standard({
        color: 10327948,
        roughness: 0.95,
      }),
      earth: standard({
        color: 11706492,
        roughness: 1,
      }),
      grass: standard({
        color: 8227920,
        roughness: 1,
      }),
      hill: standard({
        color: 9210468,
        roughness: 1,
        flatShading: true,
        envMapIntensity: 0.25,
      }),
      water: standard({
        color: 4616314,
        roughness: 0.12,
        metalness: 0.1,
        envMapIntensity: 1.2,
      }),
      gold: standard({
        color: 15777621,
        roughness: 0.25,
        metalness: 0.85,
      }),
      dark: standard({
        color: 1708558,
        roughness: 1,
      }),
      shopFront: standard({
        map: storefrontTexture,
        roughness: 0.8,
      }),
      sign: standard({
        map: signTexture,
        roughness: 0.5,
      }),
      redDoor: standard({
        color: 9315352,
        roughness: 0.6,
      }),
      trunk: standard({
        color: 5914672,
        roughness: 1,
      }),
      leaf: standard({
        color: 16777215,
        roughness: 0.95,
        flatShading: true,
        envMapIntensity: 0.25,
      }),
      inst: standard({
        color: 16777215,
        roughness: 0.92,
      }),
      instRoof: standard({
        map: canvasTexture(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#e1e5ea';
          ctx.fillRect(0, 0, w, h);
          for (let x = 0; x < w; x += 16) {
            ctx.fillStyle = '#9fa4ac';
            ctx.fillRect(x, 0, 3, h);
            ctx.fillStyle = '#fff';
            ctx.fillRect(x + 3, 0, 3, h);
          }
          for (let y = 0; y < h; y += 32) {
            ctx.fillStyle = 'rgba(55,54,49,.35)';
            ctx.fillRect(0, y, w, 2);
          }
        }),
        color: 16777215,
        roughness: 0.8,
        flatShading: true,
      }),
      lantern: standard({
        color: 13116954,
        roughness: 0.5,
        emissive: 16723984,
        emissiveIntensity: 0.25,
      }),
    },
    pickMaterial = new MeshBasicMaterial({
      visible: false,
    }),
    pieces = {},
    instances = {},
    transform = (r = 0, e = 0, t = 0, n = 0, i = 1, s = 1, a = 1) =>
      new Matrix4().compose(
        new Vec(r, e, t),
        new Quaternion().setFromEuler(new Euler(0, n, 0)),
        new Vec(i, s, a),
      ),
    compose = (r, e) => new Matrix4().multiplyMatrices(r, e),
    identityFrame = new Matrix4();
  function addGeometry(r, e, t) {
    if (t) e.applyMatrix4(t);
    e.computeBoundingBox();
    terrain.include(e.boundingBox);
    if (e.index) e = e.toNonIndexed();
    for (let n of Object.keys(e.attributes))
      ['position', 'normal', 'uv'].includes(n) || e.deleteAttribute(n);
    (e.attributes.uv ||
      e.setAttribute('uv', new BufferAttribute(new Float32Array(e.attributes.position.count * 2), 2)),
      e.attributes.normal || e.computeVertexNormals(),
      (pieces[r] || (pieces[r] = [])).push(e));
  }
  var instance = (r, e, t) => (instances[r] || (instances[r] = [])).push([e, t]);
  function tileUV(r, e, t, n, i) {
    let s = r.attributes.uv,
      a = [n, n, e, e, e, e],
      o = [t, t, n, n, t, t];
    for (let l = 0; l < 24; l++) s.setXY(l, (s.getX(l) * a[l >> 2]) / i, (s.getY(l) * o[l >> 2]) / i);
  }
  function box(r, e, t, n, i, s, a, o, l = 0) {
    let c = new BoxGeometry(s, a, o);
    (l && tileUV(c, s, a, o, l), c.translate(t, n + a / 2, i), addGeometry(r, c, e));
  }
  function beam(r, e, t, n, i, s, a = 0) {
    let o = new Vec().subVectors(n, t),
      l = o.length();
    if (l < 0.001) return;
    let c = o.divideScalar(l),
      h = new Vec().crossVectors(c, new Vec(0, 1, 0)).normalize(),
      u = new Vec().crossVectors(h, c),
      d = new Matrix4().makeBasis(c, u, h);
    d.setPosition(
      t
        .clone()
        .add(n)
        .multiplyScalar(0.5)
        .addScaledVector(u, i / 2),
    );
    let p = new BoxGeometry(l, i, s);
    (a && tileUV(p, l, i, s, a), addGeometry(r, p, compose(e, d)));
  }
  function facade(r, e, t, n, i, s, a = 'door') {
    let o = new PlaneGeometry(e, t),
      l = o.attributes.uv;
    for (let c = 0; c < l.count; c++) l.setX(c, l.getX(c) * s);
    (o.translate(0, n + t / 2, i), addGeometry(a, o, r));
  }
  function sign(r, e, t, n, i, s, a) {
    let o = new PlaneGeometry(i, s),
      l = o.attributes.uv,
      c = a % 4,
      h = a >> 2;
    for (let u = 0; u < l.count; u++) l.setXY(u, (c + l.getX(u)) / 4, 1 - (h + 1) / 8 + l.getY(u) / 8);
    (o.translate(e, t, n), addGeometry('sign', o, r));
  }
  function balustrade(r, e, t, n = 1.1, i = 0.7, s = 2.2, a = 'stone') {
    let o = e.length,
      l = t ? o : o - 1;
    for (let c = 0; c < l; c++) {
      let h = e[c],
        u = e[(c + 1) % o],
        d = Math.max(1, Math.round(h.distanceTo(u) / s));
      beam(a, r, h, u, i, 0.18);
      for (let p = 0; p <= d; p++) {
        let m = h.clone().lerp(u, p / d);
        instance('post', compose(r, transform(m.x, m.y, m.z, 0, 1, n, 1)));
      }
    }
  }
  function roofProfile(r) {
    let e = r.a,
      t = r.b,
      n = r.H,
      i = r.p ?? 1.6,
      s = r.lift ?? t * 0.12,
      a = r.k ?? 1,
      o = r.sg ?? t,
      l = r.sMax ?? t,
      c = r.thick ?? Math.max(0.25, t * 0.035),
      h = r.nu ?? 8,
      u = r.nv ?? 10,
      d = (D, I, B) => {
        let H = Math.min(1, D / l),
          z = Math.min(1, Math.abs(I) / e),
          W = Math.min(1, Math.abs(B) / t);
        return n * Math.pow(H, i) + s * Math.pow(z * W, 4) * (1 - H) * (1 - H);
      },
      p = [],
      m = [],
      _ = [],
      g = [],
      f = (D, I) => {
        let B = [],
          H = [],
          z = [],
          W = [];
        for (let k = 0; k <= h; k++) {
          let G = (I * k) / h;
          for (let X = 0; X <= u; X++) {
            let ie = -1 + (2 * X) / u,
              [re, ue, xe] = D(G, ie),
              ee = d(G, re, ue);
            (B.push(re, ee, ue), H.push(re, ee - c, ue), z.push(xe, G));
          }
        }
        for (let k = 0; k < h; k++)
          for (let G = 0; G < u; G++) {
            let X = k * (u + 1) + G;
            W.push(X, X + u + 1, X + 1, X + 1, X + u + 1, X + u + 2);
          }
        for (let [k, G] of [
          [B, p],
          [H, m],
        ]) {
          let X = new BufferGeometry();
          (X.setAttribute('position', new Float32BufferAttribute(k, 3)),
            X.setAttribute('uv', new Float32BufferAttribute(z, 2)),
            X.setIndex(W),
            X.computeVertexNormals(),
            G.push(X));
        }
      },
      v = Math.min(o, l);
    for (let D of [1, -1])
      (f((I, B) => {
        let H = e - Math.min(I, o) * a;
        return [B * H, D * (t - I), B * H];
      }, l),
        f((I, B) => {
          let H = t - I;
          return [D * (e - I * a), B * H, B * H];
        }, v));
    if (o < l - 1e-6)
      for (let D of [1, -1]) {
        let I = D * (e - o * a) * 0.995,
          B = [],
          H = 6;
        for (let G = 0; G <= H; G++) {
          let X = o + ((l - o) * G) / H;
          B.push([t - X, d(X, I, t - X)]);
        }
        for (let G = H - 1; G >= 0; G--) {
          let X = o + ((l - o) * G) / H;
          B.push([-(t - X), d(X, I, t - X)]);
        }
        let z = d(o, I, t - o) - c,
          W = [];
        for (let G = 0; G < B.length - 1; G++)
          W.push(I, z, 0, I, B[G][1] - c * 0.5, B[G][0], I, B[G + 1][1] - c * 0.5, B[G + 1][0]);
        let k = new BufferGeometry();
        (k.setAttribute('position', new Float32BufferAttribute(W, 3)),
          k.computeVertexNormals(),
          _.push(k));
      }
    let y = r.R ?? Math.max(0.14, t * 0.03),
      x = (D) => g.push(new TubeGeometry(new CatmullRomCurve3(D), 8, y, 4, false));
    for (let D of [1, -1])
      for (let I of [1, -1]) {
        let B = [];
        for (let z = 0; z <= 5; z++) {
          let W = (v * z) / 5,
            k = D * (e - W * a),
            G = I * (t - W);
          B.push(new Vec(k, d(W, k, G) + y * 0.6, G));
        }
        if ((x(B), o < l - 1e-6)) {
          let z = D * (e - o * a),
            W = [];
          for (let k = 0; k <= 5; k++) {
            let G = o + ((l - o) * k) / 5,
              X = I * (t - G);
            W.push(new Vec(z, d(G, z, X) + y * 0.6, X));
          }
          x(W);
        }
      }
    let T = l >= t - 1e-6,
      E = d(l, 0, t - l),
      A = e - Math.min(o, l) * a;
    if (T && A > 0.05) {
      g.push(new BoxGeometry(2 * A + y * 2, y * 3.4, y * 2.4).translate(0, E + y * 1.2, 0));
      for (let D of [1, -1])
        g.push(new BoxGeometry(y * 2.4, y * 7, y * 4).translate(D * (A + y * 0.4), E + y * 3.2, 0));
    }
    return {
      top: p,
      under: m,
      gable: _,
      ridge: g,
      topY: E + (T ? y * 2.9 : 0),
    };
  }
  function tiledRoof(r, e, t, n = 'roofGrey') {
    let i = roofProfile(e),
      s = compose(r, transform(0, t, 0)),
      a = n === 'roofGrey';
    if (e.inlay) {
      inlay(i.top[0], s, e.nu, e.nv, false);
      inlay(i.top[2], s, e.nu, e.nv, true);
    }
    finishRoof(i, e, s, addGeometry, a ? 'ridgeGrey' : 'ridge');
    return (
      i.top.forEach((o) => addGeometry(n, o, s)),
      i.under.forEach((o) => addGeometry('roofUnder', o, s)),
      i.gable.forEach((o) => addGeometry(a ? 'gableGrey' : 'gable', o, s)),
      i.ridge.forEach((o) => addGeometry(e.ridgeKey || (a ? 'ridgeGrey' : 'ridge'), o, s)),
      t + i.topY
    );
  }
  function finial(r, e, t, n = 'gold') {
    (addGeometry(n, new CylinderGeometry(t * 0.35, t * 0.6, t * 1.2, 8).translate(0, e + t * 0.4, 0), r),
      addGeometry(n, new SphereGeometry(t * 0.7, 10, 8).translate(0, e + t * 1.5, 0), r));
  }
  function hall(r, e) {
    let t = e.w,
      n = e.d,
      i = e.h,
      s = e.roof || 'xs',
      a = e.bays || Math.max(3, Math.round(t / 4) | 1),
      o = e.ov ?? Math.max(1.2, Math.min(n * 0.2, 3.5)),
      l = e.det ?? 1,
      c = l ? 7 : 4,
      h = l ? 9 : 5,
      u = e.roofMat || 'roofGrey',
      d = 0;
    if (
      (e.base && (box(e.baseMat || 'stone', r, 0, 0, 0, t + o * 1.5, e.base, n + o * 1.5), (d = e.base)),
      box(e.wall || 'wood', r, 0, d, 0, t, i, n),
      facade(r, t * 0.97, i * 0.84, d, n / 2 + 0.05, a),
      e.back !== false &&
        facade(compose(r, transform(0, 0, 0, Math.PI)), t * 0.97, i * 0.84, d, n / 2 + 0.05, a),
      e.cols !== false)
    ) {
      columnLine(
        {
          frame: r,
          width: t,
          depth: n,
          height: i,
          base: d,
          bays: a,
          radius: Math.max(0.2, i * 0.045),
          back: e.back !== false,
          ornate: l > 0,
        },
        (key, frame, x, y, z, w, h, depth) =>
          instance(key, compose(frame, transform(x, y, z, 0, w, h, depth))),
      );
    }
    let p = Math.max(0.4, i * 0.14);
    box('band', r, 0, d + i, 0, t + 0.4, p, n + 0.4, 3);
    let m = d + i + p,
      _ = t / 2 + o,
      g = n / 2 + o;
    if (e.dbl) {
      let v = Math.max(1, Math.min(n * 0.14, 3)),
        y = o + v,
        x = y * 0.5,
        T = m - 0.3;
      tiledRoof(
        r,
        {
          a: _,
          b: g,
          H: x,
          sMax: y,
          lift: g * 0.07,
          nu: Math.max(3, c - 3),
          nv: h,
        },
        T,
        e.eaveMat || u,
      );
      let E = t - 2 * v,
        A = n - 2 * v,
        D = e.uh ?? i * 0.45,
        I = T + x - 0.2;
      (box(e.wall || 'wood', r, 0, I, 0, E, D, A),
        facade(r, E * 0.97, D * 0.8, I, A / 2 + 0.05, Math.max(3, a - 2)),
        facade(
          compose(r, transform(0, 0, 0, Math.PI)),
          E * 0.97,
          D * 0.8,
          I,
          A / 2 + 0.05,
          Math.max(3, a - 2),
        ),
        box('band', r, 0, I + D, 0, E + 0.4, p, A + 0.4, 3),
        (m = I + D + p),
        (_ = E / 2 + o),
        (g = A / 2 + o));
    }
    let f;
    if (s === 'cj') {
      let v = Math.max(_, g);
      ((f = tiledRoof(
        r,
        {
          a: v,
          b: v,
          H: v * 0.8,
          nu: c,
          nv: h,
          lift: v * 0.12,
        },
        m - 0.3,
        u,
      )),
        finial(r, f, Math.max(0.5, v * 0.08), u === 'roofGrey' ? 'ridgeGrey' : 'gold'));
    } else if (s === 'xs')
      f = tiledRoof(
        r,
        {
          a: _,
          b: g,
          H: g * 0.66,
          k: 1,
          sg: g * 0.42,
          nu: c,
          nv: h,
        },
        m - 0.3,
        u,
      );
    else if (s === 'yg')
      f = tiledRoof(
        r,
        {
          a: _,
          b: g,
          H: g * 0.6,
          k: 0,
          sg: g,
          nu: c,
          nv: h,
          lift: g * 0.05,
        },
        m - 0.3,
        u,
      );
    else {
      let v = Math.max(_ - g, _ * 0.42);
      f = tiledRoof(
        r,
        {
          a: _,
          b: g,
          H: g * 0.62,
          k: (_ - v) / g,
          nu: c,
          nv: h,
        },
        m - 0.3,
        u,
      );
    }
    return f;
  }
  var gateFrame = (r, e) => transform(r.x, 0, r.z, Math.atan2(e.x, e.z));
  function wall(r, e, t, n, i = 4.5, s = 0.8) {
    let a = new Vec(r, 0, e),
      o = new Vec(t, 0, n),
      l = new Vec().subVectors(o, a).normalize();
    (beam('hbrick', identityFrame, a, o, i, s),
      beam(
        'ridgeGrey',
        identityFrame,
        a.clone().addScaledVector(l, -0.3).setY(i),
        o.clone().addScaledVector(l, 0.3).setY(i),
        0.35,
        s + 0.7,
      ));
  }
  function gateWall(r, e, t, n, i = 8) {
    let s = (r + t) / 2;
    (wall(r, e, t, e),
      wall(r, e, r, n),
      wall(t, e, t, n),
      wall(r, n, s - i / 2, n),
      wall(s + i / 2, n, t, n));
  }
  function tree(r, e, t = 1, n = 0, i = 0) {
    (instance('trunk', transform(r, n, e, 0, t, t * 2.6, t)),
      i === 1
        ? instance(
            'cone',
            transform(r, n + t * 1.6, e, random() * 6, t * 2.2, t * 6.5, t * 2.2),
            hsl(0.27 + random() * 0.06, 0.32 + random() * 0.15, 0.2 + random() * 0.06),
          )
        : instance(
            'leaf',
            transform(r, n + t * 3.6, e, random() * 6, t * 2.8, t * 2.4, t * 2.8),
            hsl(0.2 + random() * 0.1, 0.3 + random() * 0.2, 0.3 + random() * 0.1),
          ));
  }
  var hsl = (r, e, t) => new Color().setHSL(r, e, t, SRGBColorSpace),
    glowPositions = [];
  function hangLantern(r, e, t, n, i = 1) {
    let s = new Vec(e, t, n).applyMatrix4(r);
    instance('lantern', transform(s.x, s.y, s.z, 0, i, i, i));
    for (const sign of [-1, 1])
      instance('lampCap', transform(s.x, s.y + sign * 0.45 * i, s.z, 0, i, i, i));
    instance('tassel', transform(s.x, s.y - 0.64 * i, s.z, 0, i, i, i));
    glowPositions.push(s.x, s.y, s.z);
  }
  var wallTint = () => hsl(0.08 + random() * 0.03, 0.07 + random() * 0.06, 0.44 + random() * 0.1),
    tileTint = () => hsl(0.58, 0.04 + random() * 0.04, 0.3 + random() * 0.07),
    hits = [];
  function hotspot(r, e, t, n, i, s, a, o = 0) {
    let l = new Mesh(new BoxGeometry(i, s, a), pickMaterial);
    (l.position.set(e, t, n),
      (l.rotation.y = o),
      (l.userData.id = r),
      l.updateMatrixWorld(),
      hits.push(l),
      scene.add(l));
  }
  var wallHeight = 12,
    wallDepth = 11,
    wallPath = [
      [-745, -790],
      [745, -790],
      [745, 700],
      [600, 735],
      [420, 712],
      [220, 745],
      [40, 760],
      [-40, 760],
      [-200, 748],
      [-380, 705],
      [-560, 722],
      [-745, 692],
    ].map(([r, e]) => new Vec(r, 0, e)),
    southernEdge = wallPath
      .slice(2)
      .map((r) => [r.x, r.z])
      .sort((r, e) => r[0] - e[0]);
  function southBoundary(r) {
    for (let e = 0; e < southernEdge.length - 1; e++) {
      let [t, n] = southernEdge[e],
        [i, s] = southernEdge[e + 1];
      if (r >= t && r <= i) return n + ((s - n) * (r - t)) / (i - t);
    }
    return 692;
  }
  var gates = [
      {
        id: 'yingxun',
        name: '迎薰门',
        p: new Vec(0, 0, 760),
        n: new Vec(0, 0, 1),
        open: new Vec(0, 0, 1),
      },
      {
        id: 'gongji',
        name: '拱极门',
        p: new Vec(-80, 0, -790),
        n: new Vec(0, 0, -1),
        open: new Vec(1, 0, 0),
      },
      {
        id: 'upperWest',
        name: '上西门',
        p: new Vec(-745, 0, -430),
        n: new Vec(-1, 0, 0),
        open: new Vec(0, 0, 1),
      },
      {
        id: 'wengcheng',
        name: '下西门',
        p: new Vec(-745, 0, 0),
        n: new Vec(-1, 0, 0),
        open: new Vec(0, 0, 1),
      },
      {
        id: 'upperEast',
        name: '上东门',
        p: new Vec(745, 0, -430),
        n: new Vec(1, 0, 0),
        open: new Vec(0, 0, 1),
      },
      {
        id: 'lowerEast',
        name: '下东门',
        p: new Vec(745, 0, 0),
        n: new Vec(1, 0, 0),
        open: new Vec(1, 0, 0),
      },
    ],
    roads = [
      [-6, 0, 6, 760, 1],
      [-745, -6, 6, 6, 1],
      [-6, -6, 745, 6, 1],
      [-86, -790, -74, 0, 1],
      [-745, -434, 745, -426, 0],
      [-404, -790, -396, 760, 0],
      [376, -790, 384, 760, 0],
      [-745, 326, 745, 334, 0],
      [-745, 556, 0, 564, 0],
      [196, 0, 204, 760, 0],
      [-80, -214, 745, -206, 0],
      [-604, -430, -596, 760, 0],
      [-80, -604, 380, -596, 0],
    ],
    reserved = [],
    exclusions = [
      [-19, 6, 19, 760],
      [-320, -19, 320, 19],
      [-92, -320, -68, -6],
    ];
  function buildCity() {
    addGeometry('earth', new PlaneGeometry(3e4, 3e4).rotateX(-Math.PI / 2).translate(0, -0.5, 0));
    {
      let n = new Shape(wallPath.map((a) => new Vector2(a.x, -a.z))),
        i = new ShapeGeometry(n);
      i.rotateX(-Math.PI / 2);
      let s = i.attributes.uv;
      for (let a = 0; a < s.count; a++) s.setXY(a, s.getX(a) / 12, s.getY(a) / 12);
      addGeometry('pave', i);
    }
    for (let [n, i, s, a, o] of roads) {
      let l = new PlaneGeometry(s - n, a - i),
        c = l.attributes.uv;
      for (let h = 0; h < c.count; h++) c.setXY(h, (c.getX(h) * (s - n)) / 6, (c.getY(h) * (a - i)) / 6);
      (l.rotateX(-Math.PI / 2),
        l.translate((n + s) / 2, o ? 0.16 : 0.12, (i + a) / 2),
        addGeometry('road', l));
    }
    let r = wallPath.length,
      e = new Vec(0, 0, -15),
      t = (n) => gates.some((i) => i.p.distanceTo(n) < 13);
    for (let n = 0; n < r; n++) {
      let i = wallPath[n],
        s = wallPath[(n + 1) % r],
        a = new Vec().subVectors(s, i).normalize(),
        o = new Vec(a.z, 0, -a.x);
      (o.dot(i.clone().add(s).multiplyScalar(0.5).sub(e)) < 0 && o.negate(),
        buildRampart(i, s, o, wallHeight, wallDepth, t),
        wallHotspot('wall', i, s, wallHeight + 3, wallDepth + 4));
    }
    for (let n of [0, 1, 2, 11]) {
      let i = wallPath[n];
      (box('brick', identityFrame, i.x, -0.5, i.z, 18, wallHeight + 0.5, 18, 2),
        hall(transform(i.x, wallHeight, i.z, Math.atan2(i.x, i.z)), {
          w: 8,
          d: 8,
          h: 3.6,
          roof: 'xs',
          bays: 3,
          dbl: true,
          uh: 2.2,
          base: 0.4,
        }));
    }
    {
      let n = [],
        i = 0;
      for (let c = 0; c < r; c++) {
        let h = wallPath[c],
          u = wallPath[(c + 1) % r],
          d = h.distanceTo(u);
        (n.push({
          p1: h,
          p2: u,
          L: d,
          s0: i,
        }),
          (i += d));
      }
      let s = (c) => {
          let h = n.find((_) => c >= _.s0 && c < _.s0 + _.L) || n[n.length - 1],
            u = (c - h.s0) / h.L,
            d = h.p1.clone().lerp(h.p2, u),
            p = new Vec().subVectors(h.p2, h.p1).normalize(),
            m = new Vec(p.z, 0, -p.x);
          return (
            m.dot(d.clone().sub(e)) < 0 && m.negate(),
            {
              p: d,
              n: m,
            }
          );
        },
        a = (c) => {
          let { p: h } = s(c);
          return (
            gates.some((u) => u.p.distanceTo(h) < 52) ||
            [0, 1, 2, 11].some((u) => wallPath[u].distanceTo(h) < 40) ||
            h.distanceTo(new Vec(694, 0, 712)) < 30 ||
            h.distanceTo(new Vec(745, 0, -215)) < 30
          );
        },
        o = [];
      for (let c = 0; c < i; c += 2) a(c) || o.push(c);
      let l = o.length / 72;
      for (let c = 0; c < 72; c++) {
        let h = o[Math.floor((c + 0.5) * l)],
          { p: u, n: d } = s(h);
        watchTower(u, d);
      }
    }
    for (let n of gates) buildGate(n);
    {
      let n = new Vec(694, 0, 712),
        i = gateFrame(n, new Vec(0.23, 0, 0.97));
      (box('brick', i, 0, -0.5, 0, 16, wallHeight + 2.5, 16, 2),
        hall(compose(i, transform(0, wallHeight + 2, 0)), {
          w: 7,
          d: 7,
          h: 3.4,
          roof: 'cj',
          dbl: true,
          uh: 2.8,
          bays: 3,
          base: 0.4,
          roofMat: 'roofG',
          eaveMat: 'roofG',
        }),
        hotspot('kuixing', n.x, wallHeight + 8, n.z, 18, 22, 18));
    }
    (box('brick', identityFrame, 757, -0.5, -215, 24, wallHeight + 0.4, 40, 2),
      hotspot('wall', 757, 8, -215, 26, 16, 42),
      buildMoat(60, 76),
      buildMarketTower(0, 150),
      buildBank(-136, -6),
      buildCountyOffice(-260, 322),
      buildCityGodTemple(260, 322),
      buildConfucianTemple(430, 648),
      buildQingxuTemple(480, -6),
      shopRows(),
      cityBlocks(),
      populateEdges());
  }
  function buildRampart(r, e, t, n, i, s, cuts = gates.map((gate) => [gate.p, 17])) {
    let a = new Vec().subVectors(e, r).normalize(),
      o = r.clone().addScaledVector(a, -i / 2),
      l = e.clone().addScaledVector(a, i / 2);
    wallRuns(o, l, cuts, (a, b) =>
      beam('brick', identityFrame, a.setY(-0.5), b.setY(-0.5), n + 0.5, i, 2.2),
    );
    let c = t.clone().multiplyScalar(i / 2 - 0.35),
      h = t.clone().multiplyScalar(-(i / 2 - 0.25));
    (beam('brick', identityFrame, o.clone().add(c).setY(n), l.clone().add(c).setY(n), 1, 0.7, 2.2),
      beam('stone', identityFrame, o.clone().add(h).setY(n), l.clone().add(h).setY(n), 0.7, 0.5));
    let u = r.distanceTo(e),
      d = Math.floor(u / 2.05),
      p = Math.atan2(t.x, t.z);
    for (let m = 0; m < d; m++) {
      let _ = r
        .clone()
        .lerp(e, (m + 0.5) / d)
        .add(c);
      (s && s(_)) || instance('crenel', transform(_.x, n + 1, _.z, p));
    }
  }
  function wallHotspot(r, e, t, n, i) {
    let s = new Vec().subVectors(t, e),
      a = e.clone().add(t).multiplyScalar(0.5);
    hotspot(r, a.x, n / 2, a.z, s.length(), n, i, -Math.atan2(s.z, s.x));
  }
  function watchTower(r, e) {
    let t = gateFrame(r, e);
    box('brick', t, 0, -0.5, wallDepth / 2 + 4.5, 12, wallHeight + 0.5, 9, 2.2);
    for (let n = 0; n < 6; n++)
      instance('crenel', compose(t, transform(-5 + n * 2, wallHeight, wallDepth / 2 + 8.65)));
    for (let n of [-1, 1])
      for (let i = 0; i < 3; i++)
        instance(
          'crenel',
          compose(t, transform(n * 5.65, wallHeight, wallDepth / 2 + 2.5 + i * 2.3, Math.PI / 2)),
        );
    (instance(
      'dlBody',
      compose(t, transform(0, wallHeight, wallDepth / 2 + 3.6, 0, 6.4, 3.3, 5.2)),
      hsl(0.03, 0.45, 0.32 + random() * 0.04),
    ),
      instance(
        'dlRoof',
        compose(t, transform(0, wallHeight + 3.3, wallDepth / 2 + 3.6, 0, 8.2, 2.3, 7)),
        hsl(0.6, 0.04, 0.3),
      ));
  }
  function buildGate(r) {
    let e = gateFrame(r.p, r.n),
      t = new Vec(r.n.z, 0, -r.n.x);
    (gatehouse({
      frame: e,
      width: 34,
      depth: wallDepth + 2,
      height: wallHeight,
      base: -0.5,
      openings: [[0, 5.2, 7]],
      body: 'brick',
      trim: 'stone',
      add: addGeometry,
    }),
      hall(compose(e, transform(0, wallHeight, 0)), {
        w: 22,
        d: 10,
        h: 4.6,
        roof: 'xs',
        dbl: true,
        uh: 3.4,
        bays: 5,
        base: 0.5,
      }));
    for (let g of [-1, 1]) hangLantern(e, g * 6, wallHeight + 3.6, 6.4, 1.2);
    let n = 40,
      i = 27,
      s = 8,
      a = 11,
      o = (g, f) => new Vec(g, 0, f).applyMatrix4(e),
      l = new Vec(1, 0, 0).transformDirection(e),
      c = [
        [o(i, wallDepth / 2 + 1), o(i, n), l.clone()],
        [o(i, n), o(-i, n), r.n.clone()],
        [o(-i, n), o(-i, wallDepth / 2 + 1), l.clone().negate()],
      ],
      h = null,
      u = -2;
    for (let g of c) {
      let f = g[2].dot(r.open);
      f > u && ((u = f), (h = g));
    }
    for (let [g, f, v] of c) {
      let y = g.clone().add(f).multiplyScalar(0.5);
      if (
        (buildRampart(
          g,
          f,
          v,
          a,
          s,
          (x) => h[0] === g && x.distanceTo(y) < 5,
          h[0] === g ? [[y, 6]] : [],
        ),
        h[0] === g)
      ) {
        let x = gateFrame(y, v);
        (gatehouse({
          frame: x,
          width: 12,
          depth: s,
          height: a,
          base: -0.5,
          openings: [[0, 4.6, 6.2]],
          body: 'brick',
          trim: 'stone',
          add: addGeometry,
        }),
          (r.exit = y.clone().addScaledVector(v, s / 2)),
          (r.exitN = v.clone()));
      }
    }
    let d = r.exit.clone().addScaledVector(r.exitN, 12),
      p = r.exitN.dot(r.n) < 0.5;
    beam('road', identityFrame, r.exit.clone().setY(-0.4), d.clone().setY(-0.4), 0.3, 8);
    let m = p ? d.clone().addScaledVector(r.exitN, -4) : d.clone(),
      _ = m.clone().sub(r.p).dot(r.n);
    (p &&
      beam(
        'road',
        identityFrame,
        m.clone().setY(-0.4),
        m
          .clone()
          .addScaledVector(r.n, 56 - _)
          .setY(-0.4),
        0.3,
        8,
      ),
      beam(
        'stone',
        identityFrame,
        m
          .clone()
          .addScaledVector(r.n, 55 - _)
          .setY(-0.45),
        m
          .clone()
          .addScaledVector(r.n, 81 - _)
          .setY(-0.45),
        0.95,
        9,
      ),
      beam(
        'roadOut',
        identityFrame,
        m
          .clone()
          .addScaledVector(r.n, 80 - _)
          .setY(-0.45),
        m.clone().addScaledVector(r.n, 2600).setY(-0.45),
        0.2,
        12,
      ),
      (r.roadX = m.x),
      (r.roadZ = m.z),
      hotspot(
        r.id,
        r.p.x + r.n.x * 18,
        12,
        r.p.z + r.n.z * 18,
        Math.abs(r.n.x) > 0.5 ? 50 : 62,
        28,
        Math.abs(r.n.x) > 0.5 ? 62 : 50,
      ));
  }
  function buildMoat(r, e) {
    let t = wallPath.length,
      n = (h) =>
        wallPath.map((u, d) => {
          let p = wallPath[(d - 1 + t) % t],
            m = wallPath[(d + 1) % t],
            _ = new Vec(u.z - p.z, 0, -(u.x - p.x)).normalize(),
            g = new Vec(m.z - u.z, 0, -(m.x - u.x)).normalize();
          (_.dot(u) < 0 && _.dot(p) < 0 && _.negate(), g.dot(u) < 0 && g.dot(m) < 0 && g.negate());
          let f = _.clone().add(g).normalize();
          return u.clone().addScaledVector(f, h / f.dot(_));
        }),
      i = n(r),
      s = n(e),
      a = [],
      o = n(r - 1.5),
      l = n(e + 1.5);
    for (let h = 0; h < t; h++) {
      let u = (h + 1) % t,
        d = i[h],
        p = i[u],
        m = s[h],
        _ = s[u];
      a.push(
        d.x,
        -0.2,
        d.z,
        m.x,
        -0.2,
        m.z,
        p.x,
        -0.2,
        p.z,
        p.x,
        -0.2,
        p.z,
        m.x,
        -0.2,
        m.z,
        _.x,
        -0.2,
        _.z,
      );
    }
    let c = new BufferGeometry();
    if (
      (c.setAttribute('position', new Float32BufferAttribute(a, 3)),
      c.computeVertexNormals(),
      c.attributes.normal.getY(0) < 0)
    ) {
      let h = c.attributes.position;
      for (let u = 0; u < h.count; u += 3) {
        let d = h.getX(u + 1),
          p = h.getY(u + 1),
          m = h.getZ(u + 1);
        (h.setXYZ(u + 1, h.getX(u + 2), h.getY(u + 2), h.getZ(u + 2)), h.setXYZ(u + 2, d, p, m));
      }
      c.computeVertexNormals();
    }
    addGeometry('water', c);
    for (let h of [o, l])
      for (let u = 0; u < t; u++)
        beam('stone', identityFrame, h[u].clone().setY(-0.6), h[(u + 1) % t].clone().setY(-0.6), 0.5, 3);
    for (let h = 0; h < t; h++) {
      let u = l[h],
        d = l[(h + 1) % t],
        p = u.distanceTo(d),
        m = Math.floor(p / 16);
      for (let _ = 0; _ < m; _++) {
        let g = u.clone().lerp(d, (_ + random()) / m),
          f = g.clone().normalize().multiplyScalar(8);
        gates.some((v) => Math.hypot(v.roadX - g.x, v.roadZ - g.z) < 40 || v.p.distanceTo(g) < 95) ||
          tree(g.x + f.x, g.z + f.z, 1.2 + random() * 0.4, -0.5);
      }
    }
  }
  // Glazed character inlays follow the curved central strip of the north
  // and south slopes. Sample the existing roof mesh to keep them flush.
  function inlay(geometry, frame, rows, columns, back) {
    const glyph = back ? '壽' : '囍',
      id = 'glaze-' + glyph;
    materials[id] = standard({
      map: canvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f5b52c';
        ctx.font = 'bold 222px SimSun, serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(glyph, w / 2, h * 0.54);
      }),
      side: DoubleSide,
      alphaTest: 0.43,
      roughness: 0.4,
    });
    const p = geometry.attributes.position;
    const vertices = [],
      uv = [],
      index = [];
    const pivot = columns / 2;
    for (let j = 0; j <= rows; j++) {
      const center = j * (columns + 1) + pivot;
      const y = p.getY(center) + 0.065;
      for (const side of [-1, 1]) {
        vertices.push((back ? -1 : 1) * side * 1.86, y, p.getZ(center));
        uv.push((side + 1) / 2, j / rows);
      }
      const n = j * 2;
      if (j) index.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
    const panel = new BufferGeometry();
    panel.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    panel.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    panel.setIndex(index);
    panel.computeVertexNormals();
    addGeometry(id, panel, frame);
  }
  function buildMarketTower(r, e) {
    let t = transform(r, 0, e);
    for (let i of [-1, 1])
      (box('brick', t, i * 4.3, 0, 0, 3.4, 6.2, 11.6, 1.5),
        box('stone', t, i * 4.3, 6.2, 0, 3.8, 0.3, 12));

    (box('wood', t, 0, 5.4, 0, 5.6, 0.8, 11.6),
      tiledRoof(
        t,
        {
          a: 8.4,
          b: 8.4,
          inlay: true,
          H: 1.9,
          sMax: 3.2,
          lift: 0.9,
          nu: 4,
          nv: 8,
        },
        6.4,
        'roofG',
      ));
    // Side posts and painted fascia support the three-storey market tower.
    for (const side of [-1, 1]) {
      for (const x of [-5.61, -2.47, 2.47, 5.61]) {
        instance('baseDrum', compose(t, transform(x, 0, side * 6.0, 0, 0.42, 0.45, 0.42)));
        instance('col', compose(t, transform(x, 0.45, side * 6.0, 0, 0.26, 5.82, 0.26)));
        instance('bracket', compose(t, transform(x, 5.91, side * 6.27, 0, 1.42, 0.32, 1.18)));
      }
      box('band', t, 0, 5.45, side * 5.96, 12.31, 0.56, 0.42, 2.8);
      const direction = side > 0 ? 0 : Math.PI;
      sign(compose(t, transform(0, 0, 0, direction)), 0, 5.62, 6.35, 4.03, 1.14, side > 0 ? 30 : 31);
    }
    let n = 7.9;
    box('wood', t, 0, n, 0, 9.4, 3.6, 9.4);
    for (let i = 0; i < 4; i++) {
      let s = compose(t, transform(0, 0, 0, (i * Math.PI) / 2));
      (facade(s, 9, 3.1, n, 4.75, 3),
        balustrade(s, [new Vec(-5.4, n, 5.4), new Vec(5.4, n, 5.4)], false, 0.9, 0.55, 1.8, 'wood'));
    }
    (box('stone', t, 0, n - 0.25, 0, 11.2, 0.25, 11.2),
      box('band', t, 0, n + 3.6, 0, 9.8, 0.5, 9.8, 3),
      tiledRoof(
        t,
        {
          a: 7.4,
          b: 7.4,
          H: 1.6,
          sMax: 2.9,
          lift: 0.8,
          nu: 4,
          nv: 8,
        },
        n + 3.9,
        'roofB',
      ),
      (n = 13.1),
      box('wood', t, 0, n, 0, 7.6, 2.6, 7.6));
    for (let i = 0; i < 4; i++)
      facade(compose(t, transform(0, 0, 0, (i * Math.PI) / 2)), 7.2, 2.2, n, 3.85, 3);
    (box('band', t, 0, n + 2.6, 0, 8, 0.5, 8, 3),
      tiledRoof(
        t,
        {
          a: 6.4,
          b: 5.4,
          H: 3.4,
          k: 1,
          sg: 2.3,
          nu: 7,
          nv: 9,
          lift: 1,
        },
        n + 2.9,
        'roofY',
      ));
    for (let i of [-1, 1])
      for (let s of [-1, 1])
        (hangLantern(t, i * 7.35, 5.99, s * 7.35, 0.9), hangLantern(t, i * 6.41, 11.34, s * 6.41, 0.8));
    for (let i of [-1, 1]) for (let s of [-1, 1]) hangLantern(t, i * 3.8, 4.98, s * 6.24, 0.9);
    hotspot('shilou', r, 10, e, 16, 20, 16);
  }
  function house(r, e, t, n, i, s = true) {
    // Recess the storefront behind a covered threshold and keep party
    // walls inside the shop's frontage. A projecting bracket holds each lamp.
    const street = n / 2;
    box('stone', r, 0, 0.025, street + 0.63, e - 0.07, 0.14, 1.23, 2.2);
    for (const side of [-1, 1]) {
      const x = side * (e / 2 - 0.23);
      box('brick', r, x, 0, street + 0.11, 0.38, t + 0.21, 0.46, 1.7);
      box('wood', r, x * 0.91, 0.16, street + 0.52, 0.2, t - 0.16, 0.2);
      if (s) box('wood', r, side * e * 0.3, t + 0.02, street + 0.64, 0.15, 0.14, 1.53);
    }
    box('wood', r, 0, t - 0.14, street + 0.29, e - 0.06, 0.22, 0.95);
    box('ridgeGrey', r, 0, t + 2.25, 0, e - 0.015, 0.28, 0.37);
    if (i >= 0) {
      const width = Math.min(e * 0.62, 4.6);
      box('wood', r, 0, t * 0.52 + 0.274, street + 0.11, width + 0.22, 1.16, 0.25);
    }

    if (
      (instance('hbox', compose(r, transform(0, 0, 0, 0, e, t, n)), wallTint()),
      facade(r, e * 0.96, t * 0.9, 0, n / 2 + 0.05, e / 8, 'shopFront'),
      instance('hgable', compose(r, transform(0, t, 0, 0, e - 0.025, 2.3, n + 1.8)), tileTint()),
      box('wood', r, 0, t * 0.52, n / 2 + 0.5, e * 0.96, 0.25, 1.1),
      i >= 0 && sign(r, 0, t * 0.52 + 0.85, n / 2 + 0.27, Math.min(e * 0.62, 4.6), 1.05, i),
      s)
    )
      for (let a of [-1, 1]) hangLantern(r, a * e * 0.3, t - 0.4, n / 2 + 1.25, 0.8 + random() * 0.2);
  }
  function shopRows() {
    let r = (n) => (n > 134 && n < 166) || Math.abs(n - 330) < 8,
      e = (n, i, s, a) => {
        let o = i;
        for (; o < s;) {
          let l = 7.5 + random() * 3.5;
          (a(o + l / 2) || n(o + l / 2, l), (o += l));
        }
      },
      t = () => 2 + Math.floor(random() * 28);
    (e(
      (n, i) => house(transform(12.2, 0, n, -Math.PI / 2), i, random() < 0.65 ? 6.6 : 4.8, 12, t()),
      8,
      752,
      (n) => r(n) || (n > 408 && n < 432),
    ),
      e(
        (n, i) => house(transform(-12.2, 0, n, Math.PI / 2), i, random() < 0.65 ? 6.6 : 4.8, 12, t()),
        8,
        752,
        (n) => r(n) || Math.abs(n - 560) < 8,
      ));
    {
      let n = transform(13.2, 0, 420, -Math.PI / 2);
      (house(n, 16, 7.4, 14, 1), hotspot('xietongqing', 13, 5, 420, 16, 10, 18));
    }
    (e(
      (n, i) => house(transform(-n, 0, -12.2, 0), i, random() < 0.5 ? 6.2 : 4.6, 12, t()),
      8,
      320,
      (n) => (n > 116 && n < 156) || Math.abs(n - 80) < 10,
    ),
      e(
        (n, i) => house(transform(-n, 0, 12.2, Math.PI), i, random() < 0.5 ? 6.2 : 4.6, 12, t()),
        8,
        320,
        () => false,
      ),
      e(
        (n, i) => house(transform(n, 0, -12.2, 0), i, random() < 0.5 ? 6.2 : 4.6, 12, t()),
        8,
        320,
        () => false,
      ),
      e(
        (n, i) => house(transform(n, 0, 12.2, Math.PI), i, random() < 0.5 ? 6.2 : 4.6, 12, t()),
        8,
        320,
        (n) => Math.abs(n - 200) < 8,
      ),
      e(
        (n, i) =>
          house(
            transform(-92.2, 0, -n, Math.PI / 2),
            i,
            4.8,
            12,
            random() < 0.5 ? t() : -1,
            random() < 0.5,
          ),
        20,
        320,
        (n) => Math.abs(n - 210) < 8,
      ),
      e(
        (n, i) =>
          house(
            transform(-67.8, 0, -n, -Math.PI / 2),
            i,
            4.8,
            12,
            random() < 0.5 ? t() : -1,
            random() < 0.5,
          ),
        20,
        320,
        (n) => Math.abs(n - 210) < 8,
      ),
      hotspot('nandajie', 0, 3, 450, 36, 6, 590),
      hotspot('nandajie', 0, 3, 75, 36, 6, 120));
  }
  function courtyard(r, e, t, n, i) {
    let s = 4 + random() * 0.8,
      a = 2.3,
      o = wallTint(),
      l = tileTint(),
      c = i ? 7.2 : s + 1;
    if (
      (instance('hbox', transform(r + t / 2, 0, e + 4, 0, t - 0.4, c, 7.4), o),
      instance(
        random() < 0.5 ? 'hgable' : 'hhip',
        transform(r + t / 2, c, e + 4, 0, t + 0.4, 2.4, 8.6),
        l,
      ),
      n > 24)
    ) {
      let h = e + 7.8,
        u = e + n - 5.6,
        d = u - h,
        p = (h + u) / 2;
      (instance('hbox', transform(r + 2.6, 0, p, 0, 5, s, d), o),
        instance('hwedge', transform(r + 2.4, s, p, Math.PI / 2, d + 0.4, a, 5.6), l),
        instance('hbox', transform(r + t - 2.6, 0, p, 0, 5, s, d), o),
        instance('hwedge', transform(r + t - 2.4, s, p, -Math.PI / 2, d + 0.4, a, 5.6), l));
    }
    (instance('hbox', transform(r + t / 2, 0, e + n - 2.8, 0, t - 0.4, s, 5.6), o),
      instance('hwedge', transform(r + t / 2, s, e + n - 3, Math.PI, t + 0.2, a, 6), l),
      instance('rdoor', transform(r + t - 4.2, 0, e + n + 0.05, 0, 2.2, 2.9, 0.5)),
      instance('hgable', transform(r + t - 4.2, 3.4, e + n + 0.4, 0, 3.6, 1.1, 1.6), l),
      random() < 0.07 && tree(r + t / 2 + (random() - 0.5) * 4, e + n / 2, 0.7 + random() * 0.3));
  }
  function occupied(r, e, t, n) {
    if (
      r < -732 ||
      t > 732 ||
      e < -777 ||
      n > Math.min(southBoundary(r), southBoundary(t), southBoundary((r + t) / 2)) - 14
    )
      return true;
    for (let [s, a, o, l] of roads) if (r < o + 1 && t > s - 1 && e < l + 1 && n > a - 1) return true;
    for (let [s, a, o, l] of reserved.concat(exclusions))
      if (r < o && t > s && e < l && n > a) return true;
    for (let s of gates)
      if (Math.abs((r + t) / 2 - s.p.x) < 40 && Math.abs((e + n) / 2 - s.p.z) < 40) return true;
    return false;
  }
  function cityBlocks() {
    let r = -777,
      e = 0;
    for (; r < 770;) {
      let t = 30 + Math.floor(random() * 3) * 4,
        n = -732,
        i = 0,
        s = 5 + Math.floor(random() * 3);
      for (; n < 745;) {
        let a = 17 + Math.floor(random() * 4) * 2;
        if (random() < 0.05) {
          if (!occupied(n, r, n + a, r + t))
            for (let o = 0; o < 3; o++)
              tree(n + 3 + random() * (a - 6), r + 3 + random() * (t - 6), 0.9 + random() * 0.4);
        } else
          occupied(n, r, n + a, r + t)
            ? occupied(n, r, n + a, r + t * 0.5 - 1)
              ? occupied(n, r + t * 0.5 + 1, n + a, r + t) ||
                courtyard(n, r + t * 0.5 + 1, a, t * 0.5 - 1, false)
              : courtyard(n, r, a, t * 0.5 - 1, false)
            : courtyard(n, r, a, t, random() < 0.12);
        ((n += a), ++i % s === 0 && (n += 3.5));
      }
      ((r += t), ++e % 2 === 0 && (r += 4.5));
    }
    hotspot('minju', 0, 3.5, -15, 1470, 7, 1530);
  }
  function buildBank(r, e) {
    let n = e - 92;
    reserved.push([r - 30 / 2 - 1, n - 1, r + 30 / 2 + 1, e]);
    let i = transform(r, 0, e - 6.2, 0);
    (house(i, 30, 7.2, 12, -1, false), sign(i, 0, 4.9, 6.15, 7.2, 1.7, 0));
    for (let s of [-1, 1]) (hangLantern(i, s * 3.2, 3.2, 7.4, 1.3), hangLantern(i, s * 9, 6.6, 7.4, 1));
    (wall(r - 30 / 2, n, r - 30 / 2, e - 12),
      wall(r + 30 / 2, n, r + 30 / 2, e - 12),
      wall(r - 30 / 2, n, r + 30 / 2, n));
    for (let [s, a] of [
      [e - 32, 22],
      [e - 64, 22],
    ])
      for (let o of [-1, 1])
        (instance('hbox', transform(r + o * (30 / 2 - 3), 0, s, 0, 5.2, 5, a), wallTint()),
          instance(
            'hwedge',
            transform(r + o * (30 / 2 - 2.8), 5, s, (-o * Math.PI) / 2, a + 0.4, 2.4, 5.8),
            tileTint(),
          ));
    (hall(transform(r, 0, e - 47), {
      w: 16,
      d: 7,
      h: 4.6,
      roof: 'yg',
      bays: 5,
      base: 0.6,
      det: 0,
    }),
      hall(transform(r, 0, n + 9), {
        w: 22,
        d: 9,
        h: 4.6,
        roof: 'yg',
        dbl: true,
        uh: 3.4,
        bays: 5,
        base: 0.6,
        det: 0,
      }),
      hotspot('rishengchang', r, 6, (e + n) / 2, 34, 12, e - n));
  }
  function buildCountyOffice(r, e) {
    let n = e - 212;
    (reserved.push([r - 120 / 2 - 2, n - 2, r + 120 / 2 + 2, e + 2]),
      gateWall(r - 120 / 2, n, r + 120 / 2, e, 14),
      wall(r - 12, e + 17, r + 12, e + 17, 5.5, 1.4),
      reserved.push([r - 14, e + 2, r + 14, e + 20]));
    let i = (s, a) =>
      hall(
        transform(r, 0, s),
        Object.assign(
          {
            roof: 'xs',
            det: 0,
          },
          a,
        ),
      );
    i(e - 2, {
      w: 14,
      d: 7,
      h: 4.6,
      bays: 3,
      base: 0.8,
      det: 1,
    });
    for (let s of [-1, 1]) hangLantern(transform(r, 0, e - 2), s * 3, 3.6, 4.4, 1.2);
    i(e - 44, {
      w: 15,
      d: 8,
      h: 4.4,
      bays: 3,
      base: 0.8,
    });
    for (let s of [-1, 1]) instance('col', transform(r + s * 3.2, 0, e - 64, 0, 0.35, 5.5, 0.35));
    (box('wood', identityFrame, r, 4.6, e - 64, 8, 0.8, 0.6),
      tiledRoof(
        transform(r, 0, e - 64),
        {
          a: 5,
          b: 1.4,
          H: 1,
          k: 0,
          sg: 1.4,
          nu: 3,
          nv: 4,
        },
        5.3,
      ),
      i(e - 92, {
        w: 24,
        d: 13,
        h: 5.8,
        bays: 5,
        base: 1.4,
        det: 1,
      }));
    for (let s of [-1, 1])
      for (let a = 0; a < 2; a++)
        hall(transform(r + s * 40, 0, e - 52 - a * 34, (-s * Math.PI) / 2), {
          w: 28,
          d: 7,
          h: 3.8,
          roof: 'yg',
          bays: 7,
          det: 0,
          back: false,
        });
    (i(e - 116, {
      w: 12,
      d: 6,
      h: 3.8,
      bays: 3,
      base: 0.5,
    }),
      i(e - 140, {
        w: 20,
        d: 10,
        h: 5,
        bays: 5,
        base: 1,
      }),
      i(e - 170, {
        w: 20,
        d: 10,
        h: 4.8,
        bays: 5,
        base: 0.8,
      }),
      i(e - 198, {
        w: 13,
        d: 9,
        h: 4.4,
        bays: 3,
        base: 1,
        dbl: true,
        uh: 3.2,
        det: 1,
      }));
    for (let s = 0; s < 30; s++) {
      let a = r + (random() < 0.5 ? -1 : 1) * (16 + random() * 38),
        o = e - 110 - random() * 95;
      tree(a, o, 0.8 + random() * 0.5, 0, random() < 0.4 ? 1 : 0);
    }
    hotspot('xianshu', r, 7, (e + n) / 2, 120, 14, e - n);
  }
  function buildCityGodTemple(r, e) {
    let n = e - 108;
    (reserved.push([r - 72 / 2 - 2, n - 2, r + 72 / 2 + 2, e + 2]),
      gateWall(r - 72 / 2, n, r + 72 / 2, e, 12));
    let i = (s, a, o, l = 0) =>
      hall(
        transform(r + s, 0, a, l),
        Object.assign(
          {
            roof: 'xs',
            roofMat: 'roofG',
            det: 0,
          },
          o,
        ),
      );
    (i(0, e - 2, {
      w: 13,
      d: 7,
      h: 4.4,
      bays: 3,
      base: 0.8,
      det: 1,
    }),
      i(
        0,
        e - 24,
        {
          w: 12,
          d: 9,
          h: 3.4,
          bays: 3,
          base: 1.6,
          roofMat: 'roofY',
        },
        Math.PI,
      ),
      i(0, e - 56, {
        w: 15,
        d: 8,
        h: 4.6,
        bays: 3,
        base: 1,
        roof: 'jd',
      }),
      i(0, e - 74, {
        w: 18,
        d: 11,
        h: 5.2,
        bays: 5,
        base: 1.4,
        dbl: true,
        uh: 2.4,
        det: 1,
        eaveMat: 'roofY',
      }),
      i(0, e - 98, {
        w: 16,
        d: 8,
        h: 4.4,
        bays: 5,
        base: 0.8,
      }));
    for (let s of [-1, 1])
      (i(s * 26, e - 56, {
        w: 10,
        d: 8,
        h: 4,
        bays: 3,
        base: 0.8,
        roofMat: 'roofY',
      }),
        i(s * 26, e - 84, {
          w: 9,
          d: 7,
          h: 3.6,
          bays: 3,
          base: 0.6,
        }));
    for (let s of [-1, 1]) hangLantern(transform(r, 0, e - 2), s * 3, 3.4, 4.2, 1.1);
    hotspot('chenghuang', r, 7, (e + n) / 2, 72, 14, e - n);
  }
  function buildConfucianTemple(r, e) {
    let n = e - 182;
    (reserved.push([r - 92 / 2 - 2, n - 2, r + 92 / 2 + 2, e + 2]),
      gateWall(r - 92 / 2, n, r + 92 / 2, e, 14));
    for (let i = -2; i <= 2; i++) instance('col', transform(r + i * 3.6, 0, e - 8, 0, 0.35, 5.2, 0.35));
    for (let i of [-5.4, 0, 5.4])
      (tiledRoof(
        transform(r + i, 0, e - 8),
        {
          a: 2.4,
          b: 1.1,
          H: 0.8,
          k: 0,
          sg: 1.1,
          nu: 2,
          nv: 3,
          lift: 0.2,
        },
        5.2,
        'roofG',
      ),
        box('wood', identityFrame, r + i, 4.4, e - 8, 3.8, 0.8, 0.5));
    {
      let i = new CircleGeometry(9, 20, 0, Math.PI);
      (i.rotateX(-Math.PI / 2),
        i.translate(r, 0.1, e - 22),
        addGeometry('water', i),
        box('stone', identityFrame, r, 0, e - 26, 3, 0.9, 10));
    }
    (hall(transform(r, 0, e - 46), {
      w: 16,
      d: 8,
      h: 4.4,
      roof: 'xs',
      bays: 5,
      base: 0.8,
      det: 0,
    }),
      box('stone', identityFrame, r, 0, e - 86, 28, 1.6, 12),
      hall(transform(r, 0, e - 104), {
        w: 24,
        d: 17,
        h: 6.6,
        roof: 'xs',
        bays: 5,
        base: 1.8,
        det: 1,
      }));
    for (let i of [-1, 1])
      hall(transform(r + i * 38, 0, e - 96, (-i * Math.PI) / 2), {
        w: 64,
        d: 7,
        h: 3.8,
        roof: 'yg',
        bays: 13,
        det: 0,
        back: false,
      });
    hall(transform(r, 0, e - 160), {
      w: 20,
      d: 9,
      h: 4.6,
      roof: 'xs',
      bays: 5,
      base: 0.8,
      det: 0,
    });
    for (let i = 0; i < 26; i++) {
      let s = r + (random() * 2 - 1) * 30,
        a = e - 55 - random() * 120;
      Math.abs(s - r) < 16 || tree(s, a, 0.9 + random() * 0.3, 0, 1);
    }
    hotspot('wenmiao', r, 8, (e + n) / 2, 92, 16, e - n);
  }
  function buildQingxuTemple(r, e) {
    let n = e - 150,
      i = e - 14;
    (reserved.push([r - 60 / 2 - 2, n - 2, r + 60 / 2 + 2, e]),
      gateWall(r - 60 / 2, n, r + 60 / 2, i, 10));
    for (let a of [-1, 1]) instance('col', transform(r + a * 4, 0, i + 3, 0, 0.4, 6, 0.4));
    (box('wood', identityFrame, r, 5, i + 3, 9.5, 0.9, 0.6),
      tiledRoof(
        transform(r, 0, i + 3),
        {
          a: 6,
          b: 1.5,
          H: 1.1,
          k: 0,
          sg: 1.5,
          nu: 3,
          nv: 4,
        },
        5.8,
        'roofG',
      ));
    let s = (a, o) =>
      hall(
        transform(r, 0, a),
        Object.assign(
          {
            roof: 'xs',
            det: 0,
          },
          o,
        ),
      );
    (s(i - 8, {
      w: 16,
      d: 9,
      h: 4.8,
      bays: 5,
      base: 1,
      det: 1,
    }),
      s(i - 52, {
        w: 18,
        d: 12,
        h: 5.4,
        bays: 5,
        base: 1.4,
        dbl: true,
        uh: 2.4,
        det: 1,
      }),
      s(i - 112, {
        w: 14,
        d: 10,
        h: 4.6,
        bays: 3,
        base: 2,
        dbl: true,
        uh: 3.6,
        det: 1,
        roofMat: 'roofG',
      }));
    for (let a of [-1, 1])
      (hall(transform(r + a * 24, 0, i - 32, (-a * Math.PI) / 2), {
        w: 24,
        d: 6,
        h: 3.6,
        roof: 'yg',
        bays: 5,
        det: 0,
        back: false,
      }),
        hall(transform(r + a * 24, 0, i - 85, (-a * Math.PI) / 2), {
          w: 26,
          d: 6,
          h: 3.6,
          roof: 'yg',
          bays: 5,
          det: 0,
          back: false,
        }));
    for (let a = 0; a < 14; a++)
      tree(
        r + (random() < 0.5 ? -1 : 1) * (11 + random() * 6),
        i - 18 - random() * 110,
        1 + random() * 0.3,
        0,
        random() < 0.5 ? 1 : 0,
      );
    hotspot('qingxu', r, 7, (e + n) / 2, 60, 14, e - n);
  }
  function populateEdges() {
    let r = (n, i) => n > -880 && n < 880 && i > -920 && i < 900,
      e = (n) => 1040 + 60 * Math.sin(n / 520) + 25 * Math.sin(n / 170);
    {
      let n = [],
        i = null;
      for (let a = -9e3; a <= 9e3; a += 60) {
        let o = e(a),
          l = [a, o - 22],
          c = [a, o + 22];
        (i &&
          n.push(
            i[0][0],
            -0.22,
            i[0][1],
            i[1][0],
            -0.22,
            i[1][1],
            l[0],
            -0.22,
            l[1],
            l[0],
            -0.22,
            l[1],
            i[1][0],
            -0.22,
            i[1][1],
            c[0],
            -0.22,
            c[1],
          ),
          (i = [l, c]));
      }
      let s = new BufferGeometry();
      (s.setAttribute('position', new Float32BufferAttribute(n, 3)),
        s.computeVertexNormals(),
        addGeometry('water', s));
    }
    for (let n = -3200; n < 3200; n += 14)
      random() < 0.4 ||
        Math.abs(n) < 20 ||
        (tree(n, e(n) - 30 - random() * 6, 1.2 + random() * 0.5, -0.5),
        tree(n, e(n) + 30 + random() * 6, 1.2 + random() * 0.5, -0.5));
    let t = 150;
    for (let n = -3300; n < 3300; n += t)
      for (let i = -3300; i < 3300; i += t)
        if (!(Math.hypot(n, i) > 3600)) {
          for (let s = 0; s < 2; s++) {
            let a = n + (s ? t / 2 : 0) + 4,
              o = a + t / 2 - 8,
              l = i + 4,
              c = i + t - 4,
              h = (a + o) / 2,
              u = (l + c) / 2;
            if (
              r(a, l) ||
              r(o, c) ||
              r(a, c) ||
              r(o, l) ||
              Math.abs(u - e(h)) < 60 ||
              gates.some((m) =>
                Math.abs(m.n.x) > 0.5 ? Math.abs(u - m.roadZ) < 50 : Math.abs(h - m.roadX) < 50,
              )
            )
              continue;
            let d = random(),
              p =
                d < 0.45
                  ? hsl(0.2 + random() * 0.05, 0.35, 0.32 + random() * 0.06)
                  : d < 0.8
                    ? hsl(0.13 + random() * 0.03, 0.4, 0.45 + random() * 0.08)
                    : hsl(0.09, 0.25, 0.5);
            instance('field', transform(h, -0.38, u, 0, o - a, 1, c - l), p);
          }
          if (random() < 0.35)
            for (let s = 0; s < 6; s++) {
              let a = n + random() * t,
                o = i;
              r(a, o) || tree(a, o, 1.1 + random() * 0.5, -0.5);
            }
        }
    for (let [n, i, s] of [
      [-1500, -400, 5],
      [1450, 300, 6],
      [-1300, 1400, 5],
      [1200, -1500, 5],
      [400, 1500, 4],
      [-560, -1700, 4],
      [2200, -500, 4],
      [-2300, 600, 5],
    ]) {
      for (let a = 0; a < s; a++)
        for (let o = 0; o < s; o++) random() < 0.25 || courtyard(n + a * 24, i + o * 36, 20, 32, false);
      for (let a = 0; a < 25; a++)
        tree(
          n - 20 + random() * (s * 24 + 40),
          i - 20 + random() * (s * 36 + 40),
          1.1 + random() * 0.5,
          -0.5,
        );
    }
    // Two continuous ridgelines meet the ground and have no gaps along the skyline.
    for (let ring = 0; ring < 2; ring++) {
      const pos = [],
        idx = [];
      const count = 224;
      for (let k = 0; k < count; k++) {
        const theta = (k * Math.PI * 2) / count,
          x = Math.cos(theta),
          z = Math.sin(theta);
        const radius = 5100 + 2000 * ring + random() * 380;
        const top =
          84 +
          89 * ring +
          35 * Math.cos(theta * 11 + ring) +
          26 * Math.sin(theta * 17 + ring) +
          46 * random() +
          Math.max(0, -z) * 68;
        for (const [distance, y] of [
          [radius - 1460, -30],
          [radius - 740, top * 0.52],
          [radius, top],
        ]) {
          pos.push(x * distance, y, z * distance);
        }
        const next = (k + 1) % count;
        for (let row = 0; row < 2; row++) {
          const a = k * 3 + row,
            b = next * 3 + row;
          idx.push(a, b, b + 1, a, b + 1, a + 1);
        }
      }
      const ridge = new BufferGeometry();
      ridge.setAttribute('position', new Float32BufferAttribute(pos, 3));
      ridge.setIndex(idx);
      ridge.computeVertexNormals();
      addGeometry('hill', ridge);
    }
  }
  function tileCoordinates(roof) {
    const pos = roof.attributes.position,
      uv = [];
    for (let i = 0; i < pos.count; i++) {
      uv.push(pos.getX(i) * 3.25, pos.getZ(i) * 5);
    }
    roof.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    roof.computeVertexNormals();
    return roof;
  }
  function pitchedRoof(r) {
    let e = [-0.5, 0, 0.5],
      t = [0.5, 0, 0.5],
      n = [0.5, 0, -0.5],
      i = [-0.5, 0, -0.5],
      s = [-r, 1, 0],
      a = [r, 1, 0],
      o = [],
      l = (h, u, d) => o.push(...h, ...u, ...d);
    (l(e, t, a), l(e, a, s), l(n, i, s), l(n, s, a), l(t, n, a), l(i, e, s));
    let c = new BufferGeometry();
    return (c.setAttribute('position', new Float32BufferAttribute(o, 3)), tileCoordinates(c));
  }
  function makeRoofParts() {
    let r = [-0.5, 0, 0.5],
      e = [0.5, 0, 0.5],
      t = [0.5, 0, -0.5],
      n = [-0.5, 0, -0.5],
      i = [0.5, 1, -0.5],
      s = [-0.5, 1, -0.5],
      a = [],
      o = (c, h, u) => a.push(...c, ...h, ...u);
    (o(r, e, i), o(r, i, s), o(t, n, s), o(t, s, i), o(e, t, i), o(n, r, s));
    let l = new BufferGeometry();
    return (l.setAttribute('position', new Float32BufferAttribute(a, 3)), tileCoordinates(l));
  }
  var lanternGlow;
  function batchScene() {
    let r = new Set([
      'earth',
      'pave',
      'water',
      'door',
      'dark',
      'road',
      'roadOut',
      'grass',
      'hill',
      'shopFront',
      'sign',
    ]);
    for (let [i, s] of Object.entries(pieces)) {
      let a = mergeGeometries(s, false);
      a.computeBoundingSphere();
      delete pieces[i];
      let o = new Mesh(a, materials[i]);
      o.name = i;
      ((o.castShadow = !r.has(i)),
        (o.receiveShadow = i !== 'hill'),
        (o.matrixAutoUpdate = false),
        scene.add(o));
    }
    let e = new SphereGeometry(1, 8, 6);
    e.scale(0.38, 0.5, 0.38);
    let t = {
      post: [new BoxGeometry(0.24, 1, 0.24).translate(0, 0.5, 0), materials.wood],
      col: [new CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), materials.col],
      crenel: [new BoxGeometry(1.25, 1.1, 0.7).translate(0, 0.55, 0), materials.brick],
      trunk: [new CylinderGeometry(0.22, 0.34, 1, 5).translate(0, 0.5, 0), materials.trunk],
      leaf: [new IcosahedronGeometry(1, 0), materials.leaf],
      cone: [new ConeGeometry(1, 1, 6).translate(0, 0.5, 0), materials.leaf],
      hbox: [new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), materials.inst],
      hgable: [pitchedRoof(0.5), materials.instRoof],
      hhip: [pitchedRoof(0.28), materials.instRoof],
      hwedge: [makeRoofParts(), materials.instRoof],
      rdoor: [new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), materials.redDoor],
      dlBody: [new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), materials.inst],
      dlRoof: [pitchedRoof(0.15), materials.instRoof],
      lampCap: [new CylinderGeometry(0.205, 0.205, 0.111, 8), materials.gold],
      tassel: [new CylinderGeometry(0.028, 0.068, 0.32, 6), materials.wood],
      lantern: [e, materials.lantern],
      field: [new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), materials.inst],
    };
    distribute(scene, { ...t, ...details(materials, 'stone') }, instances, terrain, {
      unlit: ['field', 'post', 'lantern', 'rdoor'],
      unshaded: ['leaf', 'cone', 'lantern'],
    });
    let n = new BufferGeometry();
    (n.setAttribute('position', new Float32BufferAttribute(glowPositions, 3)),
      (lanternGlow = new Points(
        n,
        new PointsMaterial({
          map: glowTexture,
          size: 6,
          sizeAttenuation: true,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          color: 16756848,
          fog: false,
        }),
      )),
      (lanternGlow.visible = false),
      scene.add(lanternGlow));
  }

  buildCity();
  batchScene();
  return { terrain, materials, hits, doorTexture, shopTexture, signTexture, lanternGlow };
}

import {
  Vector3,
  WebGLRenderer,
  PCFSoftShadowMap,
  ACESFilmicToneMapping,
  Scene,
  PerspectiveCamera,
  SphereGeometry,
  Color,
  Mesh,
  ShaderMaterial,
  BackSide,
  HemisphereLight,
  DirectionalLight,
  Fog,
  PMREMGenerator,
  TOUCH,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCity } from './city.js';
import { mountExplorer } from './explorer.js';
function start() {
  const started = performance.now();
  var progress = document.getElementById('ldS'),
    Vec = Vector3,
    pixelRatio = Math.min(window.devicePixelRatio || 1, innerWidth < 720 ? 1.5 : 1.8),
    renderer = new WebGLRenderer({
      antialias: pixelRatio < 2,
      powerPreference: 'high-performance',
      logarithmicDepthBuffer: true,
    });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = ACESFilmicToneMapping;
  document.getElementById('app').appendChild(renderer.domElement);
  var scene = new Scene(),
    camera = new PerspectiveCamera(50, innerWidth / innerHeight, 0.65, 16e3);
  const { terrain, materials, hits, doorTexture, shopTexture, signTexture, lanternGlow } =
    createCity(scene);
  var skyUniforms = {
      top: {
        value: new Color(),
      },
      bottom: {
        value: new Color(),
      },
      sunDir: {
        value: new Vec(),
      },
      sunCol: {
        value: new Color(),
      },
    },
    skyMaterial = new ShaderMaterial({
      uniforms: skyUniforms,
      side: BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vD;
    void main(){ float h = clamp(vD.y,0.,1.); vec3 c = mix(bottom, top, pow(h, .55));
      float s = max(dot(normalize(vD), sunDir), 0.); c += sunCol * (pow(s, 600.)*3. + pow(s, 12.)*.25);
      gl_FragColor = vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
    sky = new Mesh(new SphereGeometry(12e3, 32, 16), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);
  var ambient = new HemisphereLight(16777215, 16777215, 1);
  scene.add(ambient);
  var sun = new DirectionalLight(16777215, 2.5);
  sun.castShadow = true;
  var of = Math.min(innerWidth < 800 ? 2048 : 4096, renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(of, of);
  Object.assign(sun.shadow.camera, {
    left: -1e3,
    right: 1e3,
    top: 1e3,
    bottom: -1e3,
    near: 10,
    far: 5e3,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -4e-4;
  sun.shadow.normalBias = 0.6;
  sun.shadow.radius = 2;
  sun.target.position.set(0, 0, -10);
  scene.add(sun, sun.target);
  scene.fog = new Fog(16777215, 3400, 13e3);
  var pmrem = new PMREMGenerator(renderer),
    xf = new Scene();
  xf.add(new Mesh(new SphereGeometry(100, 32, 16), skyMaterial));
  var environmentMap = null,
    modes = {
      day: {
        top: 5936080,
        bottom: 15133678,
        fog: 14672866,
        sun: 16773336,
        si: 2.4,
        sp: [-1100, 1500, 950],
        hs: 14412031,
        hg: 9272418,
        hi: 0.75,
        exp: 0.84,
        lan: 0.25,
        shop: 0,
        glow: false,
      },
      dusk: {
        top: 1844562,
        bottom: 15768158,
        fog: 13209202,
        sun: 16753756,
        si: 1.5,
        sp: [-1700, 420, 700],
        hs: 9075372,
        hg: 4863528,
        hi: 0.6,
        exp: 1.05,
        lan: 3.2,
        shop: 0.9,
        glow: true,
      },
    },
    lightMode = 'day';
  function applyMode(r) {
    let e = modes[r];
    ((lightMode = r),
      skyUniforms.top.value.set(e.top),
      skyUniforms.bottom.value.set(e.bottom),
      skyUniforms.sunCol.value.set(e.sun),
      sun.color.set(e.sun),
      (sun.intensity = e.si),
      sun.position.set(e.sp[0], e.sp[1], e.sp[2] - 10),
      skyUniforms.sunDir.value.copy(sun.position).sub(sun.target.position).normalize(),
      ambient.color.set(e.hs),
      ambient.groundColor.set(e.hg),
      (ambient.intensity = e.hi),
      scene.fog.color.set(e.fog),
      (renderer.toneMappingExposure = e.exp),
      (materials.lantern.emissiveIntensity = e.lan));
    for (let [n, i] of [
      [materials.shopFront, shopTexture],
      [materials.door, doorTexture],
    ])
      (n.emissive.set(e.shop ? 16752720 : 0),
        (n.emissiveIntensity = e.shop),
        (n.emissiveMap = e.shop ? i : null),
        (n.needsUpdate = true));
    (materials.sign.emissive.set(e.shop ? 9068576 : 0),
      (materials.sign.emissiveMap = e.shop ? signTexture : null),
      (materials.sign.needsUpdate = true),
      lanternGlow && (lanternGlow.visible = e.glow),
      environmentMap && environmentMap.dispose(),
      (environmentMap = pmrem.fromScene(xf, 0, 0.1, 200)),
      (scene.environment = environmentMap.texture),
      (renderer.shadowMap.needsUpdate = true));
    let t = document.getElementById('btnSky');
    ((t.innerHTML = r === 'day' ? '<b>☀</b>白天' : '<b>☾</b>黄昏'),
      t.classList.toggle('on', r === 'dusk'));
  }
  var controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = 1.48;
  controls.minDistance = 10;
  controls.maxDistance = 5200;
  controls.screenSpacePanning = false;
  controls.autoRotateSpeed = 0.5;
  controls.zoomSpeed = 1.1;
  controls.rotateSpeed = 0.7;
  controls.touches = {
    ONE: TOUCH.ROTATE,
    TWO: TOUCH.DOLLY_PAN,
  };

  applyMode('day');
  mountExplorer({ renderer, scene, camera, controls, sky, hits, terrain, applyMode, range: 2220 });
  window.__ready = true;
  window.__buildMs = Math.round(performance.now() - started);
  document.getElementById('loading').remove();
}
setTimeout(() => {
  try {
    start();
  } catch (error) {
    console.error(error);
    document.getElementById('ldT').textContent = '场景未能加载';
    document.getElementById('ldS').textContent = error.message;
  }
}, 25);

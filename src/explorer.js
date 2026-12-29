import { Vector3, Raycaster, Vector2, MathUtils } from 'three';
import { places, order, shortNames, markers } from './places.js';
import { viewFor, route } from './navigation.js';

export function mountExplorer({
  renderer,
  scene,
  camera,
  controls,
  sky,
  hits,
  terrain,
  applyMode,
  range,
}) {
  const $ = (id) => document.getElementById(id);
  const card = $('card'),
    chips = $('chips'),
    canvas = renderer.domElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preset = (id) => viewFor(places[id], camera.aspect, terrain);
  const labels = [],
    buttons = new Map(),
    ray = new Raycaster(),
    point = new Vector3();
  let current = 'overview',
    selected = current,
    flight = null,
    pending = 0,
    previous = 0,
    dusk = false;
  let walking = false,
    timer = 0,
    visible = true,
    pressed;
  function request() {
    if (!pending && !document.hidden) pending = requestAnimationFrame(render);
  }
  // Reserve space below the target for the mobile guide card.
  function frameLandmark() {
    if (innerWidth < innerHeight && card.classList.contains('show')) {
      camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.085, innerWidth, innerHeight);
    } else camera.clearViewOffset();
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = innerWidth < innerHeight ? 58 : 48;
    frameLandmark();
    renderer.setSize(innerWidth, innerHeight);
    request();
  }
  function toggle(id, active) {
    $(id).classList.toggle('on', active);
    $(id).setAttribute('aria-pressed', String(active));
  }
  function rotate(value) {
    controls.autoRotate = value;
    toggle('btnRot', value);
    request();
  }
  function tour(value) {
    clearTimeout(timer);
    walking = value;
    toggle('tour', walking);
    $('tour').innerHTML = walking ? '<b>Ⅱ</b>暂停' : '<b>▷</b>巡游';
    if (walking) {
      rotate(false);
      advance();
    }
  }
  function advance() {
    if (!walking) return;
    if (document.hidden) {
      timer = setTimeout(advance, 1200);
      return;
    }
    go(order[(order.indexOf(current) + 1) % order.length], false, true);
  }
  function cancel() {
    flight = null;
    if (walking) tour(false);
    if (controls.autoRotate) rotate(false);
  }
  function closeCard() {
    card.classList.remove('show');
    frameLandmark();
    card.setAttribute('aria-hidden', 'true');
    request();
  }
  function showCard(id) {
    if (!Object.hasOwn(places, id)) return;
    const p = places[id];
    selected = id;
    $('cTitle').textContent = p.n;
    $('cSub').textContent = p.s;
    $('cTxt').textContent = p.t;
    $('cGo').hidden = id === current && flight !== null;
    card.classList.add('show');
    frameLandmark();
    card.setAttribute('aria-hidden', 'false');
    card.scrollTop = 0;
    request();
  }
  function go(id, instant = false, automatic = false) {
    if (!Object.hasOwn(places, id)) id = 'overview';
    if (!automatic) cancel();
    current = id;
    // Flush momentum left over from a drag before starting a controlled flight.
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update(0);
    controls.enableDamping = damping;
    const [pos, aim] = preset(id);
    const origin = camera.position.clone();
    flight = {
      start: performance.now(),
      move: route(origin, pos, terrain),
      from: controls.target.clone(),
      aim,
      duration: instant || reduced.matches ? 0 : Math.min(2450, 1000 + origin.distanceTo(pos) * 1.6),
    };
    if (id === 'overview') closeCard();
    else showCard(id);
    if (location.hash !== '#' + id)
      history.replaceState(null, '', id === 'overview' ? location.pathname + location.search : '#' + id);
    for (const [name, btn] of buttons) {
      btn.classList.toggle('active', name === id);
      if (name === id) btn.setAttribute('aria-current', 'location');
      else btn.removeAttribute('aria-current');
    }
    buttons.get(id)?.scrollIntoView({
      behavior: instant || reduced.matches ? 'instant' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
    $('hint').hidden = id !== 'overview' || performance.now() > 5500;
    request();
  }
  for (const id of order) {
    const btn = document.createElement('button');
    btn.className = 'chip glass';
    btn.textContent = shortNames[id] ?? places[id].n;
    btn.onclick = () => go(id);
    buttons.set(id, btn);
    chips.append(btn);
  }
  chips.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        chips.scrollLeft += event.deltaY;
        event.preventDefault();
      }
    },
    { passive: false },
  );
  for (const [id, x, y, z, title] of markers) {
    const btn = document.createElement('button');
    btn.className = 'lbl';
    btn.textContent = title ?? shortNames[id] ?? places[id].n;
    btn.onclick = () => go(id);
    $('labels').append(btn);
    labels.push({ btn, id, position: new Vector3(x, y, z), width: btn.textContent.length * 14 + 24 });
  }
  function projectLabels() {
    if (!visible) return;
    const eye = camera.position;
    // Hide labels on the far side of a taller roof or battlement.
    function blocked(target, distance) {
      const steps = Math.ceil(distance / 3);
      for (let i = 2; i < steps - 3; i++) {
        const u = i / steps;
        const x = MathUtils.lerp(eye.x, target.x, u),
          z = MathUtils.lerp(eye.z, target.z, u);
        if (terrain.floor(x, z) - 3.2 > MathUtils.lerp(eye.y, target.y, u)) return true;
      }
      return false;
    }
    const used = [$('title').getBoundingClientRect(), $('tools').getBoundingClientRect()];
    if (card.classList.contains('show')) used.push(card.getBoundingClientRect());
    if (!$('hint').hidden) used.push($('hint').getBoundingClientRect());
    for (const item of labels) item.distance = camera.position.distanceTo(item.position);
    for (const { position, btn, width, distance, id } of labels.sort(
      (a, b) => a.distance - b.distance,
    )) {
      point.copy(position).project(camera);
      const x = (1 + point.x) * innerWidth * 0.5,
        y = (1 - point.y) * innerHeight * 0.5 - 7;
      const left = x - width / 2,
        right = x + width / 2,
        top = y - 33,
        bottom = y + 9;
      if (
        id === current ||
        distance < 20 ||
        distance > range ||
        Math.abs(point.z) > 1 ||
        left < 6 ||
        right > innerWidth - 6 ||
        top < 6 ||
        bottom > innerHeight - 72 ||
        blocked(position, distance) ||
        used.some((r) => left < r.right && right > r.left && top < r.bottom && bottom > r.top)
      ) {
        btn.style.display = 'none';
        continue;
      }
      used.push({ left, top, right, bottom });
      btn.style.display = 'block';
      btn.style.transform =
        'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)';
    }
  }
  function render(now) {
    pending = 0;
    const dt = Math.min((now - previous) / 1000, 1 / 15);
    previous = now;
    if (flight) {
      const f = flight;
      const t = f.duration ? MathUtils.clamp((now - f.start) / f.duration, 0, 1) : 1;
      const s = t * t * (3 - 2 * t);
      f.move(s, camera.position);
      controls.target.lerpVectors(f.from, f.aim, s);
      camera.lookAt(controls.target);
      if (t === 1) {
        flight = null;
        if (walking) timer = setTimeout(advance, 5800);
      }
    } else {
      controls.update(dt);
      controls.target.x = MathUtils.clamp(controls.target.x, -range, range);
      controls.target.z = MathUtils.clamp(controls.target.z, -range, range);
      controls.target.y = MathUtils.clamp(controls.target.y, 0, 90);
      terrain.raise(camera.position);
      camera.lookAt(controls.target);
    }
    sky.position.copy(camera.position);
    camera.updateMatrixWorld();
    projectLabels();
    renderer.render(scene, camera);
    if (flight || controls.autoRotate) request();
  }
  $('btnRot').onclick = () => {
    tour(false);
    flight = null;
    rotate(!controls.autoRotate);
  };
  $('btnSky').onclick = () => {
    dusk = !dusk;
    applyMode(dusk ? 'dusk' : 'day');
    toggle('btnSky', dusk);
    request();
  };
  $('tour').onclick = () => {
    if (walking) cancel();
    else tour(true);
  };
  $('marks').onclick = () => {
    visible = !visible;
    $('labels').hidden = !visible;
    toggle('marks', visible);
    request();
  };
  $('cardX').onclick = closeCard;
  $('title').onclick = () => go('overview');
  $('title').setAttribute('role', 'button');
  $('title').setAttribute('aria-label', '返回全景');
  $('title').tabIndex = 0;
  $('title').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      go('overview');
    }
  });
  $('cGo').onclick = () => go(selected);
  canvas.addEventListener('pointerdown', (e) => {
    pressed = e.isPrimary ? e : null;
  });
  canvas.addEventListener('pointercancel', () => {
    pressed = null;
  });
  canvas.addEventListener('pointerup', (e) => {
    const start = pressed;
    pressed = null;
    if (
      !start ||
      start.pointerId !== e.pointerId ||
      Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6 ||
      e.timeStamp - start.timeStamp > 550
    )
      return;
    ray.setFromCamera(
      new Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
      camera,
    );
    // A broad district hit box must not steal clicks on individual landmarks.
    const matches = ray.intersectObjects(hits, false);
    const hit =
      matches.find((item) => !['minju', 'nandajie', 'wall'].includes(item.object.userData.id)) ??
      matches[0];
    if (hit) showCard(hit.object.userData.id);
    else closeCard();
  });
  controls.addEventListener('change', request);
  controls.addEventListener('start', cancel);
  addEventListener('resize', resize);
  addEventListener('hashchange', () => go(location.hash.slice(1)));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      cancel();
      closeCard();
    }
    if (e.key === 'Home') go('overview');
    if (['ArrowLeft', 'ArrowRight'].includes(e.key))
      go(
        order[(order.indexOf(current) + (e.key === 'ArrowLeft' ? -1 : 1) + order.length) % order.length],
      );
  });
  document.addEventListener('visibilitychange', request);
  setTimeout(() => {
    $('hint').hidden = true;
    request();
  }, 5500);
  resize();
  go(location.hash.slice(1), true);
  window.__app = {
    camera,
    controls,
    renderer,
    scene,
    places,
    flyTo: go,
    showCard,
    viewFor: preset,
    applyMode(mode) {
      applyMode(mode);
      dusk = mode === 'dusk';
      request();
    },
  };
}

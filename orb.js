import * as THREE from "./vendor/three.js";
import { makeLiquidMaterial } from "./liquid-material.js?v=20261202-workspace23";

function createStudio(renderer) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const paint = canvas.getContext("2d");
  const room = paint.createLinearGradient(0, 0, 0, 512);
  room.addColorStop(0, "#effcff");
  room.addColorStop(0.31, "#bacbe7");
  room.addColorStop(0.68, "#727d9e");
  room.addColorStop(1, "#b4a9c7");
  paint.fillStyle = room;
  paint.fillRect(0, 0, 1024, 512);

  // Long light panels make a narrow, bright reflection along the advancing crests.
  for (const [x, y, radiusX, radiusY, rgb] of [
    [220, 135, 208, 96, "255, 255, 249"],
    [580, 145, 185, 92, "174, 230, 255"],
    [850, 290, 150, 75, "249, 203, 250"],
    [440, 397, 180, 65, "238, 232, 255"],
  ]) {
    paint.save();
    paint.translate(x, y);
    paint.scale(radiusX, radiusY);
    const lamp = paint.createRadialGradient(0, 0, 0.06, 0, 0, 1);
    lamp.addColorStop(0, `rgba(${rgb}, 1)`);
    lamp.addColorStop(0.5, `rgba(${rgb}, 0.78)`);
    lamp.addColorStop(1, `rgba(${rgb}, 0)`);
    paint.fillStyle = lamp;
    paint.fillRect(-1, -1, 2, 2);
    paint.restore();
  }
  paint.fillStyle = "#fbffff";
  paint.fillRect(140, 104, 253, 28);
  paint.fillRect(615, 176, 144, 15);
  paint.fillStyle = "#e6dcfa";
  paint.fillRect(514, 362, 170, 18);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(texture);
  texture.dispose();
  generator.dispose();
  return environment;
}

export function createOrb(host, { motion = true, loopSeconds = 0 } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    host.classList.add("orb-fallback");
    return { setMotion() {}, burst() {}, dispose() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setClearColor(0xf4f3f0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  const environment = createStudio(renderer);
  scene.environment = environment.texture;
  scene.environmentRotation.y = -0.36;

  const root = new THREE.Group();
  scene.add(root);
  const wave = { time: { value: 0.75 }, splashStart: { value: -100 }, loopPeriod: {value:loopSeconds} };

  // Three.js refracts the opaque pass through the front of the water film.
  // The softly lit core goes into that pass so it stays visible through the film.
  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xc7dce9,
    metalness: 0.07,
    roughness: 0.28,
    clearcoat: 0.44,
    clearcoatRoughness: 0.17,
    envMapIntensity: 1.08,
  });
  makeLiquidMaterial(coreMaterial, wave, { core: true });
  root.add(new THREE.Mesh(new THREE.SphereGeometry(1.29, 92, 68), coreMaterial));

  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.041,
    transmission: 0.98,
    thickness: 0.37,
    attenuationColor: 0xd9f1ff,
    attenuationDistance: 2.8,
    ior: 1.333,
    dispersion: 0.79,
    clearcoat: 0.42,
    clearcoatRoughness: 0.045,
    iridescence: 0.73,
    iridescenceIOR: 1.44,
    iridescenceThicknessMinimum: 145,
    iridescenceThicknessMaximum: 390,
    envMapIntensity: 1.9,
  });
  makeLiquidMaterial(waterMaterial, wave);
  root.add(new THREE.Mesh(new THREE.SphereGeometry(1.57, 144, 104), waterMaterial));
  scene.add(new THREE.AmbientLight(0xe8efff, 0.49));
  for (const [color, position, intensity] of [
    [0xeff7ff, [-3.5, 4.5, 5], 12],
    [0xa6dcff, [4, 1, 2], 9],
    [0xe7b8f4, [-1.5, -3, 2], 6],
  ]) {
    const light = new THREE.PointLight(color, intensity, 20);
    light.position.set(...position);
    scene.add(light);
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  let motionEnabled = motion;
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let dragId = null;
  let lastX = 0;
  let lastY = 0;
  let yaw = 0;
  let pitch = 0;
  let hoverX = 0;
  let hoverY = 0;

  function schedule() {
    if (!frame && width > 0 && height > 0 && !document.hidden) {
      frame = requestAnimationFrame(render);
    }
  }

  function render(now) {
    frame = 0;
    const dt = previous ? Math.min(0.09, (now - previous) / 1000) : 0;
    previous = now;
    if (motionEnabled) wave.time.value += dt;

    const time = wave.time.value;
    root.rotation.set(0.09 + pitch + hoverY * 0.12, yaw + (loopSeconds?0:0.18 * Math.sin(time * 0.32)), hoverX * 0.12);
    root.position.y = loopSeconds?0:0.043 * Math.sin(time * 0.73);
    renderer.render(scene, camera);
    if (motionEnabled) schedule();
    else previous = 0;
  }

  function resize() {
    const bounds = host.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    if (width <= 0 || height <= 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Fit the widest wave on narrow screens too.
    camera.position.z = 7.15 / Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
    schedule();
  }

  host.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    host.setPointerCapture(dragId);
    host.classList.add("dragging");
  }, options);
  host.addEventListener("pointermove", (event) => {
    if (!event.isPrimary || !width || !height) return;
    if (dragId === event.pointerId) {
      yaw += (event.clientX - lastX) * 0.006;
      pitch = Math.max(-0.9, Math.min(0.9, pitch + (event.clientY - lastY) * 0.004));
      lastX = event.clientX;
      lastY = event.clientY;
    } else if (motionEnabled) {
      const bounds = host.getBoundingClientRect();
      hoverX = (event.clientX - bounds.left) / width - 0.5;
      hoverY = (event.clientY - bounds.top) / height - 0.5;
    }
    schedule();
  }, options);
  const endDrag = (event) => {
    if (dragId !== event.pointerId) return;
    dragId = null;
    host.classList.remove("dragging");
  };
  host.addEventListener("pointerup", endDrag, options);
  host.addEventListener("pointercancel", endDrag, options);
  host.addEventListener("lostpointercapture", endDrag, options);
  host.addEventListener("pointerleave", () => {
    hoverX = hoverY = 0;
    schedule();
  }, options);
  document.addEventListener("visibilitychange", () => {
    previous = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      schedule();
    }
  }, options);

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    renderLoopFrame(seconds) {
      if(!loopSeconds)throw new Error("loopSeconds is required for deterministic export");
      motionEnabled=false;cancelAnimationFrame(frame);frame=0;previous=0;wave.time.value=seconds;root.rotation.set(0.09,0,0);root.position.y=0;renderer.render(scene,camera);
    },
    setMotion(enabled) {
      motionEnabled = enabled;
      schedule();
    },
    burst() {
      if (motionEnabled) wave.splashStart.value = wave.time.value;
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      events.abort();
      scene.traverse((object) => object.geometry?.dispose());
      coreMaterial.dispose();
      waterMaterial.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      host.classList.remove("dragging");
    },
  };
}

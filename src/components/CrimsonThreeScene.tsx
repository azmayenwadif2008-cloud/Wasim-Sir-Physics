import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

interface CrimsonThreeSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
}

// Pre-allocated math helpers (zero per-frame GC inside animation loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3(0, 1.8, 0);
const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function createRadialGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.35, midHex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTechGridTexture(accentHex: string, bgHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    for (let i = 0; i <= size; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

interface KeyframePose {
  t: number;
  pos: [number, number, number];
  look: [number, number, number];
}

const CAMERA_KEYFRAMES: KeyframePose[] = [
  { t: 0.0, pos: [0, 2.2, 13.5], look: [0, 1.8, 0] },
  { t: 0.25, pos: [4.2, 4.4, -34], look: [-5.8, 3.4, -46] },
  { t: 0.52, pos: [0, 2.6, -79], look: [0, 2.4, -95] },
  { t: 0.78, pos: [-4.6, 5.2, -130], look: [5.0, 3.8, -146] },
  { t: 1.0, pos: [0, 14.5, -158], look: [0, 2.8, -178] },
];

function sampleCameraPose(progress: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  const clamped = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    const a = CAMERA_KEYFRAMES[i];
    const b = CAMERA_KEYFRAMES[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const localT = (clamped - a.t) / (b.t - a.t);
      const eased = THREE.MathUtils.smoothstep(localT, 0, 1);
      outPos.set(
        THREE.MathUtils.lerp(a.pos[0], b.pos[0], eased),
        THREE.MathUtils.lerp(a.pos[1], b.pos[1], eased),
        THREE.MathUtils.lerp(a.pos[2], b.pos[2], eased),
      );
      outLook.set(
        THREE.MathUtils.lerp(a.look[0], b.look[0], eased),
        THREE.MathUtils.lerp(a.look[1], b.look[1], eased),
        THREE.MathUtils.lerp(a.look[2], b.look[2], eased),
      );
      return;
    }
  }
  const last = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];
  outPos.set(...last.pos);
  outLook.set(...last.look);
}

export function CrimsonThreeScene({ scrollProgressRef }: CrimsonThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060103);
    scene.fog = new THREE.FogExp2(0x090104, 0.02);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 260);
    camera.position.set(0, 2.2, 13.5);
    camera.lookAt(0, 1.8, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    // Studio reflection environment for brushed dark metallic monoliths
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Lighting Rig: Warm fiery key + Cool rim fill + corridor accents
    const hemiLight = new THREE.HemisphereLight(0xff4444, 0x120306, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xff5232, 2.4);
    keyLight.position.set(14, 24, 18);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-16, 12, -40);
    scene.add(rimLight);

    const heroPoint = new THREE.PointLight(0xff3318, 18, 34, 1.6);
    heroPoint.position.set(0, 2.2, 2);
    scene.add(heroPoint);

    const dualPoint = new THREE.PointLight(0xff1e2d, 22, 42, 1.5);
    dualPoint.position.set(0, 3.5, -94);
    scene.add(dualPoint);

    // Reflective Obsidian Horizon Floor with subtle red tech grid
    const floorTex = createTechGridTexture('rgba(239, 68, 68, 0.22)', '#070204');
    floorTex.repeat.set(36, 140);
    floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const floorGeo = new THREE.PlaneGeometry(110, 240);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0x160509,
      metalness: 0.78,
      roughness: 0.24,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.6, -88);
    scene.add(floor);

    // Zone 1: Hero Fiery Energy Core (Composite 4-part Group + Ember Cloud)
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 2.1, -0.5);
    scene.add(coreGroup);

    const coreTex = createTechGridTexture('rgba(255, 195, 110, 0.45)', '#b91c1c');
    coreTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const innerSphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 40, 40),
      new THREE.MeshStandardMaterial({
        map: coreTex,
        color: 0xff3c1f,
        emissive: 0xff2200,
        emissiveIntensity: 2.2,
        roughness: 0.22,
        metalness: 0.35,
      }),
    );
    coreGroup.add(innerSphere);

    const outerCage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.75, 1),
      new THREE.MeshBasicMaterial({
        color: 0xff6b3d,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
      }),
    );
    coreGroup.add(outerCage);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.5,
      metalness: 0.85,
      roughness: 0.2,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.06, 16, 80), ringMat);
    ring1.rotation.x = Math.PI / 3;
    coreGroup.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.045, 16, 80), ringMat);
    ring2.rotation.y = Math.PI / 4;
    coreGroup.add(ring2);

    // Floating Particle Sparks around Hero Core & Corridor
    const particleCount = 900;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      if (i < 420) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 3.1 + Math.random() * 4.5;
        pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pPositions[i * 3 + 1] = 2.1 + r * Math.sin(phi) * Math.sin(theta) * 0.85;
        pPositions[i * 3 + 2] = -0.5 + r * Math.cos(phi);
      } else {
        pPositions[i * 3] = (Math.random() - 0.5) * 32;
        pPositions[i * 3 + 1] = -0.8 + Math.random() * 14;
        pPositions[i * 3 + 2] = -15 - Math.random() * 155;
      }
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const emberTex = createRadialGlowTexture('rgba(255,245,210,1)', 'rgba(255,48,20,0.85)');
    const particleMat = new THREE.PointsMaterial({
      size: 0.34,
      map: emberTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Zone 2 & 4: Towering Crimson Monolith Corridor via InstancedMesh
    const towerCount = 88;
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x160407,
      metalness: 0.82,
      roughness: 0.28,
      emissive: 0x45060b,
      emissiveIntensity: 0.45,
    });
    const towersMesh = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);

    const glowStripGeo = new THREE.BoxGeometry(0.16, 1, 0.16);
    const glowStripMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
    const glowStripsMesh = new THREE.InstancedMesh(glowStripGeo, glowStripMat, towerCount);

    for (let i = 0; i < towerCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const z = -18 - row * 3.6 + (Math.random() - 0.5) * 1.4;
      const laneOffset = 7.5 + (i % 3) * 3.2;
      const x = side * laneOffset;
      const h = 6 + ((i * 7) % 13) * 1.1;
      const w = 2.2 + (i % 3) * 0.9;
      const d = 2.2 + ((i + 1) % 3) * 0.8;

      _dummyObj.position.set(x, h / 2 - 1.6, z);
      _dummyObj.scale.set(w, h, d);
      _dummyObj.updateMatrix();
      towersMesh.setMatrixAt(i, _dummyObj.matrix);

      _tmpColor.setHSL(0.98, 0.65, 0.06 + (i % 4) * 0.015);
      towersMesh.setColorAt(i, _tmpColor);

      // Matching inner glowing vertical beacon strip facing the center corridor
      _dummyObj.position.set(x - side * (w * 0.48), h / 2 - 1.6, z + d * 0.35);
      _dummyObj.scale.set(1, h * 0.85, 1);
      _dummyObj.updateMatrix();
      glowStripsMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    towersMesh.instanceMatrix.needsUpdate = true;
    if (towersMesh.instanceColor) towersMesh.instanceColor.needsUpdate = true;
    towersMesh.computeBoundingSphere();
    glowStripsMesh.instanceMatrix.needsUpdate = true;
    glowStripsMesh.computeBoundingSphere();

    scene.add(towersMesh);
    scene.add(glowStripsMesh);

    // Center Crimson Laser Guide Beam Running Down Corridor
    const laserGeo = new THREE.CylinderGeometry(0.055, 0.055, 145, 12);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xff2929,
      transparent: true,
      opacity: 0.9,
    });
    const centerLaser = new THREE.Mesh(laserGeo, laserMat);
    centerLaser.rotation.x = Math.PI / 2;
    centerLaser.position.set(0, 2.4, -88);
    scene.add(centerLaser);

    // Zone 3: Twin Orbiting Physics Spheres Connected by Cross Laser (z = -95)
    const twinGroup = new THREE.Group();
    twinGroup.position.set(0, 2.5, -95);
    scene.add(twinGroup);

    const sphereLeft = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 36, 36),
      new THREE.MeshStandardMaterial({
        map: coreTex,
        color: 0xff2b2b,
        emissive: 0xdc1414,
        emissiveIntensity: 1.85,
        metalness: 0.45,
        roughness: 0.25,
      }),
    );
    sphereLeft.position.set(-4.2, 0.3, 0);
    twinGroup.add(sphereLeft);

    const sphereRightTex = createTechGridTexture('rgba(226, 232, 240, 0.45)', '#0f172a');
    sphereRightTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const sphereRight = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 36, 36),
      new THREE.MeshStandardMaterial({
        map: sphereRightTex,
        color: 0x94a3b8,
        emissive: 0x991b1b,
        emissiveIntensity: 0.55,
        metalness: 0.88,
        roughness: 0.16,
      }),
    );
    sphereRight.position.set(4.2, -0.1, 0);
    twinGroup.add(sphereRight);

    const twinBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 8.4, 12),
      new THREE.MeshBasicMaterial({ color: 0xff3b3b }),
    );
    twinBridge.rotation.z = Math.PI / 2;
    twinBridge.position.set(0, 0.1, 0);
    twinGroup.add(twinBridge);

    // Optional Post-Processing Bloom on GPU devices
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.72,
        0.48,
        0.58,
      );
      composer.addPass(bloomPass);
    }

    // Subtle pointer parallax
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 0.9;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 0.45;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let dampedProgress = scrollProgressRef.current;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      dampedProgress = THREE.MathUtils.damp(
        dampedProgress,
        scrollProgressRef.current,
        5.2,
        delta,
      );

      sampleCameraPose(dampedProgress, _camTargetPos, _camTargetLook);

      // Gentle pointer parallax added on top of scroll path
      _camTargetPos.x += pointerX;
      _camTargetPos.y -= pointerY * 0.6;

      camera.position.lerp(_camTargetPos, 1 - Math.exp(-8 * delta));
      _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-8 * delta));
      camera.lookAt(_camCurrentLook);

      // Living procedural motion
      coreGroup.rotation.y = elapsed * 0.24;
      outerCage.rotation.x = elapsed * 0.18;
      ring1.rotation.z = elapsed * 0.42;
      ring2.rotation.x = -elapsed * 0.35;
      particles.rotation.y = elapsed * 0.03;

      sphereLeft.rotation.y = elapsed * 0.32;
      sphereRight.rotation.y = -elapsed * 0.28;

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);

      floorTex.dispose();
      coreTex.dispose();
      emberTex.dispose();
      sphereRightTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      innerSphere.geometry.dispose();
      (innerSphere.material as THREE.Material).dispose();
      outerCage.geometry.dispose();
      (outerCage.material as THREE.Material).dispose();
      ring1.geometry.dispose();
      ring2.geometry.dispose();
      ringMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      towerGeo.dispose();
      towerMat.dispose();
      glowStripGeo.dispose();
      glowStripMat.dispose();
      laserGeo.dispose();
      laserMat.dispose();
      sphereLeft.geometry.dispose();
      (sphereLeft.material as THREE.Material).dispose();
      sphereRight.geometry.dispose();
      (sphereRight.material as THREE.Material).dispose();
      twinBridge.geometry.dispose();
      (twinBridge.material as THREE.Material).dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 pointer-events-none bg-[#060103]"
      aria-hidden="true"
    />
  );
}

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

interface CrimsonThreeSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
}

// Pre-allocated math helpers (zero per-frame GC inside animation loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3(0, 2.1, -1);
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

// 5 distinct landmarks spanning z = 0 down to z = -214 with close heroic framing
const CAMERA_KEYFRAMES: KeyframePose[] = [
  { t: 0.0, pos: [0, 2.1, 12.8], look: [0, 2.5, -0.5] },
  { t: 0.25, pos: [2.8, 3.6, -35.5], look: [-3.0, 3.2, -50] },
  { t: 0.5, pos: [0, 2.8, -86], look: [0, 2.8, -102] },
  { t: 0.75, pos: [-2.8, 4.1, -142.5], look: [3.0, 3.8, -158] },
  { t: 1.0, pos: [0, 6.2, -195], look: [0, 3.2, -214] },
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

    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050102);
    scene.fog = new THREE.FogExp2(0x070103, 0.01);

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 320);
    camera.position.set(0, 2.1, 12.8);
    camera.lookAt(0, 2.2, -1);

    const isCompact = width < 900 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCompact,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      // Graceful fallback: CSS crimson energy core backdrop remains visible without WebGL
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : isCompact ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    );
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    // Custom dark-crimson PMREM environment (keeps obsidian surfaces rich red-black, zero white floor wash)
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const crimsonEnvScene = new THREE.Scene();
      crimsonEnvScene.background = new THREE.Color(0x060102);
      const envPanelGeo = new THREE.PlaneGeometry(18, 18);
      const envCrimsonMat = new THREE.MeshBasicMaterial({ color: 0x7f1116, side: THREE.DoubleSide });
      const envEmberMat = new THREE.MeshBasicMaterial({ color: 0xd92616, side: THREE.DoubleSide });
      const envTop = new THREE.Mesh(envPanelGeo, envCrimsonMat);
      envTop.position.set(0, 12, 0);
      envTop.rotation.x = Math.PI / 2;
      const envLeft = new THREE.Mesh(envPanelGeo, envEmberMat);
      envLeft.position.set(-14, 4, 0);
      envLeft.rotation.y = Math.PI / 2;
      const envRight = new THREE.Mesh(envPanelGeo, envEmberMat);
      envRight.position.set(14, 4, 0);
      envRight.rotation.y = -Math.PI / 2;
      crimsonEnvScene.add(envTop, envLeft, envRight);
      envTarget = pmremGenerator.fromScene(crimsonEnvScene, 0.06);
      scene.environment = envTarget.texture;
      envPanelGeo.dispose();
      envCrimsonMat.dispose();
      envEmberMat.dispose();
      pmremGenerator.dispose();
    } catch {
      envTarget = null;
    }

    // Multi-point studio + corridor crimson lighting rig
    const hemiLight = new THREE.HemisphereLight(0xff4444, 0x100205, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xff5232, 1.85);
    keyLight.position.set(14, 24, 18);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb91c1c, 0.6);
    rimLight.position.set(-16, 14, -90);
    scene.add(rimLight);

    const heroPoint = new THREE.PointLight(0xff3818, 18, 36, 1.45);
    heroPoint.position.set(0, 2.7, 2.5);
    scene.add(heroPoint);

    const cubePoint = new THREE.PointLight(0xff4218, 24, 38, 1.4);
    cubePoint.position.set(-3.0, 3.6, -47);
    scene.add(cubePoint);

    const dualPoint = new THREE.PointLight(0xff3818, 26, 46, 1.4);
    dualPoint.position.set(0, 3.6, -98);
    scene.add(dualPoint);

    const helixPoint = new THREE.PointLight(0xff4218, 26, 44, 1.4);
    helixPoint.position.set(3.0, 4.2, -154);
    scene.add(helixPoint);

    const nexusPoint = new THREE.PointLight(0xff3618, 30, 56, 1.35);
    nexusPoint.position.set(0, 5.5, -210);
    scene.add(nexusPoint);

    // Reflective Obsidian Horizon Floor spanning entire corridor
    const floorTex = createTechGridTexture('rgba(220, 38, 38, 0.24)', '#050102');
    floorTex.repeat.set(40, 180);
    floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const floorGeo = new THREE.PlaneGeometry(130, 310);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0x100205,
      metalness: 0.62,
      roughness: 0.34,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.6, -120);
    scene.add(floor);

    // ZONE 0 (z = -0.5): Luminous Fiery Golden-Crimson Hero Core
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 2.65, -0.5);
    scene.add(coreGroup);

    const coreTex = createTechGridTexture('rgba(255, 195, 110, 0.45)', '#b91c1c');
    coreTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const innerSphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 40, 40),
      new THREE.MeshStandardMaterial({
        map: coreTex,
        color: 0xff4518,
        emissive: 0xff2b00,
        emissiveIntensity: 2.15,
        roughness: 0.24,
        metalness: 0.32,
      }),
    );
    coreGroup.add(innerSphere);

    const outerCage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.75, 1),
      new THREE.MeshBasicMaterial({
        color: 0xff6b3d,
        wireframe: true,
        transparent: true,
        opacity: 0.38,
      }),
    );
    coreGroup.add(outerCage);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xdc2626,
      emissiveIntensity: 1.55,
      metalness: 0.78,
      roughness: 0.22,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.06, 16, 80), ringMat);
    ring1.rotation.x = Math.PI / 3;
    coreGroup.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.045, 16, 80), ringMat);
    ring2.rotation.y = Math.PI / 4;
    coreGroup.add(ring2);

    // ZONE 1 (z = -50): Luminous Quantum Cube Matrix with Golden-Crimson Rings & Cage (Stage 01/03)
    const cubeCluster = new THREE.Group();
    cubeCluster.position.set(-3.0, 3.2, -50);
    scene.add(cubeCluster);

    const subCubeGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
    const subCubeDarkMat = new THREE.MeshStandardMaterial({
      color: 0x3b070c,
      metalness: 0.78,
      roughness: 0.22,
      emissive: 0x991114,
      emissiveIntensity: 0.95,
    });
    const subCubeGlowMat = new THREE.MeshStandardMaterial({
      map: coreTex,
      color: 0xff5a1f,
      emissive: 0xff2b00,
      emissiveIntensity: 2.25,
      metalness: 0.3,
      roughness: 0.22,
    });

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const isGlow = (Math.abs(x) + Math.abs(y) + Math.abs(z)) % 2 === 0;
          const block = new THREE.Mesh(subCubeGeo, isGlow ? subCubeGlowMat : subCubeDarkMat);
          block.position.set(x * 1.15, y * 1.15, z * 1.15);
          cubeCluster.add(block);
        }
      }
    }

    const cubeWireMat = new THREE.MeshBasicMaterial({
      color: 0xff7b3d,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    });
    const cubeCage = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.4, 4.4), cubeWireMat);
    cubeCluster.add(cubeCage);

    const cubeRing1 = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.055, 16, 72), ringMat);
    cubeRing1.rotation.x = Math.PI / 3;
    const cubeRing2 = new THREE.Mesh(new THREE.TorusGeometry(4.15, 0.045, 16, 72), ringMat);
    cubeRing2.rotation.y = Math.PI / 4;
    cubeCluster.add(cubeRing1, cubeRing2);

    // ZONE 2 (z = -102): Radiant Twin Golden-Crimson Plasma Spheres & Beam (Stage 02/03)
    const twinGroup = new THREE.Group();
    twinGroup.position.set(0, 2.75, -102);
    scene.add(twinGroup);

    const sphereLeft = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 36, 36),
      new THREE.MeshStandardMaterial({
        map: coreTex,
        color: 0xff4518,
        emissive: 0xff2b00,
        emissiveIntensity: 2.25,
        metalness: 0.32,
        roughness: 0.24,
      }),
    );
    sphereLeft.position.set(-4.1, 0.3, 0);
    twinGroup.add(sphereLeft);

    const twinCageGeo = new THREE.IcosahedronGeometry(2.45, 1);
    const twinLeftCage = new THREE.Mesh(twinCageGeo, cubeWireMat);
    twinLeftCage.position.copy(sphereLeft.position);
    const twinRingGeo = new THREE.TorusGeometry(2.85, 0.05, 16, 72);
    const twinLeftRing = new THREE.Mesh(twinRingGeo, ringMat);
    twinLeftRing.position.copy(sphereLeft.position);
    twinLeftRing.rotation.x = Math.PI / 3;
    twinGroup.add(twinLeftCage, twinLeftRing);

    const sphereRightTex = createTechGridTexture('rgba(255, 224, 130, 0.5)', '#b45309');
    sphereRightTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const sphereRight = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 36, 36),
      new THREE.MeshStandardMaterial({
        map: sphereRightTex,
        color: 0xfbbf24,
        emissive: 0xff6a00,
        emissiveIntensity: 2.05,
        metalness: 0.35,
        roughness: 0.22,
      }),
    );
    sphereRight.position.set(4.1, -0.05, 0);
    twinGroup.add(sphereRight);

    const twinRightCage = new THREE.Mesh(twinCageGeo, cubeWireMat);
    twinRightCage.position.copy(sphereRight.position);
    const twinRightRing = new THREE.Mesh(twinRingGeo, ringMat);
    twinRightRing.position.copy(sphereRight.position);
    twinRightRing.rotation.y = Math.PI / 3;
    twinGroup.add(twinRightCage, twinRightRing);

    const twinBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 8.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xff6a1a }),
    );
    twinBridge.rotation.z = Math.PI / 2;
    twinBridge.position.set(0, 0.12, 0);
    twinGroup.add(twinBridge);

    const pulseOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe066 }),
    );
    pulseOrb.position.set(0, 0.12, 0);
    twinGroup.add(pulseOrb);

    // ZONE 3 (z = -158): Radiant Helical Plasma Standing-Wave Citadel (Stage 03/03)
    const helixGroup = new THREE.Group();
    helixGroup.position.set(3.0, 3.8, -158);
    scene.add(helixGroup);

    const helixCoreGeo = new THREE.CylinderGeometry(0.55, 0.55, 9.2, 24);
    const helixCoreMat = new THREE.MeshStandardMaterial({
      map: coreTex,
      color: 0xff4518,
      emissive: 0xff2b00,
      emissiveIntensity: 2.15,
      roughness: 0.24,
      metalness: 0.3,
    });
    const helixCore = new THREE.Mesh(helixCoreGeo, helixCoreMat);
    helixGroup.add(helixCore);

    const helixShellGeo = new THREE.CylinderGeometry(2.5, 2.5, 9.2, 14, 4, true);
    const helixShell = new THREE.Mesh(helixShellGeo, cubeWireMat);
    helixGroup.add(helixShell);

    const goldNodeMat = new THREE.MeshStandardMaterial({
      map: sphereRightTex,
      color: 0xfbbf24,
      emissive: 0xff6a00,
      emissiveIntensity: 2.1,
      metalness: 0.35,
      roughness: 0.2,
    });

    const helixNodeGeo = new THREE.OctahedronGeometry(0.55, 0);
    const helixBeamGeo = new THREE.CylinderGeometry(0.05, 0.05, 3.8, 8);
    helixBeamGeo.rotateZ(Math.PI / 2);

    for (let k = 0; k < 14; k++) {
      const angle = k * 0.48;
      const yPos = (k - 6.5) * 0.65;
      const r = 1.9;

      const n1 = new THREE.Mesh(helixNodeGeo, subCubeGlowMat);
      n1.position.set(Math.cos(angle) * r, yPos, Math.sin(angle) * r);
      helixGroup.add(n1);

      const n2 = new THREE.Mesh(helixNodeGeo, goldNodeMat);
      n2.position.set(-Math.cos(angle) * r, yPos, -Math.sin(angle) * r);
      helixGroup.add(n2);

      const bar = new THREE.Mesh(helixBeamGeo, subCubeDarkMat);
      bar.position.set(0, yPos, 0);
      bar.rotation.y = -angle;
      helixGroup.add(bar);
    }

    const helixRingGeo = new THREE.TorusGeometry(2.95, 0.055, 14, 68);
    const helixRing1 = new THREE.Mesh(helixRingGeo, ringMat);
    helixRing1.rotation.x = Math.PI / 2.6;
    const helixRing2 = new THREE.Mesh(helixRingGeo, ringMat);
    helixRing2.rotation.x = -Math.PI / 2.6;
    helixRing2.rotation.y = Math.PI / 4;
    helixGroup.add(helixRing1, helixRing2);

    // ZONE 4 (z = -214): Colossal Luminous Observatory Sun-Nexus Gyroscope (Stage 04 Finale)
    const nexusGroup = new THREE.Group();
    nexusGroup.position.set(0, 3.2, -214);
    scene.add(nexusGroup);

    const nexusCore = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 40, 40),
      new THREE.MeshStandardMaterial({
        map: coreTex,
        color: 0xff4518,
        emissive: 0xff2b00,
        emissiveIntensity: 2.35,
        roughness: 0.22,
        metalness: 0.3,
      }),
    );
    nexusGroup.add(nexusCore);

    const nexusCage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.35, 1),
      cubeWireMat,
    );
    nexusGroup.add(nexusCage);

    const nexusRingA = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.12, 16, 90), ringMat);
    const nexusRingB = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.095, 16, 90), ringMat);
    const nexusRingC = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.075, 16, 90), ringMat);
    nexusRingB.rotation.x = Math.PI / 3;
    nexusRingC.rotation.y = Math.PI / 3;
    nexusGroup.add(nexusRingA, nexusRingB, nexusRingC);

    // Floating Golden-Crimson Ember Sparks clustered brightly around ALL 5 Landmarks + corridor
    const particleCount = 1900;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      if (i < 320) {
        const r = 3.1 + Math.random() * 3.1;
        pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pPositions[i * 3 + 1] = 2.65 + r * Math.sin(phi) * Math.sin(theta) * 0.85;
        pPositions[i * 3 + 2] = -0.8 + r * Math.cos(phi) * 0.7;
      } else if (i < 560) {
        const r = 3.3 + Math.random() * 3.2;
        pPositions[i * 3] = -3.0 + r * Math.sin(phi) * Math.cos(theta);
        pPositions[i * 3 + 1] = 3.2 + r * Math.sin(phi) * Math.sin(theta) * 0.85;
        pPositions[i * 3 + 2] = -50 + r * Math.cos(phi) * 0.85;
      } else if (i < 820) {
        const cx = i % 2 === 0 ? -4.1 : 4.1;
        const r = 2.6 + Math.random() * 2.8;
        pPositions[i * 3] = cx + r * Math.sin(phi) * Math.cos(theta);
        pPositions[i * 3 + 1] = 2.75 + r * Math.sin(phi) * Math.sin(theta) * 0.85;
        pPositions[i * 3 + 2] = -102 + r * Math.cos(phi) * 0.85;
      } else if (i < 1060) {
        const r = 2.6 + Math.random() * 3.1;
        pPositions[i * 3] = 3.0 + r * Math.sin(phi) * Math.cos(theta);
        pPositions[i * 3 + 1] = 3.8 + (Math.random() - 0.5) * 9.5;
        pPositions[i * 3 + 2] = -158 + r * Math.sin(theta);
      } else if (i < 1380) {
        const r = 3.7 + Math.random() * 4.2;
        pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pPositions[i * 3 + 1] = 3.2 + r * Math.sin(phi) * Math.sin(theta) * 0.85;
        pPositions[i * 3 + 2] = -214 + r * Math.cos(phi) * 0.85;
      } else {
        pPositions[i * 3] = (Math.random() - 0.5) * 32;
        pPositions[i * 3 + 1] = -0.8 + Math.random() * 14;
        pPositions[i * 3 + 2] = -14 - Math.random() * 226;
      }
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const emberTex = createRadialGlowTexture('rgba(255, 225, 130, 0.95)', 'rgba(255, 42, 18, 0.8)');
    const particleMat = new THREE.PointsMaterial({
      size: 0.22,
      map: emberTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Towering Crimson Monolith Corridor spanning z = -16 to -238 via InstancedMesh
    const towerCount = 124;
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x160407,
      metalness: 0.82,
      roughness: 0.28,
      emissive: 0x45060b,
      emissiveIntensity: 0.5,
    });
    const towersMesh = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);

    const glowStripGeo = new THREE.BoxGeometry(0.18, 1, 0.18);
    const glowStripMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
    const glowStripsMesh = new THREE.InstancedMesh(glowStripGeo, glowStripMat, towerCount);

    for (let i = 0; i < towerCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const z = -16 - row * 3.6 + (Math.random() - 0.5) * 1.4;
      const laneOffset = 8.4 + (i % 3) * 3.2;
      const x = side * laneOffset;
      const h = 6 + ((i * 7) % 13) * 1.15;
      const w = 2.2 + (i % 3) * 0.9;
      const d = 2.2 + ((i + 1) % 3) * 0.8;

      _dummyObj.position.set(x, h / 2 - 1.6, z);
      _dummyObj.scale.set(w, h, d);
      _dummyObj.updateMatrix();
      towersMesh.setMatrixAt(i, _dummyObj.matrix);

      _tmpColor.setHSL(0.98, 0.65, 0.06 + (i % 4) * 0.015);
      towersMesh.setColorAt(i, _tmpColor);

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

    // 14 Glowing Flight Gates from z = -18 down to z = -226
    const gateCount = 14;
    const gateGeo = new THREE.TorusGeometry(6.8, 0.065, 8, 4);
    gateGeo.rotateZ(Math.PI / 4);
    const gateMat = new THREE.MeshBasicMaterial({
      color: 0xff2b2b,
      transparent: true,
      opacity: 0.42,
    });
    const gatesMesh = new THREE.InstancedMesh(gateGeo, gateMat, gateCount);
    for (let g = 0; g < gateCount; g++) {
      _dummyObj.position.set(0, 3.0, -18 - g * 16);
      _dummyObj.scale.set(1.28, 1.0, 1.0);
      _dummyObj.updateMatrix();
      gatesMesh.setMatrixAt(g, _dummyObj.matrix);
    }
    gatesMesh.instanceMatrix.needsUpdate = true;
    gatesMesh.computeBoundingSphere();
    scene.add(gatesMesh);

    // Center Crimson Laser Guide Beam Running Full Corridor Length
    const laserGeo = new THREE.CylinderGeometry(0.055, 0.055, 215, 12);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xff2929,
      transparent: true,
      opacity: 0.88,
    });
    const centerLaser = new THREE.Mesh(laserGeo, laserMat);
    centerLaser.rotation.x = Math.PI / 2;
    centerLaser.position.set(0, 2.4, -120);
    scene.add(centerLaser);

    // Post-Processing Bloom on desktop GPU only (half-res for high FPS); mobile uses crisp native render
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl && !isCompact) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.58,
        0.42,
        0.62,
      );
      composer.addPass(bloomPass);
    }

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
        4.2,
        delta,
      );

      sampleCameraPose(dampedProgress, _camTargetPos, _camTargetLook);
      _camTargetPos.x += pointerX;
      _camTargetPos.y -= pointerY * 0.6;

      camera.position.lerp(_camTargetPos, 1 - Math.exp(-5.5 * delta));
      _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-5.5 * delta));
      camera.lookAt(_camCurrentLook);

      // Living procedural motion across all 5 radiant zones
      coreGroup.rotation.y = elapsed * 0.25;
      outerCage.rotation.x = elapsed * 0.18;
      ring1.rotation.z = elapsed * 0.42;
      ring2.rotation.x = -elapsed * 0.35;
      particles.position.y = Math.sin(elapsed * 0.65) * 0.22;

      cubeCluster.rotation.y = elapsed * 0.32;
      cubeCluster.rotation.x = Math.sin(elapsed * 0.5) * 0.18;
      cubeRing1.rotation.z = elapsed * 0.42;
      cubeRing2.rotation.x = -elapsed * 0.36;

      sphereLeft.rotation.y = elapsed * 0.35;
      sphereRight.rotation.y = -elapsed * 0.3;
      twinLeftCage.rotation.x = elapsed * 0.22;
      twinRightCage.rotation.z = -elapsed * 0.22;
      twinLeftRing.rotation.z = elapsed * 0.45;
      twinRightRing.rotation.x = -elapsed * 0.45;
      pulseOrb.position.x = Math.sin(elapsed * 2.4) * 3.3;

      helixGroup.rotation.y = elapsed * 0.38;
      helixRing1.rotation.z = elapsed * 0.4;
      helixRing2.rotation.z = -elapsed * 0.4;

      nexusCore.rotation.y = elapsed * 0.45;
      nexusCage.rotation.x = elapsed * 0.2;
      nexusRingA.rotation.z = elapsed * 0.35;
      nexusRingB.rotation.y = -elapsed * 0.42;
      nexusRingC.rotation.x = elapsed * 0.3;

      if (!document.hidden) {
        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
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
      subCubeGeo.dispose();
      subCubeDarkMat.dispose();
      subCubeGlowMat.dispose();
      cubeWireMat.dispose();
      cubeCage.geometry.dispose();
      cubeRing1.geometry.dispose();
      cubeRing2.geometry.dispose();
      twinCageGeo.dispose();
      twinRingGeo.dispose();
      helixCoreGeo.dispose();
      helixCoreMat.dispose();
      helixShellGeo.dispose();
      goldNodeMat.dispose();
      helixNodeGeo.dispose();
      helixBeamGeo.dispose();
      helixRingGeo.dispose();
      nexusCore.geometry.dispose();
      (nexusCore.material as THREE.Material).dispose();
      nexusCage.geometry.dispose();
      nexusRingA.geometry.dispose();
      nexusRingB.geometry.dispose();
      nexusRingC.geometry.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      towerGeo.dispose();
      towerMat.dispose();
      glowStripGeo.dispose();
      glowStripMat.dispose();
      gateGeo.dispose();
      gateMat.dispose();
      laserGeo.dispose();
      laserMat.dispose();
      sphereLeft.geometry.dispose();
      (sphereLeft.material as THREE.Material).dispose();
      sphereRight.geometry.dispose();
      (sphereRight.material as THREE.Material).dispose();
      twinBridge.geometry.dispose();
      (twinBridge.material as THREE.Material).dispose();
      pulseOrb.geometry.dispose();
      (pulseOrb.material as THREE.Material).dispose();
      envTarget?.dispose();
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
      className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_50%_40%,rgba(220,38,38,0.42)_0%,rgba(127,17,22,0.22)_34%,#050102_72%)]"
      aria-hidden="true"
    />
  );
}

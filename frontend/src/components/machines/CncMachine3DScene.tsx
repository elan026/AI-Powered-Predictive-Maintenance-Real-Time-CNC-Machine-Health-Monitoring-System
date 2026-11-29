import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Hand, Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { Machine } from '@/types';
import { cn } from '@/lib/utils';

interface CncMachine3DSceneProps {
  machine: Machine;
  viewAngle: 'Front' | 'Left' | 'Top';
  layer: 'External' | 'Internal';
}

const CAMERA_PRESETS: Record<
  'Front' | 'Left' | 'Top',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  Front: { pos: [2.85, 2.05, 5.75], target: [0.35, 1.05, 0.05] },
  Left: { pos: [-5.6, 2.05, 2.95], target: [-0.85, 1.1, 0] },
  Top: { pos: [0.35, 7.2, 2.1], target: [0.35, 0.9, 0] },
};

function createBrushedSteelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#cfd6de');
    grad.addColorStop(0.5, '#bcc4ce');
    grad.addColorStop(1, '#d8dfe6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Fine horizontal brushed grain lines
    for (let i = 0; i < 2400; i++) {
      const y = Math.random() * 512;
      const x = Math.random() * 512;
      const len = 30 + Math.random() * 140;
      const alpha = 0.03 + Math.random() * 0.07;
      ctx.fillStyle =
        Math.random() > 0.5
          ? `rgba(255,255,255,${alpha})`
          : `rgba(71,85,105,${alpha})`;
      ctx.fillRect(x, y, len, 1);
    }

    // Subtle panel seams
    ctx.strokeStyle = 'rgba(51,65,85,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 504, 504);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTSlotTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d3dae2';
    ctx.fillRect(0, 0, 128, 128);
    // Longitudinal T-slot channels
    [22, 60, 98].forEach((x) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x, 0, 8, 128);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 2, 0, 2, 128);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConveyorBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(x, 0, 3, 256);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x + 3, 0, 2, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function CncMachine3DScene({
  machine,
  viewAngle,
  layer,
}: CncMachine3DSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [dragMode, setDragMode] = useState<'orbit' | 'pan'>('orbit');
  const [touchpadOrbit, setTouchpadOrbit] = useState<boolean>(true);
  const [resetCounter, setResetCounter] = useState(0);

  const machineRef = useRef(machine);
  machineRef.current = machine;

  const layerRef = useRef(layer);
  layerRef.current = layer;

  const dragModeRef = useRef(dragMode);
  dragModeRef.current = dragMode;

  const touchpadOrbitRef = useRef(touchpadOrbit);
  touchpadOrbitRef.current = touchpadOrbit;

  const zoomActionRef = useRef<((factor: number) => void) | null>(null);

  const cameraTargetRef = useRef(CAMERA_PRESETS[viewAngle]);
  const shouldAnimateCameraRef = useRef(true);

  useEffect(() => {
    cameraTargetRef.current = CAMERA_PRESETS[viewAngle];
    shouldAnimateCameraRef.current = true;
  }, [viewAngle, resetCounter]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.userSelect = 'none';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dfe5ec');
    scene.fog = new THREE.Fog('#dfe5ec', 14, 28);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    const initialPreset = CAMERA_PRESETS[viewAngle];
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.rotateSpeed = 0.85;
    controls.panSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.minDistance = 2.6;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.target.set(...initialPreset.target);
    controls.update();

    const stopLerp = () => {
      shouldAnimateCameraRef.current = false;
    };
    controls.addEventListener('start', stopLerp);

    // Touchpad two-finger drag support (allows rotating 3D scene via touchpad swipe, pinch still zooms)
    const spherical = new THREE.Spherical();
    const offsetVec = new THREE.Vector3();

    const applyZoomFactor = (factor: number) => {
      shouldAnimateCameraRef.current = false;
      offsetVec.copy(camera.position).sub(controls.target);
      const nextDist = Math.min(
        controls.maxDistance,
        Math.max(controls.minDistance, offsetVec.length() * factor)
      );
      offsetVec.setLength(nextDist);
      camera.position.copy(controls.target).add(offsetVec);
      controls.update();
    };
    zoomActionRef.current = applyZoomFactor;

    const handleWheel = (e: WheelEvent) => {
      const useTouchpadOrbit =
        !e.ctrlKey && (touchpadOrbitRef.current || Math.abs(e.deltaX) > 0);
      if (!useTouchpadOrbit) return;

      e.preventDefault();
      e.stopPropagation();
      shouldAnimateCameraRef.current = false;

      offsetVec.copy(camera.position).sub(controls.target);
      spherical.setFromVector3(offsetVec);
      spherical.theta -= e.deltaX * 0.0045;
      spherical.phi = Math.min(
        controls.maxPolarAngle,
        Math.max(0.18, spherical.phi - e.deltaY * 0.0045)
      );
      offsetVec.setFromSpherical(spherical);
      camera.position.copy(controls.target).add(offsetVec);
      controls.update();
    };
    renderer.domElement.addEventListener('wheel', handleWheel, {
      passive: false,
      capture: true,
    });

    // Cleanroom Studio Lighting
    const hemiLight = new THREE.HemisphereLight('#ffffff', '#94a3b8', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.65);
    keyLight.position.set(5.5, 8.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -4;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#e2e8f0', 0.65);
    fillLight.position.set(-6, 4, 4);
    scene.add(fillLight);

    // Cleanroom Back Wall + Gloss Epoxy Floor (matches photo studio atmosphere)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 26),
      new THREE.MeshStandardMaterial({
        color: '#d5dde6',
        roughness: 0.42,
        metalness: 0.12,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 12),
      new THREE.MeshStandardMaterial({
        color: '#e6ebf1',
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    backWall.position.set(0, 5.5, -5.2);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const baseboard = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.18, 0.06),
      new THREE.MeshStandardMaterial({ color: '#c4cdd8', roughness: 0.7 })
    );
    baseboard.position.set(0, 0.09, -5.18);
    scene.add(baseboard);

    // Procedural Textures & PBR Materials
    const steelTex = createBrushedSteelTexture();
    const tSlotTex = createTSlotTexture();
    const beltTex = createConveyorBeltTexture();

    const brushedSteelMat = new THREE.MeshStandardMaterial({
      map: steelTex,
      color: '#d4dce4',
      metalness: 0.84,
      roughness: 0.28,
      transparent: true,
      opacity: 1,
    });
    const steelDarkAccentMat = new THREE.MeshStandardMaterial({
      map: steelTex,
      color: '#9ca7b4',
      metalness: 0.86,
      roughness: 0.3,
      transparent: true,
      opacity: 1,
    });
    const darkAnodizedMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      metalness: 0.55,
      roughness: 0.42,
    });
    const chamberInteriorMat = new THREE.MeshStandardMaterial({
      color: '#e5e7eb',
      metalness: 0.32,
      roughness: 0.48,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      metalness: 0.05,
      reflectivity: 0.9,
    });
    const extrusionMat = new THREE.MeshStandardMaterial({
      map: tSlotTex,
      color: '#d8e0e8',
      metalness: 0.78,
      roughness: 0.28,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      metalness: 0.94,
      roughness: 0.14,
    });
    const beltMat = new THREE.MeshStandardMaterial({
      map: beltTex,
      color: '#252f3f',
      roughness: 0.82,
      metalness: 0.08,
    });
    const blueHoseMat = new THREE.MeshStandardMaterial({
      color: '#2563eb',
      roughness: 0.35,
      metalness: 0.1,
    });
    const blackHoseMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.65,
      metalness: 0.15,
    });
    const spindleHeatMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.88,
      roughness: 0.2,
      emissive: new THREE.Color('#000000'),
      emissiveIntensity: 0.35,
    });

    // =========================================================
    // 1. CNC MACHINING CENTER (Left: centered around x = -1.42)
    // =========================================================
    const cncGroup = new THREE.Group();
    cncGroup.position.set(-1.42, 0, 0);
    scene.add(cncGroup);

    // Side chip/coolant tray sticking out at rear-left (matches photo)
    const coolantTray = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.2, 0.9),
      darkAnodizedMat
    );
    coolantTray.position.set(-1.44, 0.1, -0.45);
    coolantTray.castShadow = true;
    cncGroup.add(coolantTray);

    // Heavy black base skirt
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.86, 0.24, 2.28),
      darkAnodizedMat
    );
    basePlinth.position.y = 0.12;
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    cncGroup.add(basePlinth);

    // Interior chamber shell (light sheet metal)
    const chamberFloor = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.08, 1.95),
      chamberInteriorMat
    );
    chamberFloor.position.set(-0.18, 0.45, 0);
    chamberFloor.receiveShadow = true;
    cncGroup.add(chamberFloor);

    const chamberBack = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 1.95, 0.08),
      chamberInteriorMat
    );
    chamberBack.position.set(-0.18, 1.42, -0.96);
    cncGroup.add(chamberBack);

    const chamberRoofInner = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.08, 1.95),
      chamberInteriorMat
    );
    chamberRoofInner.position.set(-0.18, 2.38, 0);
    cncGroup.add(chamberRoofInner);

    // Left brushed-steel enclosure wall + side inspection door/window
    const leftWallBottom = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.52, 2.22),
      brushedSteelMat
    );
    leftWallBottom.position.set(-1.37, 0.5, 0);
    leftWallBottom.castShadow = true;

    const leftWallTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.46, 2.22),
      brushedSteelMat
    );
    leftWallTop.position.set(-1.37, 2.28, 0);
    leftWallTop.castShadow = true;

    const leftWallBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.32, 0.65),
      brushedSteelMat
    );
    leftWallBack.position.set(-1.37, 1.41, -0.78);
    leftWallBack.castShadow = true;

    const leftWallFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.32, 0.52),
      brushedSteelMat
    );
    leftWallFront.position.set(-1.37, 1.41, 0.85);
    leftWallFront.castShadow = true;

    const leftSideGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.28),
      glassMat
    );
    leftSideGlass.rotation.y = -Math.PI / 2;
    leftSideGlass.position.set(-1.37, 1.41, 0.07);
    cncGroup.add(
      leftWallBottom,
      leftWallTop,
      leftWallBack,
      leftWallFront,
      leftSideGlass
    );

    // Right vertical cabinet column (matches split right brushed-steel panel)
    const rightCabinet = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 2.28, 2.24),
      steelDarkAccentMat
    );
    rightCabinet.position.set(1.13, 1.38, 0);
    rightCabinet.castShadow = true;
    rightCabinet.receiveShadow = true;
    cncGroup.add(rightCabinet);

    // Subtle green cabinet seam indicator LED (visible in photo!)
    const cabinetLedMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: new THREE.Color('#22c55e'),
      emissiveIntensity: 1.4,
    });
    const cabinetLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.35, 0.03),
      cabinetLedMat
    );
    cabinetLed.position.set(0.84, 1.72, 1.12);
    cncGroup.add(cabinetLed);

    // Top roof hood
    const roofHood = new THREE.Mesh(
      new THREE.BoxGeometry(2.86, 0.24, 2.26),
      brushedSteelMat
    );
    roofHood.position.set(0, 2.52, 0);
    roofHood.castShadow = true;
    cncGroup.add(roofHood);

    // Front brushed-steel door panels around the large dark window frame
    const frontLowerApron = new THREE.Mesh(
      new THREE.BoxGeometry(2.14, 0.44, 0.12),
      brushedSteelMat
    );
    frontLowerApron.position.set(-0.22, 0.46, 1.06);
    frontLowerApron.castShadow = true;

    const frontUpperHeader = new THREE.Mesh(
      new THREE.BoxGeometry(2.14, 0.34, 0.12),
      brushedSteelMat
    );
    frontUpperHeader.position.set(-0.22, 2.25, 1.06);
    frontUpperHeader.castShadow = true;

    const frontLeftPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.42, 0.12),
      brushedSteelMat
    );
    frontLeftPillar.position.set(-1.15, 1.39, 1.06);

    const frontRightPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.42, 0.12),
      brushedSteelMat
    );
    frontRightPillar.position.set(0.76, 1.39, 1.06);

    cncGroup.add(
      frontLowerApron,
      frontUpperHeader,
      frontLeftPillar,
      frontRightPillar
    );

    // Bold black window bezel + front glass
    const bezelThickness = 0.085;
    const bezelTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, bezelThickness, 0.1),
      darkAnodizedMat
    );
    bezelTop.position.set(-0.17, 2.06, 1.07);
    const bezelBot = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, bezelThickness, 0.1),
      darkAnodizedMat
    );
    bezelBot.position.set(-0.17, 0.7, 1.07);
    const bezelLeft = new THREE.Mesh(
      new THREE.BoxGeometry(bezelThickness, 1.44, 0.1),
      darkAnodizedMat
    );
    bezelLeft.position.set(-1.02, 1.38, 1.07);
    const bezelRight = new THREE.Mesh(
      new THREE.BoxGeometry(bezelThickness, 1.44, 0.1),
      darkAnodizedMat
    );
    bezelRight.position.set(0.68, 1.38, 1.07);

    const frontGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.64, 1.28),
      glassMat
    );
    frontGlass.position.set(-0.17, 1.38, 1.08);
    cncGroup.add(bezelTop, bezelBot, bezelLeft, bezelRight, frontGlass);

    // Bright chamber work light
    const chamberLight = new THREE.PointLight('#f8fafc', 3.2, 5);
    chamberLight.position.set(-0.22, 2.25, 0.25);
    cncGroup.add(chamberLight);

    // Z-axis linear guide column + curved black cable drag chain (key detail from image!)
    const zColumn = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 1.65, 0.36),
      darkAnodizedMat
    );
    zColumn.position.set(-0.34, 1.38, -0.68);
    cncGroup.add(zColumn);

    const dragChainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 2.28, -0.45),
      new THREE.Vector3(0.06, 2.02, -0.34),
      new THREE.Vector3(0.02, 1.72, -0.38),
      new THREE.Vector3(-0.14, 1.56, -0.35),
    ]);
    const dragChain = new THREE.Mesh(
      new THREE.TubeGeometry(dragChainCurve, 20, 0.055, 8, false),
      darkAnodizedMat
    );
    cncGroup.add(dragChain);

    // Detailed Spindle Head Assembly (with signature round silver front motor drum!)
    const spindleHeadGroup = new THREE.Group();
    spindleHeadGroup.position.set(-0.34, 1.52, -0.18);
    cncGroup.add(spindleHeadGroup);

    const headCasting = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.48, 0.5),
      darkAnodizedMat
    );
    spindleHeadGroup.add(headCasting);

    // Large front cylindrical servo/swivel drum facing camera
    const frontDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.22, 28),
      chromeMat
    );
    frontDrum.rotation.x = Math.PI / 2;
    frontDrum.position.set(0, 0.02, 0.24);
    spindleHeadGroup.add(frontDrum);

    const drumCenterCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.25, 20),
      steelDarkAccentMat
    );
    drumCenterCap.rotation.x = Math.PI / 2;
    drumCenterCap.position.set(0, 0.02, 0.24);
    spindleHeadGroup.add(drumCenterCap);

    // Lower spindle nose cone + thermal collar
    const spindleHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.095, 0.28, 24),
      spindleHeatMat
    );
    spindleHousing.position.set(0, -0.34, 0.14);
    spindleHeadGroup.add(spindleHousing);

    // Spinning ER Collet + Endmill
    const rotatingToolGroup = new THREE.Group();
    rotatingToolGroup.position.set(0, -0.53, 0.14);
    spindleHeadGroup.add(rotatingToolGroup);

    const toolCollet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.048, 0.12, 16),
      darkAnodizedMat
    );
    rotatingToolGroup.add(toolCollet);

    const endMill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.012, 0.2, 12),
      chromeMat
    );
    endMill.position.y = -0.14;
    rotatingToolGroup.add(endMill);

    const spinMarker = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.025, 0.018),
      new THREE.MeshStandardMaterial({ color: '#14b8a6', metalness: 0.4 })
    );
    spinMarker.position.y = 0.02;
    rotatingToolGroup.add(spinMarker);

    // Machined Worktable + Fixture Plate + 4th-Axis Rotary Chuck (like photo)
    const workTableGroup = new THREE.Group();
    workTableGroup.position.set(-0.34, 0.55, -0.02);
    cncGroup.add(workTableGroup);

    const fixtureBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.1, 0.56),
      darkAnodizedMat
    );
    workTableGroup.add(fixtureBase);

    const aluminumPart = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.12, 0.34),
      chromeMat
    );
    aluminumPart.position.set(0, 0.12, 0);
    workTableGroup.add(aluminumPart);

    // 4th-axis rotary chuck on the right side of the chamber table
    const rotaryBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.26, 0.32),
      darkAnodizedMat
    );
    rotaryBase.position.set(0.56, 0.1, -0.04);
    const rotaryCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.22, 24),
      chromeMat
    );
    rotaryCylinder.rotation.z = Math.PI / 2;
    rotaryCylinder.position.set(0.42, 0.17, -0.04);
    workTableGroup.add(rotaryBase, rotaryCylinder);

    // Right Chamber Wall: 3x4 Automatic Tool Changer (ATC) Tool Matrix (matches photo!)
    const atcGroup = new THREE.Group();
    atcGroup.position.set(0.56, 1.46, -0.25);
    cncGroup.add(atcGroup);

    const atcBackplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.92, 0.92),
      darkAnodizedMat
    );
    atcGroup.add(atcBackplate);

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.028, 0.1, 12),
          darkAnodizedMat
        );
        cup.rotation.z = Math.PI / 2;
        cup.position.set(-0.07, (r - 1) * 0.26, (c - 1.5) * 0.2);

        const toolBit = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.008, 0.12, 10),
          chromeMat
        );
        toolBit.rotation.z = Math.PI / 2;
        toolBit.position.set(-0.15, (r - 1) * 0.26, (c - 1.5) * 0.2);

        atcGroup.add(cup, toolBit);
      }
    }

    // Internal X-ray sensor rings (shown in Internal mode)
    const sensorRingsGroup = new THREE.Group();
    sensorRingsGroup.visible = false;
    cncGroup.add(sensorRingsGroup);

    const heatRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.014, 10, 32),
      new THREE.MeshBasicMaterial({ color: '#f59e0b' })
    );
    heatRing.rotation.x = Math.PI / 2;
    heatRing.position.set(-0.34, 1.18, -0.04);
    sensorRingsGroup.add(heatRing);

    const vibRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.012, 10, 32),
      new THREE.MeshBasicMaterial({ color: '#14b8a6' })
    );
    vibRing.rotation.x = Math.PI / 2;
    vibRing.position.set(-0.34, 0.92, -0.04);
    sensorRingsGroup.add(vibRing);

    // =========================================================
    // 2. VISION INSPECTION CONVEYOR CELL (Right: centered x = 1.68)
    // =========================================================
    const convGroup = new THREE.Group();
    convGroup.position.set(1.68, 0, 0.05);
    scene.add(convGroup);

    // Foreground angled/straight main conveyor + rear spur (matches T-junction in photo)
    const mainBeltDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.35, 0.08, 0.56),
      beltMat
    );
    mainBeltDeck.position.set(0.18, 0.64, 0.22);
    mainBeltDeck.castShadow = true;
    mainBeltDeck.receiveShadow = true;
    convGroup.add(mainBeltDeck);

    // Side extrusion rails + lower framing beams
    [-0.08, 0.52].forEach((rz) => {
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(3.38, 0.11, 0.045),
        extrusionMat
      );
      topRail.position.set(0.18, 0.64, rz);
      topRail.castShadow = true;

      const lowBrace = new THREE.Mesh(
        new THREE.BoxGeometry(3.25, 0.045, 0.045),
        extrusionMat
      );
      lowBrace.position.set(0.18, 0.16, rz);
      convGroup.add(topRail, lowBrace);
    });

    // Cross-branch inspection spur behind main line
    const spurBelt = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.08, 1.6),
      beltMat
    );
    spurBelt.position.set(-0.22, 0.63, -0.52);
    spurBelt.castShadow = true;
    convGroup.add(spurBelt);

    [-0.49, 0.05].forEach((rx) => {
      const spurRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.11, 1.62),
        extrusionMat
      );
      spurRail.position.set(rx, 0.64, -0.52);
      convGroup.add(spurRail);
    });

    // Aluminum T-slot legs with black rubber leveling feet
    const legCoords: Array<[number, number]> = [
      [-1.4, 0.52],
      [-1.4, -0.08],
      [-0.48, 0.52],
      [-0.48, -0.08],
      [0.42, 0.52],
      [0.42, -0.08],
      [1.76, 0.52],
      [1.76, -0.08],
      [-0.49, -1.25],
      [0.05, -1.25],
    ];
    legCoords.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.62, 0.05),
        extrusionMat
      );
      leg.position.set(lx, 0.31, lz);
      leg.castShadow = true;

      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.042, 0.03, 12),
        darkAnodizedMat
      );
      foot.position.set(lx, 0.015, lz);
      convGroup.add(leg, foot);
    });

    // Tall Vision Inspection Gantry Frame
    const gantryPosts: Array<[number, number]> = [
      [-0.48, 0.52],
      [-0.48, -0.08],
      [0.64, 0.52],
      [0.64, -0.08],
    ];
    gantryPosts.forEach(([px, pz]) => {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.058, 1.48, 0.058),
        extrusionMat
      );
      post.position.set(px, 1.38, pz);
      post.castShadow = true;
      convGroup.add(post);
    });

    // Top gantry beams & crossbars
    [-0.08, 0.52].forEach((gz) => {
      const topBeam = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.058, 0.058),
        extrusionMat
      );
      topBeam.position.set(0.08, 2.12, gz);
      topBeam.castShadow = true;
      convGroup.add(topBeam);
    });
    [-0.48, 0.08, 0.64].forEach((gx) => {
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.055, 0.66),
        extrusionMat
      );
      cross.position.set(gx, 2.12, 0.22);
      convGroup.add(cross);
    });

    // Mid-height white/silver sensor bar with 3 black LED indicator modules (as seen in photo!)
    const midBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.09, 0.045),
      chamberInteriorMat
    );
    midBar.position.set(0.08, 1.44, 0.5);
    convGroup.add(midBar);

    // Side junction box on left gantry post
    const sideJunctionBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.14),
      darkAnodizedMat
    );
    sideJunctionBox.position.set(-0.56, 1.62, 0.42);
    convGroup.add(sideJunctionBox);

    // Three sensor indicator boxes on mid-bar (green, amber, blue)
    const moduleColors = ['#10b981', '#f59e0b', '#3b82f6'];
    [-0.36, 0.36, 0.54].forEach((mx, idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.17, 0.07),
        darkAnodizedMat
      );
      box.position.set(mx, 1.44, 0.54);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.03, 0.02),
        new THREE.MeshStandardMaterial({
          color: moduleColors[idx],
          emissive: new THREE.Color(moduleColors[idx]),
          emissiveIntensity: 1.6,
        })
      );
      led.position.set(mx, 1.49, 0.575);
      convGroup.add(box, led);
    });

    // Two Overhead Circular LED Ring Lights + Industrial Vision Cameras
    const ringLedMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: new THREE.Color('#e0f2fe'),
      emissiveIntensity: 1.8,
    });
    [-0.18, 0.34].forEach((rx) => {
      const housing = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.024, 12, 32),
        darkAnodizedMat
      );
      housing.rotation.x = Math.PI / 2;
      housing.position.set(rx, 1.94, 0.22);

      const ledRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.014, 10, 32),
        ringLedMat
      );
      ledRing.rotation.x = Math.PI / 2;
      ledRing.position.set(rx, 1.925, 0.22);

      const cameraLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.045, 0.14, 18),
        darkAnodizedMat
      );
      cameraLens.position.set(rx, 2.02, 0.22);
      convGroup.add(housing, ledRing, cameraLens);
    });

    // Dual Vertical Pneumatic Cylinders + Curved Blue Air Hoses on Right Side (matches photo!)
    [0.52, 0.72].forEach((cx) => {
      const cylBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.22, 14),
        chromeMat
      );
      cylBody.position.set(cx, 1.04, 0.45);
      const pistonRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.18, 10),
        chromeMat
      );
      pistonRod.position.set(cx, 0.85, 0.45);
      convGroup.add(cylBody, pistonRod);

      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx, 1.15, 0.45),
        new THREE.Vector3(cx + 0.08, 1.28, 0.38),
        new THREE.Vector3(cx + 0.16, 1.12, 0.28),
        new THREE.Vector3(cx + 0.12, 0.78, 0.28),
      ]);
      const blueHose = new THREE.Mesh(
        new THREE.TubeGeometry(hoseCurve, 16, 0.008, 8, false),
        blueHoseMat
      );
      convGroup.add(blueHose);
    });

    // Hanging black cables under the conveyor deck (matches photo)
    [-0.1, 0.18].forEach((hx) => {
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, 0.58, 0.18),
        new THREE.Vector3(hx + 0.08, 0.28, 0.25),
        new THREE.Vector3(hx + 0.22, 0.24, 0.22),
        new THREE.Vector3(hx + 0.32, 0.58, 0.18),
      ]);
      const cable = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 14, 0.012, 8, false),
        blackHoseMat
      );
      convGroup.add(cable);
    });

    // Gantry Top Stack Beacon Lights (Green left, Blue/Amber/Red status-reactive)
    const beaconGreenMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: new THREE.Color('#10b981'),
      emissiveIntensity: 1.5,
    });
    const beaconAmberMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.3,
    });
    const beaconRedMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 0.3,
    });

    [
      { x: -0.48, z: 0.52 },
      { x: 0.64, z: 0.52 },
    ].forEach(({ x, z }) => {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.1, 10),
        darkAnodizedMat
      );
      stem.position.set(x, 2.2, z);
      const rSeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.042, 16),
        beaconRedMat
      );
      rSeg.position.set(x, 2.27, z);
      const aSeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.042, 16),
        beaconAmberMat
      );
      aSeg.position.set(x, 2.315, z);
      const gSeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.042, 16),
        beaconGreenMat
      );
      gSeg.position.set(x, 2.36, z);
      convGroup.add(stem, rSeg, aSeg, gSeg);
    });

    // Detailed Machined CNC Aluminum Part Pallets moving on Conveyor
    const pallets: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const pallet = new THREE.Group();
      const carrierPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.032, 0.34),
        extrusionMat
      );
      carrierPlate.castShadow = true;

      const housingBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.055, 0.22),
        chromeMat
      );
      housingBase.position.y = 0.042;
      housingBase.castShadow = true;

      const boss1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.05, 16),
        chromeMat
      );
      boss1.position.set(-0.04, 0.08, 0.03);

      const boss2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.06, 16),
        steelDarkAccentMat
      );
      boss2.position.set(0.05, 0.085, -0.03);

      pallet.add(carrierPlate, housingBase, boss1, boss2);
      pallet.position.set(-1.18 + i * 0.84, 0.695, 0.22);
      convGroup.add(pallet);
      pallets.push(pallet);
    }

    // Resize handling
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation Loop
    let rafId = 0;
    const clock = new THREE.Clock();
    const desiredPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const currentMachine = machineRef.current;
      const isInternal = layerRef.current === 'Internal';

      // Sync mouse left-button action with Orbit vs Pan toggle
      if (dragModeRef.current === 'pan') {
        controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
        controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
      } else {
        controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
        controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
      }

      if (shouldAnimateCameraRef.current) {
        desiredPos.set(...cameraTargetRef.current.pos);
        desiredTarget.set(...cameraTargetRef.current.target);
        camera.position.lerp(desiredPos, 0.08);
        controls.target.lerp(desiredTarget, 0.08);
        if (
          camera.position.distanceTo(desiredPos) < 0.025 &&
          controls.target.distanceTo(desiredTarget) < 0.025
        ) {
          shouldAnimateCameraRef.current = false;
        }
      }
      controls.update();

      // External vs Internal X-Ray Cutaway
      const targetOpacity = isInternal ? 0.14 : 1.0;
      brushedSteelMat.opacity += (targetOpacity - brushedSteelMat.opacity) * 0.14;
      steelDarkAccentMat.opacity = brushedSteelMat.opacity;
      brushedSteelMat.depthWrite = !isInternal;
      steelDarkAccentMat.depthWrite = !isInternal;
      sensorRingsGroup.visible = isInternal;
      if (isInternal) {
        const pulse = 1 + Math.sin(elapsed * 4) * 0.08;
        heatRing.scale.set(pulse, pulse, 1);
        vibRing.scale.set(1.06 - (pulse - 1), 1.06 - (pulse - 1), 1);
      }

      // Spin spindle proportional to RPM
      const visualSpinSpeed = (currentMachine.rpm / 1500) * 14;
      rotatingToolGroup.rotation.y += visualSpinSpeed * dt;

      // Subtle Z/X machining motion + vibration micro-shake
      const vibAmp =
        currentMachine.vibration >= 2.5
          ? (currentMachine.vibration - 2.0) * 0.008
          : 0.001;
      spindleHeadGroup.position.y =
        1.52 + Math.sin(elapsed * 1.4) * 0.07 + Math.sin(elapsed * 48) * vibAmp;
      spindleHeadGroup.position.x = -0.34 + Math.cos(elapsed * 55) * vibAmp;
      workTableGroup.position.x = -0.34 + Math.sin(elapsed * 0.85) * 0.1;

      // Thermal glow on spindle housing
      if (currentMachine.temperature >= 82) {
        spindleHeatMat.emissive.set('#ef4444');
        spindleHeatMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 5) * 0.2;
      } else if (currentMachine.temperature >= 75) {
        spindleHeatMat.emissive.set('#f59e0b');
        spindleHeatMat.emissiveIntensity = 0.45;
      } else {
        spindleHeatMat.emissive.set('#000000');
        spindleHeatMat.emissiveIntensity = 0;
      }

      // Stack beacon status lights
      const op = currentMachine.operationalStatus;
      beaconGreenMat.emissiveIntensity = op === 'PASS' ? 2.2 : 0.18;
      beaconAmberMat.emissiveIntensity =
        op === 'INSPECT' ? 1.9 + Math.sin(elapsed * 6) * 0.6 : 0.18;
      beaconRedMat.emissiveIntensity =
        op === 'HOLD' ? 2.1 + Math.sin(elapsed * 8) * 0.7 : 0.18;

      // Move pallets & scroll conveyor belt texture smoothly
      const beltSpeed = op === 'HOLD' ? 0 : op === 'INSPECT' ? 0.25 : 0.52;
      beltTex.offset.x -= beltSpeed * dt * 2.2;
      pallets.forEach((pallet) => {
        pallet.position.x += beltSpeed * dt;
        if (pallet.position.x > 1.75) {
          pallet.position.x = -1.35;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopLerp);
      renderer.domElement.removeEventListener('wheel', handleWheel, {
        capture: true,
      });
      zoomActionRef.current = null;
      controls.dispose();
      steelTex.dispose();
      tSlotTex.dispose();
      beltTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (webglError) {
    return (
      <div className="relative h-full w-full min-h-[420px]">
        <img
          src="/images/cnc-conveyor.jpg"
          alt={`${machine.name} live machine view`}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute bottom-14 right-4 rounded-md bg-black/70 px-2.5 py-1 text-[11px] text-amber-300">
          {webglError}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full min-h-[420px]">
      <div
        ref={mountRef}
        className={cn(
          'absolute inset-0 h-full w-full',
          dragMode === 'pan'
            ? 'cursor-move'
            : 'cursor-grab active:cursor-grabbing'
        )}
      />

      {/* Interactive Drag Mode, Touchpad & Camera Reset Bar */}
      <div className="absolute bottom-14 right-3 z-20 flex flex-wrap items-center justify-end gap-1.5">
        <div className="inline-flex rounded-full border border-white/15 bg-slate-900/80 p-0.5 text-[10.5px] backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setDragMode('orbit')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition-colors',
              dragMode === 'orbit'
                ? 'bg-[#0D7A78] text-white'
                : 'text-slate-300 hover:text-white'
            )}
            title="Click & drag on touchpad/mouse to rotate 360°"
          >
            <Hand className="h-3 w-3" />
            Orbit
          </button>
          <button
            type="button"
            onClick={() => setDragMode('pan')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition-colors',
              dragMode === 'pan'
                ? 'bg-[#0D7A78] text-white'
                : 'text-slate-300 hover:text-white'
            )}
            title="Click & drag on touchpad/mouse to pan"
          >
            <Move className="h-3 w-3" />
            Pan
          </button>
        </div>

        <button
          type="button"
          onClick={() => setTouchpadOrbit((v) => !v)}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[10.5px] font-semibold transition-colors backdrop-blur-xs',
            touchpadOrbit
              ? 'bg-[#0D7A78] text-white'
              : 'bg-slate-900/80 text-slate-200 hover:bg-slate-800'
          )}
          title="Toggle two-finger touchpad swipe between 3D Rotate and Zoom"
        >
          2-Finger Pad: {touchpadOrbit ? 'Rotate' : 'Zoom'}
        </button>

        <div className="inline-flex rounded-full border border-white/15 bg-slate-900/80 p-0.5 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => zoomActionRef.current?.(0.84)}
            className="rounded-full p-1 text-slate-200 hover:bg-[#0D7A78] hover:text-white transition-colors"
            title="Zoom in"
            aria-label="Zoom in 3D view"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomActionRef.current?.(1.18)}
            className="rounded-full p-1 text-slate-200 hover:bg-[#0D7A78] hover:text-white transition-colors"
            title="Zoom out"
            aria-label="Zoom out 3D view"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setResetCounter((c) => c + 1)}
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-900/80 px-2.5 py-1 text-[10.5px] font-semibold text-white hover:bg-[#0D7A78] transition-colors backdrop-blur-xs"
          title="Reset 3D camera to selected view angle"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>
    </div>
  );
}

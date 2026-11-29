import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Machine } from '@/types';

interface EquipmentCycle3DProps {
  machine: Machine;
  isPlaying: boolean;
  onCycleProgress?: (sec: number) => void;
}

const CYCLE_DURATION_SEC = 5.0;

function createBrushedMetalTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#aeb7c2';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      const y = Math.random() * 256;
      const x = Math.random() * 256;
      const w = 20 + Math.random() * 80;
      const a = 0.04 + Math.random() * 0.08;
      ctx.fillStyle =
        Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(30,41,59,${a})`;
      ctx.fillRect(x, y, w, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTSlotBedTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5a6370';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 18; y < 256; y += 44) {
      ctx.fillStyle = '#1e242d';
      ctx.fillRect(0, y, 256, 10);
      ctx.fillStyle = '#8b95a3';
      ctx.fillRect(0, y - 2, 256, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function EquipmentCycle3D({
  machine,
  isPlaying,
  onCycleProgress,
}: EquipmentCycle3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const machineRef = useRef(machine);
  machineRef.current = machine;

  const progressCbRef = useRef(onCycleProgress);
  progressCbRef.current = onCycleProgress;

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
      setWebglError('WebGL unavailable');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131922');
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      30
    );
    camera.position.set(0.35, 1.48, 3.25);
    camera.lookAt(0, 0.68, 0);

    // Lighting
    const hemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.65);
    scene.add(hemi);

    const overheadLed = new THREE.SpotLight('#f8fafc', 6.5, 9, Math.PI / 3, 0.45);
    overheadLed.position.set(0.3, 2.7, 1.4);
    overheadLed.castShadow = true;
    overheadLed.shadow.mapSize.set(1024, 1024);
    scene.add(overheadLed);

    const accentLight = new THREE.PointLight(
      machine.ai4iProductType === 'H' ? '#2dd4bf' : '#bae6fd',
      2.6,
      5
    );
    accentLight.position.set(-1.1, 1.45, 0.9);
    scene.add(accentLight);

    const sparkLight = new THREE.PointLight('#fb923c', 0, 2.2);
    sparkLight.position.set(0, 0.72, 0.2);
    scene.add(sparkLight);

    // Textures & Materials
    const brushedTex = createBrushedMetalTex();
    const tSlotTex = createTSlotBedTex();

    const stainlessMat = new THREE.MeshStandardMaterial({
      map: brushedTex,
      color: '#cfd6df',
      metalness: 0.88,
      roughness: 0.24,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      metalness: 0.96,
      roughness: 0.12,
    });
    const darkCastMat = new THREE.MeshStandardMaterial({
      color: '#1b222c',
      metalness: 0.62,
      roughness: 0.42,
    });
    const tSlotMat = new THREE.MeshStandardMaterial({
      map: tSlotTex,
      color: '#8892a0',
      metalness: 0.78,
      roughness: 0.34,
    });
    const coolantBlueMat = new THREE.MeshStandardMaterial({
      color: '#1d4ed8',
      roughness: 0.35,
      metalness: 0.15,
    });
    const coolantTipMat = new THREE.MeshStandardMaterial({
      color: '#ea580c',
      roughness: 0.35,
      metalness: 0.1,
    });
    const goldCarbideMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      metalness: 0.9,
      roughness: 0.2,
    });

    // =========================================================
    // CHAMBER ENCLOSURE BACKDROP + LINEAR RAILS + T-SLOT BED
    // =========================================================
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.8, 0.1),
      new THREE.MeshStandardMaterial({
        map: brushedTex,
        color: '#6e7987',
        metalness: 0.75,
        roughness: 0.36,
      })
    );
    backWall.position.set(0, 1.25, -0.95);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Twin horizontal X-axis linear rails on back wall
    [-0.08, 0.12].forEach((ry) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.055, 0.06),
        chromeMat
      );
      rail.position.set(0, 1.55 + ry, -0.86);
      scene.add(rail);
    });

    // LED chamber worklight bar
    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.04, 0.05),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: new THREE.Color(
          machine.ai4iProductType === 'H' ? '#99f6e4' : '#e0f2fe'
        ),
        emissiveIntensity: 2.2,
      })
    );
    ledStrip.position.set(0, 1.98, -0.82);
    scene.add(ledStrip);

    // Base T-Slot Table (moves in X/Y for Type M, stationary base for L & H)
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0, 0.2, 0);
    scene.add(tableGroup);

    const bedSlab = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.14, 1.45),
      tSlotMat
    );
    bedSlab.receiveShadow = true;
    bedSlab.castShadow = true;
    tableGroup.add(bedSlab);

    // =========================================================
    // SPINDLE HEAD + X/Z CARRIAGE ASSEMBLY
    // =========================================================
    const xCarriage = new THREE.Group();
    xCarriage.position.set(0, 1.48, -0.35);
    scene.add(xCarriage);

    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.62, 0.36),
      darkCastMat
    );
    saddle.position.set(0, 0.06, -0.35);
    xCarriage.add(saddle);

    // Curved cable drag-chain behind spindle
    const dragCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.56, -0.45),
      new THREE.Vector3(0.32, 0.36, -0.34),
      new THREE.Vector3(0.28, 0.08, -0.32),
      new THREE.Vector3(0.16, -0.05, -0.28),
    ]);
    const dragChain = new THREE.Mesh(
      new THREE.TubeGeometry(dragCurve, 16, 0.04, 8, false),
      darkCastMat
    );
    xCarriage.add(dragChain);

    const zHead = new THREE.Group();
    zHead.position.set(0, -0.05, 0.35);
    xCarriage.add(zHead);

    const spindleBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.16, 0.42, 28),
      stainlessMat
    );
    spindleBody.position.y = 0.02;
    spindleBody.castShadow = true;
    zHead.add(spindleBody);

    const spindleNose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.085, 0.16, 24),
      darkCastMat
    );
    spindleNose.position.y = -0.26;
    zHead.add(spindleNose);

    // Spinning Tool Holder + Cutter
    const cutterGroup = new THREE.Group();
    cutterGroup.position.y = -0.36;
    zHead.add(cutterGroup);

    const holder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.052, 0.11, 18),
      darkCastMat
    );
    cutterGroup.add(holder);

    const pType = machine.ai4iProductType;

    if (pType === 'L') {
      // Heavy indexable face-mill cutter with 6 gold carbide inserts
      const faceMillBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.145, 0.09, 24),
        stainlessMat
      );
      faceMillBody.position.y = -0.09;
      cutterGroup.add(faceMillBody);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const insert = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, 0.04, 0.022),
          goldCarbideMat
        );
        insert.position.set(
          Math.cos(ang) * 0.138,
          -0.115,
          Math.sin(ang) * 0.138
        );
        insert.rotation.y = -ang;
        cutterGroup.add(insert);
      }
    } else if (pType === 'M') {
      // Spiral 4-flute carbide endmill
      const collet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.04, 0.08, 16),
        chromeMat
      );
      collet.position.y = -0.08;
      const flute = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.22, 12),
        chromeMat
      );
      flute.position.y = -0.2;
      const fluteStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.054, 0.18, 0.014),
        goldCarbideMat
      );
      fluteStripe.position.y = -0.2;
      cutterGroup.add(collet, flute, fluteStripe);
    } else {
      // Type H: long tapered 5-axis finishing ball-nose micro-endmill
      const taper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.022, 0.14, 16),
        darkCastMat
      );
      taper.position.y = -0.1;
      const microBit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.01, 0.18, 12),
        chromeMat
      );
      microBit.position.y = -0.24;
      const collarRing = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.02, 0.02),
        new THREE.MeshStandardMaterial({ color: '#14b8a6' })
      );
      collarRing.position.y = -0.04;
      cutterGroup.add(taper, microBit, collarRing);
    }

    // Articulated Blue/Orange Loc-Line Coolant Nozzles attached to Z head
    const addCoolantNozzle = (sideSign: number) => {
      const nozzleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sideSign * 0.18, -0.02, 0.05),
        new THREE.Vector3(sideSign * 0.24, -0.18, 0.12),
        new THREE.Vector3(sideSign * 0.16, -0.34, 0.08),
        new THREE.Vector3(sideSign * 0.08, -0.44, 0.03),
      ]);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(nozzleCurve, 12, 0.02, 8, false),
        coolantBlueMat
      );
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.022, 0.05, 10),
        coolantTipMat
      );
      tip.position.set(sideSign * 0.07, -0.45, 0.02);
      tip.rotation.z = sideSign * 0.65;
      zHead.add(tube, tip);
    };
    addCoolantNozzle(1);
    if (pType === 'M') addCoolantNozzle(-1);

    // =========================================================
    // TYPE-SPECIFIC WORKPIECE & ROTARY FIXTURE ASSEMBLIES
    // =========================================================
    const chuckSpinGroup = new THREE.Group();
    const trunnionTiltGroup = new THREE.Group();
    const impellerSpinGroup = new THREE.Group();

    if (pType === 'L') {
      // Heavy 3-Jaw Chuck + Solid Steel Billet
      const chuckBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.08, 0.68),
        darkCastMat
      );
      chuckBase.position.y = 0.11;
      tableGroup.add(chuckBase);

      chuckSpinGroup.position.set(0, 0.23, 0);
      tableGroup.add(chuckSpinGroup);

      const chuckDrum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.3, 0.18, 32),
        stainlessMat
      );
      chuckDrum.castShadow = true;
      chuckSpinGroup.add(chuckDrum);

      for (let j = 0; j < 3; j++) {
        const ang = (j / 3) * Math.PI * 2;
        const jaw = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, 0.12, 0.14),
          darkCastMat
        );
        jaw.position.set(Math.cos(ang) * 0.21, 0.13, Math.sin(ang) * 0.21);
        jaw.rotation.y = -ang + Math.PI / 2;
        chuckSpinGroup.add(jaw);
      }

      const steelBillet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.165, 0.34, 32),
        chromeMat
      );
      steelBillet.position.y = 0.22;
      steelBillet.castShadow = true;
      chuckSpinGroup.add(steelBillet);

      // Visual lathe seam stripe so billet rotation is unmistakable
      const seam = new THREE.Mesh(
        new THREE.BoxGeometry(0.335, 0.04, 0.02),
        darkCastMat
      );
      seam.position.y = 0.22;
      chuckSpinGroup.add(seam);
    } else if (pType === 'M') {
      // Precision Vise + Multi-Pocket Aerospace Aluminum Housing Block
      const viseBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.14, 0.62),
        darkCastMat
      );
      viseBody.position.y = 0.14;
      viseBody.castShadow = true;
      tableGroup.add(viseBody);

      const billetBlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.18, 0.44),
        stainlessMat
      );
      billetBlock.position.y = 0.28;
      billetBlock.castShadow = true;
      tableGroup.add(billetBlock);

      // Milled pocket & boss features on top of housing
      const pocketFloor = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.02, 0.26),
        darkCastMat
      );
      pocketFloor.position.y = 0.365;
      const centerBoss = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.08, 0.06, 20),
        chromeMat
      );
      centerBoss.position.set(0, 0.38, 0);
      tableGroup.add(pocketFloor, centerBoss);
    } else {
      // Type H: 5-Axis Tilting Trunnion Cradle + Rotating 14-Blade Turbine Impeller
      const leftPedestal = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.56, 0.44),
        darkCastMat
      );
      leftPedestal.position.set(-0.62, 0.35, 0);
      const rightPedestal = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.56, 0.44),
        stainlessMat
      );
      rightPedestal.position.set(0.62, 0.35, 0);
      tableGroup.add(leftPedestal, rightPedestal);

      trunnionTiltGroup.position.set(0, 0.52, 0);
      tableGroup.add(trunnionTiltGroup);

      const cradleBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.11, 0.42),
        darkCastMat
      );
      cradleBar.position.y = -0.14;
      cradleBar.castShadow = true;
      trunnionTiltGroup.add(cradleBar);

      [-0.48, 0.48].forEach((tx) => {
        const trunnionArm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.1, 24),
          darkCastMat
        );
        trunnionArm.rotation.z = Math.PI / 2;
        trunnionArm.position.set(tx, 0, 0);
        trunnionTiltGroup.add(trunnionArm);
      });

      impellerSpinGroup.position.set(0, -0.05, 0);
      trunnionTiltGroup.add(impellerSpinGroup);

      const rotaryPlatter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.08, 32),
        stainlessMat
      );
      rotaryPlatter.castShadow = true;
      impellerSpinGroup.add(rotaryPlatter);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.24, 0.24, 28),
        chromeMat
      );
      hub.position.y = 0.16;
      hub.castShadow = true;
      impellerSpinGroup.add(hub);

      // 14 sculpted turbine blades around the hub
      for (let b = 0; b < 14; b++) {
        const ang = (b / 14) * Math.PI * 2;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.15, 0.016),
          chromeMat
        );
        blade.position.set(Math.cos(ang) * 0.18, 0.14, Math.sin(ang) * 0.18);
        blade.rotation.y = -ang + 0.42;
        blade.rotation.z = 0.28;
        blade.castShadow = true;
        impellerSpinGroup.add(blade);
      }
    }

    // =========================================================
    // 3D PARTICLE SYSTEM: SPARKS / METAL CHIPS + COOLANT SPRAY
    // =========================================================
    const particleCount = pType === 'L' ? 75 : pType === 'M' ? 55 : 40;
    const positions = new Float32Array(particleCount * 3);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pMat = new THREE.PointsMaterial({
      color: pType === 'L' ? '#fb923c' : pType === 'M' ? '#e2e8f0' : '#99f6e4',
      size: pType === 'L' ? 0.038 : 0.03,
      transparent: true,
      opacity: 0.9,
    });
    const particlePoints = new THREE.Points(pGeo, pMat);
    scene.add(particlePoints);

    const seeds = Array.from({ length: particleCount }, (_, i) => ({
      phase: (i * 0.6180339) % 1,
      vx: Math.cos(i * 2.4) * (pType === 'L' ? 1.1 : 0.75),
      vy: 0.25 + ((i * 0.37) % 0.6),
      vz: Math.sin(i * 1.9) * (pType === 'L' ? 0.9 : 0.65),
    }));

    // ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation Loop (True 5.0-second mechanical machining cycle)
    let rafId = 0;
    let cycleElapsed = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const currentMachine = machineRef.current;

      if (isPlayingRef.current) {
        cycleElapsed = (cycleElapsed + dt) % CYCLE_DURATION_SEC;
        progressCbRef.current?.(cycleElapsed);
      }

      const u = cycleElapsed / CYCLE_DURATION_SEC; // 0..1
      const theta = u * Math.PI * 2;

      // Spin cutter proportionally to RPM
      const spinSpeed = isPlayingRef.current
        ? (currentMachine.rpm / 1500) * 22
        : 0;
      cutterGroup.rotation.y += spinSpeed * dt;

      // Mechanical axis choreography per Product Type
      let tipX = 0;
      let tipY = 0.72;
      let tipZ = 0;

      if (pType === 'L') {
        // Billet + 3-jaw chuck rotates continuously while face-mill traverses across top & plunges
        if (isPlayingRef.current) {
          chuckSpinGroup.rotation.y += 4.2 * dt;
        }
        const passX = Math.sin(theta) * 0.14;
        const feedZ = -0.18 + Math.sin(theta * 2) * 0.035;
        xCarriage.position.x = passX;
        zHead.position.y = feedZ;
        tipX = passX;
        tipY = 0.78 + Math.sin(theta * 2) * 0.03;
        sparkLight.intensity = isPlayingRef.current
          ? 2.2 + Math.sin(theta * 24) * 1.1
          : 0.4;
      } else if (pType === 'M') {
        // X/Y Table moves in a rectangular + circular milling toolpath under spindle
        const tableX = Math.cos(theta) * 0.18;
        const tableZ = Math.sin(theta) * 0.11;
        tableGroup.position.x = tableX;
        tableGroup.position.z = tableZ;
        xCarriage.position.x = -Math.sin(theta) * 0.08;
        zHead.position.y = -0.34 - Math.abs(Math.sin(theta)) * 0.06;
        tipX = xCarriage.position.x;
        tipY = 0.62;
        tipZ = tableZ * 0.3;
        sparkLight.intensity = 0;
      } else {
        // Type H: 5-axis trunnion tilts smoothly (-20° to +20°) & C-axis spins turbine impeller
        trunnionTiltGroup.rotation.z = Math.sin(theta) * 0.34;
        trunnionTiltGroup.rotation.x = Math.cos(theta) * 0.14;
        if (isPlayingRef.current) {
          impellerSpinGroup.rotation.y += 2.4 * dt;
        }
        const trackX = Math.sin(theta) * 0.16;
        xCarriage.position.x = trackX;
        zHead.position.y = -0.16 + Math.cos(theta * 2) * 0.05;
        tipX = trackX;
        tipY = 0.84;
        sparkLight.intensity = 0;
      }

      // Subtle realistic camera breathing around the active cutting zone
      camera.position.x = 0.35 + Math.sin(theta) * 0.18;
      camera.position.y = 1.46 + Math.cos(theta) * 0.06;
      camera.lookAt(tipX * 0.35, 0.72, 0);

      // Update 3D spark / chip / coolant particles around tool tip
      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const s = seeds[i];
        const age = (u * 3.0 + s.phase) % 1.0;
        const px = tipX + s.vx * age * 0.55;
        const py = tipY + s.vy * age * 0.45 - 1.15 * age * age * 0.45;
        const pz = tipZ + s.vz * age * 0.55;
        posAttr.setXYZ(i, px, Math.max(0.28, py), pz);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      brushedTex.dispose();
      tSlotTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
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
  }, [machine.ai4iProductType]); // Recreate mechanical rig when switching L / M / H product type

  if (webglError) {
    return (
      <img
        src={`/images/cnc-type-${machine.ai4iProductType.toLowerCase()}.jpg`}
        alt={machine.name}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className="h-full w-full"
      aria-label={`${machine.name} real-time 5-second machining simulation`}
    />
  );
}

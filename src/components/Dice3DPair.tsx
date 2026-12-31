import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Standard Western opposite-faces-sum-to-7 die layout:
 * +Y = 1, -Y = 6, +Z = 2, -Z = 5, +X = 3, -X = 4
 */
const FACE_UP_EULERS: Record<number, THREE.Euler> = {
  1: new THREE.Euler(0, 0, 0),
  6: new THREE.Euler(Math.PI, 0, 0),
  2: new THREE.Euler(-Math.PI / 2, 0, 0),
  5: new THREE.Euler(Math.PI / 2, 0, 0),
  3: new THREE.Euler(0, 0, Math.PI / 2),
  4: new THREE.Euler(0, 0, -Math.PI / 2),
};

const PIP_COORDS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-0.2, -0.2],
    [0.2, 0.2],
  ],
  3: [
    [-0.2, -0.2],
    [0, 0],
    [0.2, 0.2],
  ],
  4: [
    [-0.2, -0.2],
    [0.2, -0.2],
    [-0.2, 0.2],
    [0.2, 0.2],
  ],
  5: [
    [-0.2, -0.2],
    [0.2, -0.2],
    [0, 0],
    [-0.2, 0.2],
    [0.2, 0.2],
  ],
  6: [
    [-0.185, -0.215],
    [0.185, -0.215],
    [-0.185, 0],
    [0.185, 0],
    [-0.185, 0.215],
    [0.185, 0.215],
  ],
};

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.14,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(175, 168, 205, 0.24)');
    grad.addColorStop(0.62, 'rgba(160, 152, 194, 0.16)');
    grad.addColorStop(1, 'rgba(160, 152, 194, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDieMesh(
  bodyGeo: THREE.BufferGeometry,
  bodyMat: THREE.Material,
  pipGeo: THREE.BufferGeometry,
  pipMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  const facePlacements: { value: number; rot: THREE.Euler; pos: THREE.Vector3 }[] = [
    { value: 1, rot: new THREE.Euler(-Math.PI / 2, 0, 0), pos: new THREE.Vector3(0, 0.501, 0) },
    { value: 6, rot: new THREE.Euler(Math.PI / 2, 0, 0), pos: new THREE.Vector3(0, -0.501, 0) },
    { value: 2, rot: new THREE.Euler(0, 0, 0), pos: new THREE.Vector3(0, 0, 0.501) },
    { value: 5, rot: new THREE.Euler(0, Math.PI, 0), pos: new THREE.Vector3(0, 0, -0.501) },
    { value: 3, rot: new THREE.Euler(0, Math.PI / 2, 0), pos: new THREE.Vector3(0.501, 0, 0) },
    { value: 4, rot: new THREE.Euler(0, -Math.PI / 2, 0), pos: new THREE.Vector3(-0.501, 0, 0) },
  ];

  for (const face of facePlacements) {
    const faceGroup = new THREE.Group();
    faceGroup.position.copy(face.pos);
    faceGroup.rotation.copy(face.rot);
    for (const [px, py] of PIP_COORDS[face.value]) {
      const pip = new THREE.Mesh(pipGeo, pipMat);
      pip.position.set(px, py, 0);
      pip.rotation.x = Math.PI / 2;
      faceGroup.add(pip);
    }
    group.add(faceGroup);
  }

  return group;
}

function getTargetQuaternion(value: number, yawRad: number): THREE.Quaternion {
  const safeVal = Math.min(6, Math.max(1, value));
  const faceEuler = FACE_UP_EULERS[safeVal];
  const qFace = new THREE.Quaternion().setFromEuler(faceEuler);
  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawRad);
  return qYaw.multiply(qFace);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function computeBounceHeight(t: number, peak: number): number {
  // Smooth calm arc with one soft cushion settle hop (matching reference video feel)
  if (t < 0.68) {
    const u = t / 0.68;
    return Math.sin(u * Math.PI) * peak;
  }
  if (t < 0.92) {
    const u = (t - 0.68) / 0.24;
    return Math.sin(u * Math.PI) * (peak * 0.16);
  }
  return 0;
}

const detectSoftwareGl = (): boolean => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

interface DieAnimState {
  startQuat: THREE.Quaternion;
  endQuat: THREE.Quaternion;
  spinAxis: THREE.Vector3;
  spinTurns: number;
  baseX: number;
  driftX: number;
  peakY: number;
  yaw: number;
  durationMs: number;
  delayMs: number;
}

interface Dice3DPairProps {
  values: [number, number];
  rollSeq: number;
  compact?: boolean;
}

const ROLL_DURATION_LEFT = 680;
const ROLL_DURATION_RIGHT = 720;
const LEFT_YAW = 0.52;
const RIGHT_YAW = -0.48;
const REST_Y = 0.54;
const SHADOW_Y = -0.22;
const BASE_X_OFFSET = 0.85;

export const Dice3DPair: React.FC<Dice3DPairProps> = ({
  values,
  rollSeq,
  compact = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneCtxRef = useRef<{
    triggerRoll: (nextVals: [number, number], animate: boolean) => void;
    resize: () => void;
  } | null>(null);
  const lastSeqRef = useRef<number>(rollSeq);
  const latestValsRef = useRef<[number, number]>(values);

  useEffect(() => {
    latestValsRef.current = values;
  }, [values]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(120, host.clientWidth || (compact ? 186 : 310));
    const height = Math.max(80, host.clientHeight || (compact ? 114 : 186));

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    camera.position.set(0, 3.45, 4.1);
    camera.lookAt(0, 0.62, 0);

    // Sculptural 3-tone world-normal shader:
    // Guarantees unmistakable 3D depth on every rounded corner & side face:
    // Top = pure bright white, Left = cool silver, Front = pearl gray, Right = deeper slate
    const bodyGeo = new RoundedBoxGeometry(1, 1, 1, 8, 0.2);
    const bodyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0xfbfbff) },
        uLeft: { value: new THREE.Color(0xd2d0e3) },
        uFront: { value: new THREE.Color(0xbdbad2) },
        uRight: { value: new THREE.Color(0x8a86a4) },
        uBack: { value: new THREE.Color(0x7e7a98) },
        uBottom: { value: new THREE.Color(0x635e7c) },
        uSpecDir: { value: new THREE.Vector3(-0.32, 0.86, 0.4).normalize() },
        uViewDir: { value: new THREE.Vector3(0, 0.62, 0.78).normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldNormal;
        void main() {
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uLeft;
        uniform vec3 uFront;
        uniform vec3 uRight;
        uniform vec3 uBack;
        uniform vec3 uBottom;
        uniform vec3 uSpecDir;
        uniform vec3 uViewDir;
        varying vec3 vWorldNormal;

        void main() {
          vec3 n = normalize(vWorldNormal);
          // Crisp exponent highlights distinct flat faces while keeping rounded bevels silky smooth
          vec3 w = pow(abs(n), vec3(2.8));
          w /= (w.x + w.y + w.z + 0.0001);

          vec3 colX = n.x >= 0.0 ? uRight : uLeft;
          vec3 colY = n.y >= 0.0 ? uTop : uBottom;
          vec3 colZ = n.z >= 0.0 ? uFront : uBack;

          vec3 col = colX * w.x + colY * w.y + colZ * w.z;

          // Subtle bevel ridge darkening where two faces transition cleanly
          float flatDominance = max(max(w.x, w.y), w.z);
          float bevelShade = mix(0.91, 1.0, smoothstep(0.42, 0.88, flatDominance));
          col *= bevelShade;

          // Soft overhead ceramic sheen along upper rounded ridges
          vec3 h = normalize(uSpecDir + uViewDir);
          float spec = pow(max(dot(n, h), 0.0), 22.0) * 0.09;
          col = clamp(col + vec3(spec), 0.0, 1.0);

          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
    });
    const pipGeo = new THREE.CylinderGeometry(0.086, 0.086, 0.008, 28);
    const pipMat = new THREE.MeshBasicMaterial({
      color: 0x0b0912,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const leftDie = buildDieMesh(bodyGeo, bodyMat, pipGeo, pipMat);
    const rightDie = buildDieMesh(bodyGeo, bodyMat, pipGeo, pipMat);

    leftDie.position.set(-BASE_X_OFFSET, REST_Y, 0);
    rightDie.position.set(BASE_X_OFFSET, REST_Y, 0);
    leftDie.quaternion.copy(getTargetQuaternion(latestValsRef.current[0], LEFT_YAW));
    rightDie.quaternion.copy(getTargetQuaternion(latestValsRef.current[1], RIGHT_YAW));
    scene.add(leftDie);
    scene.add(rightDie);

    // Soft floating translucent oval ground shadows directly beneath each die
    const shadowTex = createSoftShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.22, 0.84);
    const leftShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });
    const rightShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });

    const leftShadow = new THREE.Mesh(shadowGeo, leftShadowMat);
    leftShadow.rotation.x = -Math.PI / 2;
    leftShadow.position.set(-BASE_X_OFFSET, SHADOW_Y, 0.08);
    scene.add(leftShadow);

    const rightShadow = new THREE.Mesh(shadowGeo, rightShadowMat);
    rightShadow.rotation.x = -Math.PI / 2;
    rightShadow.position.set(BASE_X_OFFSET, SHADOW_Y, 0.08);
    scene.add(rightShadow);

    let disposed = false;
    let frameId = 0;
    let animStart = 0;
    let rollingActive = false;
    let renderBusy = false;
    let renderDirty = false;
    let animLeft: DieAnimState | null = null;
    let animRight: DieAnimState | null = null;

    const tmpQuat = new THREE.Quaternion();
    const tmpSpin = new THREE.Quaternion();

    const applyDieFrame = (
      die: THREE.Group,
      shadow: THREE.Mesh,
      shadowMat: THREE.MeshBasicMaterial,
      state: DieAnimState,
      elapsedMs: number
    ): boolean => {
      const localMs = elapsedMs - state.delayMs;
      if (localMs <= 0) return false;
      const t = Math.min(1, localMs / state.durationMs);
      const ease = easeOutCubic(t);

      // Height arc & smooth horizontal settle
      const yLift = computeBounceHeight(t, state.peakY);
      const xOffset = Math.sin(t * Math.PI) * state.driftX * (1 - t * 0.5);
      die.position.set(state.baseX + xOffset, REST_Y + yLift, 0);

      // Smooth tumbling rotation converging accurately onto the landed result orientation
      const angle = (1 - ease) * state.spinTurns * Math.PI * 2;
      tmpSpin.setFromAxisAngle(state.spinAxis, angle);
      tmpQuat.copy(state.endQuat).premultiply(tmpSpin);
      die.quaternion.copy(tmpQuat);

      // Sync ambient oval ground shadow size & opacity to height above table
      const shadowScale = 1 - Math.min(0.38, yLift * 0.24);
      shadow.position.set(state.baseX + xOffset * 0.85, SHADOW_Y, 0.08);
      shadow.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = 0.9 - Math.min(0.42, yLift * 0.26);

      return t >= 1;
    };

    const scheduleSoftwareNext = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const drawSingle = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) drawSingle();
        };
        if (isSoftwareGl) scheduleSoftwareNext(done);
        else done();
      });
    };

    const tickRoll = () => {
      if (disposed || !rollingActive || !animLeft || !animRight) return;
      const elapsed = performance.now() - animStart;
      const leftDone = applyDieFrame(leftDie, leftShadow, leftShadowMat, animLeft, elapsed);
      const rightDone = applyDieFrame(rightDie, rightShadow, rightShadowMat, animRight, elapsed);

      renderer.render(scene, camera);

      if (leftDone && rightDone) {
        rollingActive = false;
        leftDie.position.set(-BASE_X_OFFSET, REST_Y, 0);
        rightDie.position.set(BASE_X_OFFSET, REST_Y, 0);
        leftDie.quaternion.copy(animLeft.endQuat);
        rightDie.quaternion.copy(animRight.endQuat);
        leftShadow.scale.set(1, 1, 1);
        rightShadow.scale.set(1, 1, 1);
        leftShadowMat.opacity = 0.92;
        rightShadowMat.opacity = 0.92;
        renderer.render(scene, camera);
        return;
      }

      if (isSoftwareGl) scheduleSoftwareNext(tickRoll);
      else frameId = requestAnimationFrame(tickRoll);
    };

    const triggerRoll = (nextVals: [number, number], animate: boolean) => {
      if (disposed) return;
      const leftTarget = getTargetQuaternion(nextVals[0], LEFT_YAW);
      const rightTarget = getTargetQuaternion(nextVals[1], RIGHT_YAW);

      if (!animate) {
        rollingActive = false;
        leftDie.position.set(-BASE_X_OFFSET, REST_Y, 0);
        rightDie.position.set(BASE_X_OFFSET, REST_Y, 0);
        leftDie.quaternion.copy(leftTarget);
        rightDie.quaternion.copy(rightTarget);
        leftShadow.scale.set(1, 1, 1);
        rightShadow.scale.set(1, 1, 1);
        leftShadowMat.opacity = 0.92;
        rightShadowMat.opacity = 0.92;
        drawSingle();
        return;
      }

      if (frameId) {
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }

      // Dynamic slightly randomized tumbling axes so every roll feels alive & natural
      const randAxis = (biasX: number) =>
        new THREE.Vector3(
          biasX + (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 0.7,
          0.65 + (Math.random() - 0.5) * 0.4
        ).normalize();

      animLeft = {
        startQuat: leftDie.quaternion.clone(),
        endQuat: leftTarget,
        spinAxis: randAxis(1.05),
        spinTurns: 1.5,
        baseX: -BASE_X_OFFSET,
        driftX: -0.14,
        peakY: 0.84,
        yaw: LEFT_YAW,
        durationMs: ROLL_DURATION_LEFT,
        delayMs: 0,
      };
      animRight = {
        startQuat: rightDie.quaternion.clone(),
        endQuat: rightTarget,
        spinAxis: randAxis(-1.0),
        spinTurns: 1.5,
        baseX: BASE_X_OFFSET,
        driftX: 0.16,
        peakY: 0.94,
        yaw: RIGHT_YAW,
        durationMs: ROLL_DURATION_RIGHT,
        delayMs: 30,
      };

      animStart = performance.now();
      rollingActive = true;
      tickRoll();
    };

    const resize = () => {
      if (disposed) return;
      const w = Math.max(120, host.clientWidth || (compact ? 186 : 310));
      const h = Math.max(80, host.clientHeight || (compact ? 114 : 186));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (!rollingActive) drawSingle();
    };

    sceneCtxRef.current = { triggerRoll, resize };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(host);

    drawSingle();

    return () => {
      disposed = true;
      sceneCtxRef.current = null;
      ro?.disconnect();
      if (frameId) {
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }
      bodyGeo.dispose();
      bodyMat.dispose();
      pipGeo.dispose();
      pipMat.dispose();
      shadowGeo.dispose();
      shadowTex.dispose();
      leftShadowMat.dispose();
      rightShadowMat.dispose();
      renderer.dispose();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, [compact]);

  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const isNewRoll = rollSeq !== lastSeqRef.current;
    lastSeqRef.current = rollSeq;
    ctx.triggerRoll(values, isNewRoll);
  }, [values, rollSeq]);

  return (
    <div
      ref={hostRef}
      className={
        compact
          ? 'relative mx-auto h-[clamp(54px,18cqw,104px)] w-[clamp(96px,32cqw,186px)] select-none'
          : 'relative mx-auto h-[clamp(62px,20cqw,172px)] w-[clamp(116px,38cqw,336px)] select-none'
      }
      role="img"
      aria-label={`Dice showing ${values[0]} and ${values[1]}`}
    />
  );
};

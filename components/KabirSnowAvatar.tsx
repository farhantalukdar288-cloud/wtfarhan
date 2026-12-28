import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aBasePos;
layout(location = 1) in vec4 aMeta;     // x: partId, y: limbWeight, z: phase, w: size
layout(location = 2) in vec3 aNormal;

uniform float uTime;
uniform float uPixelRatio;
uniform vec2 uResolution;
uniform vec2 uPointer;      // normalized -1..1
uniform float uScatter;     // 0..1 tap impulse

out float vAlpha;
out float vShade;
out float vPart;

mat3 rotY(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
}

mat3 rotX(float a) {
  float c = cos(a), s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
}

mat3 rotZ(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
}

void main() {
  float partId = aMeta.x;
  float w = aMeta.y;
  float phase = aMeta.z;
  float pSize = aMeta.w;

  // Cinematic slow swagger walk cycle (real human cadence)
  float walkSpeed = 2.05;
  float t = uTime * walkSpeed;
  float stride = sin(t);
  float oppStride = sin(t + 3.14159265);
  float doubleStep = abs(sin(t));

  vec3 pos = aBasePos;
  vec3 norm = aNormal;

  // Subtle breathing & chest expansion
  float breath = sin(uTime * 1.6) * 0.012;
  if (partId > 0.5 && partId < 2.5) {
    pos.xz *= (1.0 + breath * (1.0 - abs(pos.y - 0.25)));
  }

  // Part IDs:
  // 0: Head & Hair & Beard
  // 1: Neck & Upper Torso & Jacket Collar
  // 2: Lower Torso & Waist
  // 3: Left Arm, 4: Right Arm
  // 5: Left Leg, 6: Right Leg
  // 7: Ambient Floor/Swirl Snow

  if (partId < 0.5) {
    // Head: signature slight brooding forward tilt + subtle scan
    float headTiltX = 0.09 + sin(t * 2.0) * 0.025;
    float headTurnY = sin(uTime * 0.55) * 0.14 + uPointer.x * 0.28;
    vec3 pivot = vec3(0.0, 0.56, 0.01);
    vec3 rel = pos - pivot;
    rel = rotY(headTurnY) * rotX(headTiltX) * rel;
    // Subtle wind in messy hair
    if (pos.y > 0.68) {
      rel.x += sin(uTime * 2.8 + phase) * 0.008;
      rel.z += cos(uTime * 2.3 + phase) * 0.006;
    }
    pos = pivot + rel;
    norm = rotY(headTurnY) * rotX(headTiltX) * norm;
  } else if (partId < 1.5) {
    // Upper torso counter-rotation (real human biomechanics)
    float twistY = -stride * 0.11;
    float leanZ = stride * 0.025;
    vec3 pivot = vec3(0.0, 0.15, 0.0);
    vec3 rel = pos - pivot;
    rel = rotY(twistY) * rotZ(leanZ) * rel;
    pos = pivot + rel;
    norm = rotY(twistY) * rotZ(leanZ) * norm;
  } else if (partId < 2.5) {
    // Pelvis / waist subtle hip sway
    float hipTwist = stride * 0.07;
    pos = rotY(hipTwist) * pos;
    pos.x += stride * 0.018;
  } else if (partId < 3.5) {
    // Left Arm (swings opposite to left leg, natural elbow bend)
    vec3 shoulder = vec3(-0.23, 0.45, 0.0);
    vec3 rel = pos - shoulder;
    float swingX = oppStride * 0.34;
    float elbowBend = max(0.0, -oppStride) * 0.28 + 0.14;
    // Lower arm bends more than upper arm
    rel = rotX(swingX + w * elbowBend) * rotZ(-0.07) * rel;
    // Match upper torso twist
    vec3 torsoPivot = vec3(0.0, 0.15, 0.0);
    pos = torsoPivot + rotY(-stride * 0.11) * (shoulder + rel - torsoPivot);
  } else if (partId < 4.5) {
    // Right Arm (confident relaxed swagger)
    vec3 shoulder = vec3(0.23, 0.45, 0.0);
    vec3 rel = pos - shoulder;
    float swingX = stride * 0.34;
    float elbowBend = max(0.0, -stride) * 0.28 + 0.14;
    rel = rotX(swingX + w * elbowBend) * rotZ(0.07) * rel;
    vec3 torsoPivot = vec3(0.0, 0.15, 0.0);
    pos = torsoPivot + rotY(-stride * 0.11) * (shoulder + rel - torsoPivot);
  } else if (partId < 5.5) {
    // Left Leg (hip swing + knee flexion during forward step)
    vec3 hip = vec3(-0.105, 0.04, 0.0);
    vec3 rel = pos - hip;
    float hipAngle = stride * 0.44;
    float kneeBend = max(0.0, cos(t)) * 0.52 * smoothstep(0.35, 0.95, w);
    rel = rotX(hipAngle - kneeBend) * rel;
    pos = hip + rel;
  } else if (partId < 6.5) {
    // Right Leg
    vec3 hip = vec3(0.105, 0.04, 0.0);
    vec3 rel = pos - hip;
    float hipAngle = oppStride * 0.44;
    float kneeBend = max(0.0, cos(t + 3.14159265)) * 0.52 * smoothstep(0.35, 0.95, w);
    rel = rotX(hipAngle - kneeBend) * rel;
    pos = hip + rel;
  } else {
    // Swirling snow drift around feet
    float ang = phase + uTime * 0.35;
    float rad = 0.35 + w * 0.85;
    pos.x = cos(ang) * rad;
    pos.z = sin(ang) * rad;
    pos.y = -0.82 + mod(w * 1.4 + uTime * 0.12, 0.45);
  }

  // Vertical gait bob + subtle angled cinematic camera stance (22 deg)
  if (partId < 6.5) {
    pos.y += doubleStep * 0.024 - 0.02;
    float viewYaw = 0.36 + sin(uTime * 0.25) * 0.12 + uPointer.x * 0.32;
    pos = rotY(viewYaw) * pos;
    norm = rotY(viewYaw) * norm;
  }

  // Interactive snow gust scatter on touch/tap
  if (uScatter > 0.001) {
    vec3 burstDir = normalize(vec3(sin(phase * 3.1), cos(phase * 2.3) + 0.4, cos(phase * 1.7)));
    pos += burstDir * uScatter * (0.18 + fract(phase) * 0.32);
  }

  // Perspective camera projection
  float camDist = 2.55;
  float zDepth = camDist - pos.z;
  float fov = 1.55;
  float aspect = uResolution.x / max(1.0, uResolution.y);

  vec2 proj = (pos.xy * fov) / zDepth;
  proj.x /= aspect;

  gl_Position = vec4(proj, pos.z * 0.2, 1.0);

  // 3D Rim & Key Lighting for sculpted non-cartoon facial/body definition
  vec3 keyLight = normalize(vec3(0.55, 0.75, 0.65));
  vec3 rimLight = normalize(vec3(-0.7, 0.35, -0.5));
  float diff = max(0.18, dot(normalize(norm), keyLight));
  float rim = pow(max(0.0, dot(normalize(norm), rimLight)), 2.0) * 0.65;

  vShade = clamp(diff + rim, 0.22, 1.15);
  vPart = partId;
  vAlpha = (partId > 6.5)
    ? (0.18 + 0.25 * sin(uTime * 1.5 + phase))
    : clamp(0.55 + (pos.z + 0.3) * 0.7, 0.38, 0.96);

  float depthScale = clamp(2.4 / zDepth, 0.65, 1.45);
  gl_PointSize = pSize * depthScale * uPixelRatio;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in float vAlpha;
in float vShade;
in float vPart;

out vec4 outColor;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float d = length(c) * 2.0;
  if (d > 1.0) discard;

  // Soft crystalline snow-particle falloff
  float core = smoothstep(1.0, 0.15, d);

  // Crisp glacial white with subtle cool-blue shadow & site accent hint on rim
  vec3 shadowCol = vec3(0.68, 0.80, 0.94);
  vec3 highlightCol = vec3(0.97, 0.99, 1.0);
  vec3 col = mix(shadowCol, highlightCol, clamp(vShade, 0.0, 1.0));

  outColor = vec4(col, core * vAlpha);
}
`;

interface ParticleData {
  positions: Float32Array;
  meta: Float32Array;
  normals: Float32Array;
  count: number;
}

function buildKabirAnatomy(isMobile: boolean): ParticleData {
  const posList: number[] = [];
  const metaList: number[] = [];
  const normList: number[] = [];

  const pushPoint = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    partId: number,
    limbWeight: number,
    size: number
  ) => {
    posList.push(x, y, z);
    metaList.push(partId, limbWeight, Math.random() * Math.PI * 2, size);
    const len = Math.hypot(nx, ny, nz) || 1;
    normList.push(nx / len, ny / len, nz / len);
  };

  const scale = isMobile ? 0.78 : 1.0;
  const n = (base: number) => Math.max(20, Math.round(base * scale));

  // 1. HEAD — Sculpted jawline, cheekbones, brow & nose bridge (NO sunglasses)
  for (let i = 0; i < n(340); i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(2 * Math.random() - 1);
    const sx = Math.sin(v) * Math.cos(u);
    const sy = Math.cos(v);
    const sz = Math.sin(v) * Math.sin(u);

    // Realistic cranial & jaw proportions
    let rx = 0.086;
    let ry = 0.108;
    let rz = 0.096;
    if (sy < 0) {
      // Tapered masculine jaw
      rx *= 1.0 + sy * 0.24;
      rz *= 1.0 + sy * 0.16;
    }
    let x = sx * rx;
    let y = 0.675 + sy * ry;
    let z = sz * rz;

    // Subtle nose bridge & brow ridge on front face (+Z)
    if (sz > 0.65 && sy > -0.25 && sy < 0.35 && Math.abs(sx) < 0.22) {
      z += 0.016 * (1.0 - Math.abs(sx) / 0.22);
    }
    // Eye socket subtle recess (gives intense gaze without sunglasses)
    if (sz > 0.6 && sy > 0.05 && sy < 0.25 && Math.abs(sx) > 0.2 && Math.abs(sx) < 0.55) {
      z -= 0.008;
    }

    pushPoint(x, y, z, sx, sy, sz, 0, 0.5, 1.85 + Math.random() * 0.9);
  }

  // 2. SIGNATURE KABIR SINGH MESSY WAVY HAIR (voluminous, swept back & tousled)
  for (let i = 0; i < n(380); i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(Math.random() * 1.18 - 0.18); // upper & back hemisphere
    const sx = Math.sin(v) * Math.cos(u);
    const sy = Math.cos(v);
    const sz = Math.sin(v) * Math.sin(u);

    // Skip clean front face area so face stays sharp
    if (sz > 0.42 && sy < 0.48) continue;

    const wave = Math.sin(u * 5.0 + sy * 6.0) * 0.014 + Math.random() * 0.016;
    const radScale = 1.14 + wave * 6.5;
    const x = sx * 0.092 * radScale;
    const y = 0.688 + sy * 0.116 * radScale + (sy > 0.5 ? 0.018 : 0);
    const z = sz * 0.104 * radScale - 0.008;

    pushPoint(x, y, z, sx, sy + 0.3, sz, 0, 1.0, 2.05 + Math.random() * 1.2);
  }

  // 3. THICK FULL BEARD & MUSTACHE (iconic Kabir Singh jawline texture)
  for (let i = 0; i < n(260); i++) {
    const angle = (Math.random() - 0.5) * Math.PI * 1.15; // front lower arc
    const h = Math.random(); // 0 = chin bottom, 1 = cheekbone line
    const y = 0.562 + h * 0.088;
    const jawWidth = 0.068 + h * 0.022;
    const depth = 0.086 + (1.0 - h) * 0.012;

    const x = Math.sin(angle) * jawWidth + (Math.random() - 0.5) * 0.008;
    const z = Math.cos(angle) * depth + 0.006 + Math.random() * 0.008;

    // Leave subtle lip opening
    if (Math.abs(x) < 0.024 && y > 0.602 && y < 0.618) continue;

    pushPoint(x, y, z, x, -0.35, z, 0, 0.2, 1.95 + Math.random() * 0.95);
  }

  // 4. NECK + BROAD ATHLETIC UPPER TORSO & OPEN JACKET COLLAR
  for (let i = 0; i < n(680); i++) {
    const t = Math.random(); // 0 = mid-torso (0.16), 1 = neck top (0.56)
    const y = 0.16 + t * 0.40;
    const theta = Math.random() * Math.PI * 2;

    let rx: number;
    let rz: number;
    if (y > 0.48) {
      // Muscular neck
      const nt = (y - 0.48) / 0.08;
      rx = 0.068 - nt * 0.012;
      rz = 0.066 - nt * 0.01;
    } else {
      // Broad shoulders tapering cleanly toward waist
      const st = (y - 0.16) / 0.32;
      rx = 0.155 + Math.pow(st, 0.75) * 0.075;
      rz = 0.095 + Math.sin(st * Math.PI) * 0.032;
    }

    const shell = 0.88 + Math.random() * 0.14;
    const x = Math.cos(theta) * rx * shell;
    const z = Math.sin(theta) * rz * shell;

    // Raised jacket lapel ridge along front V-neck
    const isLapel = z > 0.06 && y > 0.26 && y < 0.49 && Math.abs(Math.abs(x) - (0.03 + (y - 0.26) * 0.22)) < 0.022;
    const finalZ = isLapel ? z + 0.016 : z;
    const size = isLapel ? 2.25 : 1.85 + Math.random() * 0.95;

    pushPoint(x, y, finalZ, x, 0.15, z, 1, t, size);
  }

  // 5. LOWER TORSO / WAIST & JACKET HEM
  for (let i = 0; i < n(280); i++) {
    const t = Math.random(); // 0 = hip (-0.02), 1 = mid-torso (0.16)
    const y = -0.02 + t * 0.18;
    const theta = Math.random() * Math.PI * 2;
    const rx = 0.152 + (1.0 - t) * 0.012;
    const rz = 0.098;
    const shell = 0.9 + Math.random() * 0.12;
    const x = Math.cos(theta) * rx * shell;
    const z = Math.sin(theta) * rz * shell;
    pushPoint(x, y, z, x, 0.0, z, 2, 1.0 - t, 1.85 + Math.random() * 0.9);
  }

  // 6. LEFT & RIGHT ARMS (Deltoid -> Bicep -> Forearm -> Hand)
  for (const side of [-1, 1]) {
    const partId = side < 0 ? 3 : 4;
    for (let i = 0; i < n(260); i++) {
      const w = Math.random(); // 0 = shoulder, 1 = fingertips
      const y = 0.45 - w * 0.52;
      const theta = Math.random() * Math.PI * 2;

      // Realistic arm taper (deltoid -> forearm -> wrist/hand)
      const radius =
        w < 0.2
          ? 0.056 - w * 0.04
          : w < 0.82
          ? 0.048 - (w - 0.2) * 0.024
          : 0.032 - (w - 0.82) * 0.06;

      const xCenter = side * (0.225 + w * 0.035);
      const zCenter = w * 0.03;
      const x = xCenter + Math.cos(theta) * radius;
      const z = zCenter + Math.sin(theta) * radius * 1.05;

      pushPoint(x, y, z, Math.cos(theta) + side * 0.4, -0.1, Math.sin(theta), partId, w, 1.8 + Math.random() * 0.85);
    }
  }

  // 7. LEFT & RIGHT LEGS (Thigh -> Knee -> Calf -> Boot)
  for (const side of [-1, 1]) {
    const partId = side < 0 ? 5 : 6;
    for (let i = 0; i < n(360); i++) {
      const w = Math.random(); // 0 = hip (0.04), 1 = boot sole (-0.82)
      const y = 0.04 - w * 0.86;
      const theta = Math.random() * Math.PI * 2;

      let rx = 0.078 - w * 0.034;
      let rz = 0.082 - w * 0.034;
      let zOffset = 0;

      // Boot silhouette at bottom (w > 0.88)
      if (w > 0.88) {
        const bt = (w - 0.88) / 0.12;
        rx = 0.048 + bt * 0.008;
        rz = 0.055 + bt * 0.038;
        zOffset = bt * 0.032;
      }

      const xCenter = side * (0.105 - w * 0.015);
      const x = xCenter + Math.cos(theta) * rx;
      const z = zOffset + Math.sin(theta) * rz;

      pushPoint(x, y, z, Math.cos(theta) + side * 0.2, 0.0, Math.sin(theta), partId, w, 1.85 + Math.random() * 0.9);
    }
  }

  // 8. SUBTLE GROUND SNOW SWIRL AROUND BOOTS
  for (let i = 0; i < n(140); i++) {
    pushPoint(0, -0.82, 0, 0, 1, 0, 7, Math.random(), 1.6 + Math.random() * 1.2);
  }

  return {
    positions: new Float32Array(posList),
    meta: new Float32Array(metaList),
    normals: new Float32Array(normList),
    count: posList.length / 3,
  };
}

export default function KabirSnowAvatar() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    const isMobile = window.innerWidth < 768;
    const data = buildKabirAnatomy(isMobile);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const createBuffer = (arr: Float32Array, loc: number, size: number) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buf;
    };

    const posBuf = createBuffer(data.positions, 0, 3);
    const metaBuf = createBuffer(data.meta, 1, 4);
    const normBuf = createBuffer(data.normals, 2, 3);

    const uTimeLoc = gl.getUniformLocation(program, 'uTime');
    const uPixelRatioLoc = gl.getUniformLocation(program, 'uPixelRatio');
    const uResolutionLoc = gl.getUniformLocation(program, 'uResolution');
    const uPointerLoc = gl.getUniformLocation(program, 'uPointer');
    const uScatterLoc = gl.getUniformLocation(program, 'uScatter');

    let pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * pixelRatio);
      canvas.height = Math.floor(h * pixelRatio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    let targetPtrX = 0;
    let targetPtrY = 0;
    let ptrX = 0;
    let ptrY = 0;
    let scatter = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetPtrX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      targetPtrY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };

    const onPointerDown = (e: PointerEvent) => {
      onPointerMove(e);
      scatter = 1.0;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    let rafId = 0;
    const startTime = performance.now();
    let lastFrame = startTime;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) return;

      // Smooth 40fps cap on mobile to stay cool & battery-friendly
      if (isMobile && now - lastFrame < 24) return;
      lastFrame = now;

      const elapsed = (now - startTime) * 0.001;
      ptrX += (targetPtrX - ptrX) * 0.06;
      ptrY += (targetPtrY - ptrY) * 0.06;
      scatter *= 0.91;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.uniform1f(uTimeLoc, elapsed);
      gl.uniform1f(uPixelRatioLoc, pixelRatio);
      gl.uniform2f(uResolutionLoc, canvas.width, canvas.height);
      gl.uniform2f(uPointerLoc, ptrX, ptrY);
      gl.uniform1f(uScatterLoc, scatter);

      gl.drawArrays(gl.POINTS, 0, data.count);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(metaBuf);
      gl.deleteBuffer(normBuf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        display: 'block',
        touchAction: 'manipulation',
      }}
    />
  );
}

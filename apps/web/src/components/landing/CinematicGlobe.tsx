'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type IncidentPhase = 'healthy' | 'outage' | 'diagnosing' | 'verifying' | 'restored';

interface CinematicGlobeProps {
  phase: IncidentPhase;
  className?: string;
}

interface ProbeNode {
  id: string;
  label: string;
  lat: number;
  lon: number;
  isTarget?: boolean;
}

const PROBE_NODES: ProbeNode[] = [
  { id: 'lon', label: 'London', lat: 51.5, lon: -0.1 },
  { id: 'fra', label: 'Frankfurt', lat: 50.1, lon: 8.6 },
  { id: 'nyc', label: 'New York', lat: 40.7, lon: -74.0 },
  { id: 'mum', label: 'Mumbai · demo.clientsite.in', lat: 19.0, lon: 72.8, isTarget: true },
  { id: 'sin', label: 'Singapore', lat: 1.3, lon: 103.8 },
  { id: 'tok', label: 'Tokyo', lat: 35.6, lon: 139.7 },
  { id: 'dxb', label: 'Dubai', lat: 25.2, lon: 55.3 },
  { id: 'cpt', label: 'Cape Town', lat: -33.9, lon: 18.4 },
  { id: 'syd', label: 'Sydney', lat: -33.8, lon: 151.2 },
];

const ARC_PAIRS: Array<[number, number, boolean]> = [
  [0, 1, false],
  [1, 6, false],
  [6, 3, true],
  [0, 3, true],
  [3, 4, true],
  [4, 5, false],
  [4, 8, false],
  [1, 7, false],
  [0, 2, false],
];

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

const GLOBE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Ultra-fast 60fps GLSL Earth shader (optimized 2-octave noise + analytical city clusters)
const GLOBE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAlertLevel;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  varying vec3 vViewDir;

  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
          mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
          mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 n = normalize(vPosition);

    // Fast 2-octave continent mask (~4x faster than 12-octave FBM)
    float c1 = noise(n * 2.4 + vec3(0.5, -0.15, 0.85));
    float c2 = noise(n * 5.2 + vec3(2.4, 1.1, -1.7));
    float landMask = smoothstep(0.49, 0.56, c1 * 0.7 + c2 * 0.3);

    // Fine glowing city-light pinpoints
    vec2 gridUv = vec2(vUv.x * 260.0, vUv.y * 130.0);
    vec2 cell = fract(gridUv) - 0.5;
    float dotShape = 1.0 - smoothstep(0.10, 0.24, length(cell));
    float metro = smoothstep(0.52, 0.82, c2);
    float sparkle = 0.8 + 0.2 * sin(uTime * 2.0 + floor(gridUv.x) * 11.3 + floor(gridUv.y) * 7.7);

    // Subtle lat/lon telemetry lines
    float latLine = smoothstep(0.988, 1.0, abs(cos(vUv.y * 3.14159265 * 12.0)));
    float lonLine = smoothstep(0.992, 1.0, abs(cos(vUv.x * 3.14159265 * 24.0)));
    float graticule = max(latLine, lonLine) * 0.05;

    // Directional solar horizon light & razor Fresnel rim
    vec3 sunDir = normalize(vec3(-0.78, 0.32, 0.52));
    float diff = max(dot(vNormal, sunDir), 0.0);
    float ndv = max(dot(vNormal, vViewDir), 0.0);
    float fresnel = pow(1.0 - ndv, 4.2);

    vec3 color = mix(vec3(0.016, 0.020, 0.030), vec3(0.048, 0.053, 0.068), landMask);
    color += vec3(0.22, 0.13, 0.07) * pow(diff, 2.6) * (0.35 + 0.65 * landMask);

    vec3 cityColor = mix(vec3(0.98, 0.44, 0.08), vec3(1.0, 0.86, 0.56), metro);
    color += cityColor * landMask * dotShape * (0.24 + 1.1 * metro) * sparkle;
    color += vec3(0.95, 0.92, 0.86) * graticule;

    vec3 warmRim = mix(vec3(1.0, 0.54, 0.18), vec3(0.98, 0.30, 0.22), uAlertLevel * 0.45);
    vec3 spaceRim = vec3(0.75, 0.82, 0.96);
    float sunFactor = smoothstep(-0.25, 0.75, dot(vNormal, sunDir));
    color += mix(spaceRim * 0.42, warmRim * 1.4, sunFactor) * fresnel;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const ATMO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ATMO_FRAGMENT_SHADER = /* glsl */ `
  uniform float uAlertLevel;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndv = max(dot(vNormal, vViewDir), 0.0);
    float rim = pow(clamp(0.55 - ndv, 0.0, 1.0), 4.8);
    vec3 glow = mix(vec3(0.98, 0.48, 0.14), vec3(0.95, 0.26, 0.18), uAlertLevel * 0.45);
    gl_FragColor = vec4(glow, rim * 0.58);
  }
`;

export const CinematicGlobe = React.memo(function CinematicGlobe({
  phase,
  className = '',
}: CinematicGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<IncidentPhase>(phase);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth,
      h: container.clientHeight || window.innerHeight,
    });

    const { w: initW, h: initH } = getSize();
    renderer.setSize(initW, initH);
    // Cap DPR to 1.25 for silky 60fps across laptops & 4K screens
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 100);
    camera.position.set(0, 0.08, 5.55);

    const rigGroup = new THREE.Group();
    const updateRigLayout = (width: number) => {
      if (width >= 1120) {
        rigGroup.position.set(0.76, -0.05, 0);
        rigGroup.scale.setScalar(1.1);
      } else if (width >= 768) {
        rigGroup.position.set(0.32, -0.08, 0);
        rigGroup.scale.setScalar(0.94);
      } else {
        rigGroup.position.set(0, 0.35, -0.6);
        rigGroup.scale.setScalar(0.84);
      }
    };
    updateRigLayout(initW);
    scene.add(rigGroup);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.y = -2.5;
    globeGroup.rotation.x = 0.22;
    rigGroup.add(globeGroup);

    const RADIUS = 1.66;

    const globeUniforms = { uTime: { value: 0 }, uAlertLevel: { value: 0 } };
    const globeGeo = new THREE.SphereGeometry(RADIUS, 48, 48);
    const globeMat = new THREE.ShaderMaterial({
      vertexShader: GLOBE_VERTEX_SHADER,
      fragmentShader: GLOBE_FRAGMENT_SHADER,
      uniforms: globeUniforms,
    });
    globeGroup.add(new THREE.Mesh(globeGeo, globeMat));

    const atmoUniforms = { uAlertLevel: { value: 0 } };
    const atmoGeo = new THREE.SphereGeometry(RADIUS * 1.11, 40, 40);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERTEX_SHADER,
      fragmentShader: ATMO_FRAGMENT_SHADER,
      uniforms: atmoUniforms,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    rigGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    const ringGeo1 = new THREE.RingGeometry(RADIUS * 1.24, RADIUS * 1.245, 96);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0xf5f2eb,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
    });
    const orbitRing1 = new THREE.Mesh(ringGeo1, ringMat1);
    orbitRing1.rotation.x = Math.PI * 0.44;
    orbitRing1.rotation.y = -0.22;
    rigGroup.add(orbitRing1);

    const nodeVectors = PROBE_NODES.map((n) => latLonToVector3(n.lat, n.lon, RADIUS + 0.02));
    const healthyColor = new THREE.Color('#22c55e');
    const outageColor = new THREE.Color('#ef4444');
    const warnColor = new THREE.Color('#f97316');

    const nodeMeshes: Array<{
      core: THREE.Mesh;
      ring: THREE.Mesh;
      isTarget: boolean;
      offset: number;
    }> = [];

    const coreGeo = new THREE.SphereGeometry(0.032, 12, 12);
    const pulseRingGeo = new THREE.RingGeometry(0.042, 0.062, 24);

    PROBE_NODES.forEach((node, idx) => {
      const pos = nodeVectors[idx];
      const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: healthyColor.clone() }));
      core.position.copy(pos);
      if (node.isTarget) core.scale.setScalar(1.4);
      globeGroup.add(core);

      const ring = new THREE.Mesh(
        pulseRingGeo,
        new THREE.MeshBasicMaterial({
          color: healthyColor.clone(),
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
        })
      );
      ring.position.copy(pos.clone().multiplyScalar(1.003));
      ring.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(ring);

      nodeMeshes.push({ core, ring, isTarget: Boolean(node.isTarget), offset: idx * 0.65 });
    });

    const arcEntries: Array<{
      line: THREE.Line;
      mat: THREE.LineBasicMaterial;
      packet: THREE.Mesh;
      packetMat: THREE.MeshBasicMaterial;
      curve: THREE.QuadraticBezierCurve3;
      isTargetArc: boolean;
      speed: number;
      phaseOffset: number;
    }> = [];

    const packetGeo = new THREE.SphereGeometry(0.022, 8, 8);
    ARC_PAIRS.forEach(([startIdx, endIdx, isTargetArc], idx) => {
      const start = nodeVectors[startIdx];
      const end = nodeVectors[endIdx];
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      mid.normalize().multiplyScalar(RADIUS + 0.22 + dist * 0.16);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));
      const mat = new THREE.LineBasicMaterial({
        color: healthyColor.clone(),
        transparent: true,
        opacity: 0.45,
      });
      const line = new THREE.Line(geometry, mat);
      globeGroup.add(line);

      const packetMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#86efac'),
        transparent: true,
        opacity: 0.95,
      });
      const packet = new THREE.Mesh(packetGeo, packetMat);
      globeGroup.add(packet);

      arcEntries.push({
        line,
        mat,
        packet,
        packetMat,
        curve,
        isTargetArc,
        speed: 0.28 + (idx % 3) * 0.08,
        phaseOffset: idx * 0.21,
      });
    });

    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 16;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      starPositions[i * 3 + 2] = -2 - Math.random() * 6;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xf5e8d8,
      size: 0.026,
      transparent: true,
      opacity: 0.45,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let isVisible = true;

    const onPointerMove = (e: PointerEvent) => {
      if (!isVisible) return;
      targetMouseX = ((e.clientX / window.innerWidth) * 2 - 1) * 0.24;
      targetMouseY = ((e.clientY / window.innerHeight) * 2 - 1) * 0.14;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateRigLayout(w);
    });
    resizeObserver.observe(container);

    // Pause WebGL completely when Hero scrolls out of view (0% GPU burn in Chapters 2-9)
    let animId = 0;
    const clock = new THREE.Clock();
    let currentAlertLevel = 0;
    let continuousSpin = -2.52;

    const animate = () => {
      if (!isVisible) return;
      animId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const activePhase = phaseRef.current;

      const desiredAlert =
        activePhase === 'outage'
          ? 1.0
          : activePhase === 'diagnosing'
            ? 0.72
            : activePhase === 'verifying'
              ? 0.4
              : 0.0;

      currentAlertLevel += (desiredAlert - currentAlertLevel) * 0.05;
      globeUniforms.uTime.value = elapsed;
      globeUniforms.uAlertLevel.value = currentAlertLevel;
      atmoUniforms.uAlertLevel.value = currentAlertLevel;

      continuousSpin += delta * 0.075;
      currentMouseX += (targetMouseX - currentMouseX) * 0.04;
      currentMouseY += (targetMouseY - currentMouseY) * 0.04;

      globeGroup.rotation.y = continuousSpin + currentMouseX;
      globeGroup.rotation.x = 0.22 + currentMouseY * 0.6;
      orbitRing1.rotation.z = elapsed * 0.05;
      stars.rotation.y = elapsed * 0.01;

      nodeMeshes.forEach((n) => {
        const coreMat = n.core.material as THREE.MeshBasicMaterial;
        const rMat = n.ring.material as THREE.MeshBasicMaterial;

        let nodeColor = healthyColor;
        let pulseSpeed = 0.72;
        let maxScale = 2.6;

        if (n.isTarget) {
          if (activePhase === 'outage') {
            nodeColor = outageColor;
            pulseSpeed = 1.7;
            maxScale = 4.4;
          } else if (activePhase === 'diagnosing' || activePhase === 'verifying') {
            nodeColor = warnColor;
            pulseSpeed = 1.25;
            maxScale = 3.4;
          } else if (activePhase === 'restored') {
            nodeColor = healthyColor;
            pulseSpeed = 1.15;
            maxScale = 3.4;
          }
        }

        coreMat.color.lerp(nodeColor, 0.1);
        rMat.color.lerp(nodeColor, 0.1);

        const t1 = (elapsed * pulseSpeed + n.offset) % 1;
        n.ring.scale.setScalar(1 + t1 * maxScale);
        rMat.opacity = (1 - t1) * (n.isTarget && activePhase === 'outage' ? 0.92 : 0.65);
      });

      arcEntries.forEach((arc) => {
        if (arc.isTargetArc && activePhase === 'outage') {
          arc.mat.color.lerp(outageColor, 0.1);
          arc.mat.opacity = 0.25 + 0.35 * Math.abs(Math.sin(elapsed * 5.0));
          arc.packetMat.color.lerp(outageColor, 0.15);
          const brokenT = (elapsed * 0.48 + arc.phaseOffset) % 0.52;
          arc.packet.position.copy(arc.curve.getPoint(brokenT));
          arc.packetMat.opacity = brokenT > 0.45 ? 0 : 0.92;
        } else if (arc.isTargetArc && (activePhase === 'diagnosing' || activePhase === 'verifying')) {
          arc.mat.color.lerp(warnColor, 0.1);
          arc.mat.opacity = 0.6;
          arc.packetMat.color.lerp(warnColor, 0.15);
          const t = (elapsed * arc.speed * 1.4 + arc.phaseOffset) % 1;
          arc.packet.position.copy(arc.curve.getPoint(t));
          arc.packetMat.opacity = 0.95;
        } else {
          arc.mat.color.lerp(healthyColor, 0.08);
          arc.mat.opacity = arc.isTargetArc && activePhase === 'restored' ? 0.72 : 0.44;
          arc.packetMat.color.lerp(new THREE.Color('#86efac'), 0.1);
          const t = (elapsed * arc.speed + arc.phaseOffset) % 1;
          arc.packet.position.copy(arc.curve.getPoint(t));
          arc.packetMat.opacity = 0.92;
        }
      });

      renderer.render(scene, camera);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !isVisible) {
          isVisible = true;
          clock.getDelta();
          animate();
        } else if (!nowVisible && isVisible) {
          isVisible = false;
          cancelAnimationFrame(animId);
        }
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    animate();

    return () => {
      isVisible = false;
      cancelAnimationFrame(animId);
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      globeGeo.dispose();
      globeMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      coreGeo.dispose();
      pulseRingGeo.dispose();
      packetGeo.dispose();
      starGeo.dispose();
      starMat.dispose();
      nodeMeshes.forEach((n) => {
        (n.core.material as THREE.Material).dispose();
        (n.ring.material as THREE.Material).dispose();
      });
      arcEntries.forEach((a) => {
        a.line.geometry.dispose();
        a.mat.dispose();
        a.packetMat.dispose();
      });
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className={`cine-globe-fallback ${className}`} aria-label="Global infrastructure visualization">
        <div className={`cine-globe-fallback-orb phase-${phase}`}>
          <div className="cine-globe-fallback-node" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`cine-globe-fullbleed ${className}`}
      aria-label="Interactive 3D global infrastructure monitoring globe"
    />
  );
});

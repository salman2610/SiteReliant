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
  [0, 1, false], // London -> Frankfurt
  [1, 6, false], // Frankfurt -> Dubai
  [6, 3, true],  // Dubai -> Mumbai (target incident arc)
  [0, 3, true],  // London -> Mumbai (target incident arc)
  [3, 4, true],  // Mumbai -> Singapore (target incident arc)
  [4, 5, false], // Singapore -> Tokyo
  [4, 8, false], // Singapore -> Sydney
  [1, 7, false], // Frankfurt -> Cape Town
  [0, 2, false], // London -> New York
];

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

// GLSL Vertex Shader for the Obsidian + Illuminated Dot-Matrix Globe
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

// GLSL Fragment Shader: Procedural continents, amber city-light dot matrix, telemetry grid & warm horizon rim
const GLOBE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAlertLevel;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  varying vec3 vViewDir;

  // Compact 3D hash / value noise for organic procedural landmasses
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 n = normalize(vPosition);

    // Procedural continent silhouette
    float continentNoise = fbm(n * 2.4 + vec3(0.4, -0.2, 0.8));
    float detailNoise = fbm(n * 7.5 + vec3(3.1, 1.4, -2.2));
    float landMask = smoothstep(0.47, 0.56, continentNoise + detailNoise * 0.12);

    // Dot-matrix city-light grid on landmasses
    vec2 gridUv = vec2(vUv.x * 190.0, vUv.y * 95.0);
    vec2 gridCell = fract(gridUv) - 0.5;
    float dotDist = length(gridCell);
    float dotShape = 1.0 - smoothstep(0.14, 0.28, dotDist);

    // Cluster intensity for dense coastal/metro lights
    float cityCluster = smoothstep(0.42, 0.78, fbm(n * 9.5 + vec3(2.0)));
    float twinkle = 0.82 + 0.18 * sin(uTime * 1.8 + floor(gridUv.x) * 12.7 + floor(gridUv.y) * 7.3);

    // Subtle lat/lon telemetry wireframe
    float latLine = smoothstep(0.975, 1.0, abs(cos(vUv.y * 3.14159265 * 12.0)));
    float lonLine = smoothstep(0.985, 1.0, abs(cos(vUv.x * 3.14159265 * 24.0)));
    float graticule = max(latLine, lonLine) * 0.07;

    // Lighting & Fresnel rim
    vec3 lightDir = normalize(vec3(-0.75, 0.35, 0.55));
    float diff = max(dot(vNormal, lightDir), 0.0);
    float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.1);

    // Base Obsidian Ocean & Elevated Slate Land
    vec3 oceanColor = vec3(0.025, 0.032, 0.048);
    vec3 landColor = vec3(0.068, 0.075, 0.095);
    vec3 baseColor = mix(oceanColor, landColor, landMask);

    // Subtle day-side warm illumination
    baseColor += vec3(0.16, 0.11, 0.07) * pow(diff, 2.2) * (0.35 + 0.65 * landMask);

    // Glowing Signal-Orange / Amber City Lights
    vec3 cityAmber = mix(vec3(0.98, 0.45, 0.09), vec3(1.0, 0.82, 0.48), cityCluster);
    float cityGlow = landMask * dotShape * (0.28 + 0.95 * cityCluster) * twinkle;
    baseColor += cityAmber * cityGlow * 1.15;

    // Add telemetry graticule
    baseColor += vec3(0.95, 0.92, 0.86) * graticule;

    // Warm atmospheric horizon rim (shifts subtly warmer during alert)
    vec3 rimTint = mix(vec3(0.98, 0.52, 0.16), vec3(0.96, 0.30, 0.22), uAlertLevel * 0.45);
    vec3 coolRim = vec3(0.85, 0.88, 0.95);
    float sunSide = smoothstep(-0.3, 0.8, dot(vNormal, lightDir));
    baseColor += mix(coolRim * 0.35, rimTint * 1.15, sunSide) * fresnel;

    gl_FragColor = vec4(baseColor, 1.0);
  }
`;

// GLSL Atmospheric Glow Shader (outer halo)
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
    float intensity = pow(0.68 - dot(vNormal, vViewDir), 3.4);
    intensity = clamp(intensity, 0.0, 1.0);
    vec3 warmGlow = mix(vec3(0.98, 0.50, 0.15), vec3(0.95, 0.28, 0.20), uAlertLevel * 0.4);
    gl_FragColor = vec4(warmGlow, intensity * 0.72);
  }
`;

export function CinematicGlobe({ phase, className = '' }: CinematicGlobeProps) {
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

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 560;
    const isMobile = window.innerWidth < 768;

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 5.15);

    // Master rotating globe group
    const globeGroup = new THREE.Group();
    // Orient initially toward Europe / India / Asia matching the concept render
    globeGroup.rotation.y = -2.55;
    globeGroup.rotation.x = 0.24;
    scene.add(globeGroup);

    const RADIUS = 1.68;

    // 1. Globe Mesh with custom GLSL shader
    const globeUniforms = {
      uTime: { value: 0 },
      uAlertLevel: { value: 0 },
    };

    const globeGeo = new THREE.SphereGeometry(RADIUS, isMobile ? 48 : 72, isMobile ? 48 : 72);
    const globeMat = new THREE.ShaderMaterial({
      vertexShader: GLOBE_VERTEX_SHADER,
      fragmentShader: GLOBE_FRAGMENT_SHADER,
      uniforms: globeUniforms,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    globeGroup.add(globeMesh);

    // 2. Atmospheric Outer Halo Mesh
    const atmoUniforms = {
      uAlertLevel: { value: 0 },
    };
    const atmoGeo = new THREE.SphereGeometry(RADIUS * 1.13, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERTEX_SHADER,
      fragmentShader: ATMO_FRAGMENT_SHADER,
      uniforms: atmoUniforms,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // 3. Subtle Orbital Telemetry Rings
    const ringGeo = new THREE.RingGeometry(RADIUS * 1.24, RADIUS * 1.246, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf5f2eb,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
    });
    const orbitRing = new THREE.Mesh(ringGeo, ringMat);
    orbitRing.rotation.x = Math.PI * 0.42;
    orbitRing.rotation.y = -0.25;
    scene.add(orbitRing);

    // 4. Infrastructure Probe Nodes & Pulse Rings
    const nodeVectors = PROBE_NODES.map((n) => latLonToVector3(n.lat, n.lon, RADIUS + 0.02));

    const healthyColor = new THREE.Color('#22c55e');
    const outageColor = new THREE.Color('#ef4444');
    const warnColor = new THREE.Color('#f97316');

    const nodeMeshes: Array<{
      core: THREE.Mesh;
      ring: THREE.Mesh;
      ring2: THREE.Mesh;
      isTarget: boolean;
      offset: number;
    }> = [];

    const coreGeo = new THREE.SphereGeometry(0.036, 16, 16);
    const pulseRingGeo = new THREE.RingGeometry(0.045, 0.068, 32);

    PROBE_NODES.forEach((node, idx) => {
      const pos = nodeVectors[idx];
      const coreMat = new THREE.MeshBasicMaterial({
        color: healthyColor.clone(),
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.copy(pos);
      if (node.isTarget) {
        core.scale.setScalar(1.35);
      }
      globeGroup.add(core);

      const pMat1 = new THREE.MeshBasicMaterial({
        color: healthyColor.clone(),
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(pulseRingGeo, pMat1);
      ring.position.copy(pos.clone().multiplyScalar(1.003));
      ring.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(ring);

      const pMat2 = new THREE.MeshBasicMaterial({
        color: healthyColor.clone(),
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      });
      const ring2 = new THREE.Mesh(pulseRingGeo, pMat2);
      ring2.position.copy(pos.clone().multiplyScalar(1.004));
      ring2.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(ring2);

      nodeMeshes.push({
        core,
        ring,
        ring2,
        isTarget: Boolean(node.isTarget),
        offset: idx * 0.7,
      });
    });

    // 5. Curved 3D Network Arcs & Traveling Telemetry Packets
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

    const packetGeo = new THREE.SphereGeometry(0.022, 10, 10);

    ARC_PAIRS.forEach(([startIdx, endIdx, isTargetArc], idx) => {
      const start = nodeVectors[startIdx];
      const end = nodeVectors[endIdx];
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      mid.normalize().multiplyScalar(RADIUS + 0.22 + dist * 0.16);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(44);
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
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
        speed: 0.24 + (idx % 3) * 0.06,
        phaseOffset: idx * 0.23,
      });
    });

    // 6. Subtle Ambient Star/Dust Particles
    const starCount = isMobile ? 160 : 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 2.6 + Math.random() * 3.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xf5e8d8,
      size: 0.022,
      transparent: true,
      opacity: 0.45,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Interactive pointer parallax
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetMouseX = nx * 0.22;
      targetMouseY = ny * 0.14;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();
    let currentAlertLevel = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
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

      // Gentle orbital rotation & smooth pointer parallax
      currentMouseX += (targetMouseX - currentMouseX) * 0.04;
      currentMouseY += (targetMouseY - currentMouseY) * 0.04;

      const baseRotY = -2.55 + Math.sin(elapsed * 0.16) * 0.22;
      globeGroup.rotation.y = baseRotY + currentMouseX;
      globeGroup.rotation.x = 0.24 + currentMouseY * 0.7;

      stars.rotation.y = elapsed * 0.015;
      orbitRing.rotation.z = elapsed * 0.04;

      // Update nodes & radar pulse rings
      nodeMeshes.forEach((n) => {
        const coreMat = n.core.material as THREE.MeshBasicMaterial;
        const r1Mat = n.ring.material as THREE.MeshBasicMaterial;
        const r2Mat = n.ring2.material as THREE.MeshBasicMaterial;

        let nodeColor = healthyColor;
        let pulseSpeed = 0.65;
        let maxScale = 2.4;

        if (n.isTarget) {
          if (activePhase === 'outage') {
            nodeColor = outageColor;
            pulseSpeed = 1.65;
            maxScale = 4.4;
          } else if (activePhase === 'diagnosing' || activePhase === 'verifying') {
            nodeColor = warnColor;
            pulseSpeed = 1.2;
            maxScale = 3.5;
          } else if (activePhase === 'restored') {
            nodeColor = healthyColor;
            pulseSpeed = 1.1;
            maxScale = 3.4;
          }
        }

        coreMat.color.lerp(nodeColor, 0.1);
        r1Mat.color.lerp(nodeColor, 0.1);
        r2Mat.color.lerp(nodeColor, 0.1);

        const t1 = (elapsed * pulseSpeed + n.offset) % 1;
        const t2 = (elapsed * pulseSpeed + n.offset + 0.5) % 1;

        n.ring.scale.setScalar(1 + t1 * maxScale);
        r1Mat.opacity = (1 - t1) * (n.isTarget && activePhase === 'outage' ? 0.95 : 0.65);

        n.ring2.scale.setScalar(1 + t2 * maxScale);
        r2Mat.opacity = (1 - t2) * (n.isTarget && activePhase === 'outage' ? 0.85 : 0.45);
      });

      // Update network arcs & traveling packets
      arcEntries.forEach((arc) => {
        if (arc.isTargetArc && activePhase === 'outage') {
          arc.mat.color.lerp(outageColor, 0.1);
          arc.mat.opacity = 0.25 + 0.3 * Math.abs(Math.sin(elapsed * 5.0));
          arc.packetMat.color.lerp(outageColor, 0.15);
          // Connection broken: hide healthy packet halfway
          const brokenT = ((elapsed * 0.45 + arc.phaseOffset) % 0.52);
          arc.packet.position.copy(arc.curve.getPoint(brokenT));
          arc.packetMat.opacity = brokenT > 0.45 ? 0 : 0.9;
        } else if (arc.isTargetArc && (activePhase === 'diagnosing' || activePhase === 'verifying')) {
          arc.mat.color.lerp(warnColor, 0.1);
          arc.mat.opacity = 0.58;
          arc.packetMat.color.lerp(warnColor, 0.15);
          const t = (elapsed * arc.speed * 1.4 + arc.phaseOffset) % 1;
          arc.packet.position.copy(arc.curve.getPoint(t));
          arc.packetMat.opacity = 0.95;
        } else {
          arc.mat.color.lerp(healthyColor, 0.08);
          arc.mat.opacity = arc.isTargetArc && activePhase === 'restored' ? 0.72 : 0.42;
          arc.packetMat.color.lerp(new THREE.Color('#86efac'), 0.1);
          const t = (elapsed * arc.speed + arc.phaseOffset) % 1;
          arc.packet.position.copy(arc.curve.getPoint(t));
          arc.packetMat.opacity = 0.92;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();

      globeGeo.dispose();
      globeMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      coreGeo.dispose();
      pulseRingGeo.dispose();
      packetGeo.dispose();
      starGeo.dispose();
      starMat.dispose();

      nodeMeshes.forEach((n) => {
        (n.core.material as THREE.Material).dispose();
        (n.ring.material as THREE.Material).dispose();
        (n.ring2.material as THREE.Material).dispose();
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
      className={`cine-globe-canvas-wrap ${className}`}
      aria-label="Interactive 3D global infrastructure monitoring globe"
    />
  );
}

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildProceduralProductModel } from '../../three/proceduralModels';
import {
  addStudioThreePointLights,
  applyStudioEnvironment,
  createStudioRenderer,
  detectSoftwareGl,
  disposeSceneResources,
  prefersReducedMotion,
  scheduleSoftwareFrame,
} from '../../three/webglUtils';
import { Model3DType } from '../../types/store';

export type PageSceneVariant =
  | 'shop'
  | 'category'
  | 'cart'
  | 'checkout'
  | 'about'
  | 'contact'
  | 'track'
  | 'admin'
  | 'account';

interface PageAmbient3DProps {
  variant: PageSceneVariant;
  modelType?: Model3DType;
  accentHex?: string;
  className?: string;
}

export function PageAmbient3D({
  variant,
  modelType = 'headphones',
  accentHex = '#7C3AED',
  className = 'h-64 w-full',
}: PageAmbient3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const reduced = prefersReducedMotion();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(container, isSoftwareGl);
    } catch {
      return;
    }

    const canvas = renderer.domElement;
    const scene = new THREE.Scene();
    const envTex = applyStudioEnvironment(scene, renderer);
    addStudioThreePointLights(scene, isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 1) / (container.clientHeight || 1),
      0.1,
      60
    );
    camera.position.set(0, 0.4, 6.2);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const centerpiece = new THREE.Group();
    scene.add(centerpiece);

    const accentColor = new THREE.Color(accentHex);

    if (variant === 'category') {
      const { group } = buildProceduralProductModel(modelType, accentHex, maxAniso, isSoftwareGl);
      group.scale.setScalar(0.95);
      centerpiece.add(group);
    } else if (variant === 'shop') {
      // Twin precision wireframe & metallic polyhedra orbiting
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.15, 1),
        new THREE.MeshPhysicalMaterial({
          color: 0x1e2235,
          metalness: 0.9,
          roughness: 0.18,
          flatShading: true,
        })
      );
      const cage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.48, 1),
        new THREE.MeshBasicMaterial({ color: 0x00c8ff, wireframe: true, transparent: true, opacity: 0.45 })
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(2.05, 0.02, 12, 72),
        new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 1.1 })
      );
      halo.rotation.x = Math.PI / 2.6;
      centerpiece.add(core, cage, halo);
    } else if (variant === 'cart') {
      // Nested holographic logistics cube
      const outer = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 1.75, 1.75),
        new THREE.MeshBasicMaterial({ color: 0x00c8ff, wireframe: true, transparent: true, opacity: 0.55 })
      );
      const inner = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 1.05, 1.05),
        new THREE.MeshPhysicalMaterial({ color: accentColor, metalness: 0.85, roughness: 0.2, clearcoat: 1 })
      );
      centerpiece.add(outer, inner);
    } else if (variant === 'checkout') {
      // Concentric cryptographic security vault rings
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.95 + i * 0.45, 0.035, 16, 64),
          new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? 0x00c8ff : 0x7c3aed,
            emissive: i % 2 === 0 ? 0x00c8ff : 0x7c3aed,
            emissiveIntensity: 0.85,
            metalness: 0.85,
            roughness: 0.2,
          })
        );
        ring.rotation.set(i * 0.6, i * 0.4, 0);
        centerpiece.add(ring);
      }
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.58, 0),
        new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, metalness: 0.92, roughness: 0.14 })
      );
      centerpiece.add(core);
    } else if (variant === 'about') {
      // Orbital neural core + satellite nodes (InstancedMesh)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 32, 32),
        new THREE.MeshPhysicalMaterial({ color: 0x161b2e, metalness: 0.92, roughness: 0.16, clearcoat: 1 })
      );
      const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.025, 12, 72),
        new THREE.MeshStandardMaterial({ color: 0x00c8ff, emissive: 0x00c8ff, emissiveIntensity: 1 })
      );
      ringA.rotation.x = 1.1;
      const ringB = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.02, 12, 72),
        new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0x7c3aed, emissiveIntensity: 1 })
      );
      ringB.rotation.y = 1.1;
      centerpiece.add(nucleus, ringA, ringB);
    } else if (variant === 'contact') {
      // Signal topology wave mesh
      const geo = new THREE.PlaneGeometry(5.6, 3.2, 24, 14);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00c8ff,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -0.85;
      mesh.userData.isWave = true;
      centerpiece.add(mesh);
    } else if (variant === 'track') {
      // Global Logistics Transit Globe + Orbital Flight Arc
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, 28, 28),
        new THREE.MeshBasicMaterial({ color: 0x7c3aed, wireframe: true, transparent: true, opacity: 0.38 })
      );
      const innerGlobe = new THREE.Mesh(
        new THREE.SphereGeometry(1.36, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.35 })
      );
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(1.85, 0.025, 12, 64, Math.PI * 1.4),
        new THREE.MeshStandardMaterial({ color: 0x00c8ff, emissive: 0x00c8ff, emissiveIntensity: 1.2 })
      );
      arc.rotation.z = 0.4;
      centerpiece.add(innerGlobe, globe, arc);
    } else {
      // 'admin' or 'account': Telemetry bar prism cluster
      const barMat = new THREE.MeshPhysicalMaterial({
        color: accentColor,
        metalness: 0.85,
        roughness: 0.22,
        clearcoat: 0.8,
      });
      for (let i = -2; i <= 2; i++) {
        const h = 0.8 + ((i + 3) % 3) * 0.55;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, h, 0.38), barMat);
        bar.position.set(i * 0.62, 0, 0);
        bar.userData.phase = i * 0.8;
        centerpiece.add(bar);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!reduced) {
        if (variant === 'contact') {
          const waveMesh = centerpiece.children[0] as THREE.Mesh;
          if (waveMesh) {
            const pos = waveMesh.geometry.attributes.position as THREE.BufferAttribute;
            for (let i = 0; i < pos.count; i++) {
              const x = pos.getX(i);
              const y = pos.getY(i);
              pos.setZ(i, Math.sin(x * 1.2 + elapsed * 1.8) * 0.28 + Math.cos(y * 1.4 + elapsed * 1.3) * 0.2);
            }
            pos.needsUpdate = true;
          }
        } else if (variant === 'admin' || variant === 'account') {
          centerpiece.rotation.y += delta * 0.45;
          centerpiece.children.forEach((child) => {
            const phase = Number(child.userData.phase || 0);
            child.scale.y = 0.75 + Math.sin(elapsed * 2.2 + phase) * 0.35;
          });
        } else if (variant === 'checkout') {
          centerpiece.children.forEach((child, idx) => {
            child.rotation.x += delta * (0.35 + idx * 0.12);
            child.rotation.y += delta * (0.45 - idx * 0.1);
          });
        } else {
          centerpiece.rotation.y += delta * 0.42;
          centerpiece.position.y = Math.sin(elapsed * 1.1) * 0.1;
        }
      }

      renderer.render(scene, camera);
      if (reduced) return;
      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 300;
      const h = container.clientHeight || 200;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      disposeSceneResources(scene);
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [variant, modelType, accentHex]);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
}

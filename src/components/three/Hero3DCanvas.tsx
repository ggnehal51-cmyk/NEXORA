import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildProceduralProductModel } from '../../three/proceduralModels';
import {
  addStudioThreePointLights,
  applyStudioEnvironment,
  createContactShadowPlane,
  createStudioRenderer,
  detectSoftwareGl,
  disposeSceneResources,
  prefersReducedMotion,
  scheduleSoftwareFrame,
} from '../../three/webglUtils';

interface Hero3DCanvasProps {
  accentHex?: string;
}

export function Hero3DCanvas({ accentHex = '#7C3AED' }: Hero3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareGl();
    const reduced = prefersReducedMotion();

    try {
      renderer = createStudioRenderer(container, isSoftwareGl);
    } catch {
      setFallbackMode(true);
      return;
    }

    const canvas = renderer.domElement;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    const onContextRestored = () => setFallbackMode(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const envTex = applyStudioEnvironment(scene, renderer);
    addStudioThreePointLights(scene, isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(
      38,
      (container.clientWidth || 1) / (container.clientHeight || 1),
      0.1,
      50
    );
    camera.position.set(0.3, 0.3, 6.2);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { group: phoneGroup } = buildProceduralProductModel('smartphone', '#8E9299', maxAniso, isSoftwareGl);
    phoneGroup.rotation.set(-0.18, -0.38, 0.12);
    scene.add(phoneGroup);

    // Architectural orbital halo rings around hero hardware
    const ringGeo1 = new THREE.TorusGeometry(2.25, 0.012, 12, 96);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(Math.PI / 2.4, 0.3, 0);
    scene.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.7, 0.008, 12, 96);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0x00c8ff,
      emissive: 0x00c8ff,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-Math.PI / 3.1, -0.25, 0.2);
    scene.add(ring2);

    // Subtle floating particle constellation (GPU points)
    const particleCount = 120;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.6 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.75;
      positions[i * 3 + 2] = r * Math.cos(phi) - 0.5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x00c8ff,
      size: 0.045,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const shadowPlane = createContactShadowPlane(1.9);
    shadowPlane.position.y = -2.0;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let pointerX = 0;
    let pointerY = 0;
    let scrollFactor = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onScroll = () => {
      scrollFactor = Math.min(1, window.scrollY / 600);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 300;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!reduced) {
        const targetRotY = -0.35 + pointerX * 0.42 + Math.sin(elapsed * 0.55) * 0.14 + scrollFactor * 0.8;
        const targetRotX = -0.15 + pointerY * 0.22 + Math.cos(elapsed * 0.45) * 0.06;
        phoneGroup.rotation.y = THREE.MathUtils.damp(phoneGroup.rotation.y, targetRotY, 4.5, delta);
        phoneGroup.rotation.x = THREE.MathUtils.damp(phoneGroup.rotation.x, targetRotX, 4.5, delta);
        phoneGroup.position.y = Math.sin(elapsed * 1.15) * 0.14 - scrollFactor * 0.35;

        ring1.rotation.z += delta * 0.18;
        ring2.rotation.z -= delta * 0.14;
        particles.rotation.y += delta * 0.06;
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

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      disposeSceneResources(scene);
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [accentHex]);

  if (fallbackMode) {
    return (
      <div className="relative h-full w-full flex items-center justify-center overflow-hidden rounded-2xl bg-slate-900">
        <img
          src="/src/assets/images/hero_nexora_smartphone_1795876742335.jpg"
          alt="NEXORA X1 Titanium Flagship Smartphone"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full" aria-label="Interactive 3D NEXORA X1 Titanium Showcase" />;
}

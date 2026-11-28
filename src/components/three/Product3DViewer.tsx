import { ChevronDown, ChevronUp, Layers, RotateCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { applyExplodeAmount, buildProceduralProductModel } from '../../three/proceduralModels';
import {
  addStudioThreePointLights,
  applyStudioEnvironment,
  createContactShadowPlane,
  createStudioRenderer,
  detectSoftwareGl,
  disposeSceneResources,
  scheduleSoftwareFrame,
} from '../../three/webglUtils';
import { Model3DType } from '../../types/store';

interface Product3DViewerProps {
  modelType: Model3DType;
  colorHex: string;
  productName: string;
  fallbackImage?: string;
  compact?: boolean;
}

type CameraPreset = 'front' | 'quarter' | 'side' | 'top';

const PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 0.25, 5.4],
  quarter: [3.2, 1.8, 4.4],
  side: [5.3, 0.4, 0.4],
  top: [0.2, 5.2, 1.4],
};

export function Product3DViewer({
  modelType,
  colorHex,
  productName,
  fallbackImage,
  compact = false,
}: Product3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explode, setExplode] = useState(0);
  const [preset, setPreset] = useState<CameraPreset>('quarter');
  const [autoSpin, setAutoSpin] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  const explodeTargetRef = useRef(0);
  const autoSpinRef = useRef(true);
  const cameraGoalRef = useRef<THREE.Vector3 | null>(null);
  const primaryMaterialsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);
  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    explodeTargetRef.current = explode;
    requestRenderRef.current();
  }, [explode]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    requestRenderRef.current();
  }, [autoSpin]);

  useEffect(() => {
    const pos = PRESET_POSITIONS[preset];
    cameraGoalRef.current = new THREE.Vector3(pos[0], pos[1], pos[2]);
    requestRenderRef.current();
  }, [preset]);

  useEffect(() => {
    for (const mat of primaryMaterialsRef.current) {
      mat.color.set(colorHex || '#8E9299');
    }
    requestRenderRef.current();
  }, [colorHex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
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
    canvas.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const envTex = applyStudioEnvironment(scene, renderer);
    addStudioThreePointLights(scene, isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(
      38,
      (container.clientWidth || 1) / (container.clientHeight || 1),
      0.1,
      50
    );
    camera.position.set(3.2, 1.8, 4.4);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 9.0;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { group: modelGroup, primaryMaterials } = buildProceduralProductModel(
      modelType,
      colorHex,
      maxAniso,
      isSoftwareGl
    );
    primaryMaterialsRef.current = primaryMaterials;
    scene.add(modelGroup);

    const shadowPlane = createContactShadowPlane(2.1);
    shadowPlane.position.y = -2.0;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let currentExplode = 0;
    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    const clock = new THREE.Clock();

    const onControlStart = () => {
      cameraGoalRef.current = null;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min(clock.getDelta(), 0.05);

        let needsMore = false;
        if (Math.abs(currentExplode - explodeTargetRef.current) > 0.002) {
          currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 7.5, delta);
          applyExplodeAmount(modelGroup, currentExplode);
          needsMore = true;
        }

        if (cameraGoalRef.current) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoalRef.current.x, 6.0, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoalRef.current.y, 6.0, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoalRef.current.z, 6.0, delta);
          if (camera.position.distanceTo(cameraGoalRef.current) < 0.03) {
            camera.position.copy(cameraGoalRef.current);
            cameraGoalRef.current = null;
          } else {
            needsMore = true;
          }
        }

        if (autoSpinRef.current && !isSoftwareGl) {
          modelGroup.rotation.y += delta * 0.35;
          needsMore = true;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          scheduleSoftwareFrame(renderer, done, (id) => {
            timerId = id;
          });
        } else {
          done();
        }
      });
    };

    requestRenderRef.current = requestRender;
    requestRender();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 300;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      disposeSceneResources(scene);
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [modelType]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0B0E18] ${
        compact ? 'h-[360px]' : 'h-[480px] lg:h-[580px]'
      }`}
    >
      {/* Top-Left Minimal Spec Header */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="font-medium text-slate-900 dark:text-white">{productName}</span>
        <span aria-hidden="true">·</span>
        <span>360° Interactive Showroom</span>
      </div>

      {/* Isolated WebGL Mount */}
      {fallbackMode && fallbackImage ? (
        <img
          src={fallbackImage}
          alt={productName}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      )}

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion, solid rgba surface without backdrop-blur) */}
      {!compact && (
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center max-w-[94%]">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-300/80 dark:border-white/15 bg-white/95 dark:bg-[#101423]/95 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:text-[#7C3AED] dark:hover:text-[#00C8FF] transition-colors whitespace-nowrap"
          >
            {dockCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{dockCollapsed ? 'Show 3D Controls' : 'Hide Controls'}</span>
          </button>

          {!dockCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#101423]/95 px-4 py-2.5 shadow-lg">
              {/* Camera Angle Presets */}
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-white/5 p-1">
                {(['quarter', 'front', 'side', 'top'] as CameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      preset === p
                        ? 'bg-[#7C3AED] text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Exploded View Slider */}
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                <Layers className="h-3.5 w-3.5 text-[#00C8FF]" />
                <span>Explode</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explode}
                  onChange={(e) => setExplode(Number(e.target.value))}
                  aria-label="Exploded architecture view"
                  className="w-24 accent-[#7C3AED]"
                />
              </label>

              {/* Auto-Rotate Toggle */}
              <button
                type="button"
                onClick={() => setAutoSpin((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  autoSpin
                    ? 'border-[#00C8FF]/50 bg-[#00C8FF]/10 text-[#0284C7] dark:text-[#00C8FF]'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Spin</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

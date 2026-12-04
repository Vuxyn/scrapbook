import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { lerp, smoothstep, clamp, pageProfile } from './curl';
import { COLS, applyProfile, makeLeafGeometry } from './leafGeometry';
import { usePageTexture } from './usePageTexture';
import { noiseCanvas } from './pageArt';

// One shared bump map gives every sheet the same subtle paper tooth.
let bump;
function getBump() {
  if (!bump) {
    bump = new THREE.CanvasTexture(noiseCanvas(128, 90));
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(3, 4);
  }
  return bump;
}

/**
 * progress: a Framer Motion MotionValue, 0 (right) → 1 (left).
 * index / count place the leaf in the pile so sheets never z-fight.
 * back = null for the static back board.
 */
export default function Leaf({
  index,
  count,
  progress,
  front,
  back,
  W,
  H,
  texH,
  aniso,
  cover = false,
  gap = 0.02,
}) {
  const lw = cover ? W * 1.04 : W;
  const lh = cover ? H * 1.03 : H;
  const texW = Math.round((texH * W) / H);

  const geo = useMemo(() => makeLeafGeometry(lw, lh), [lw, lh]);
  const prof = useMemo(() => new Float32Array((COLS + 1) * 2), []);
  const last = useRef({ t: -1, v: 0 });
  const group = useRef();
  useEffect(() => {
    last.current.t = -1; // force a rebuild for the new geometry
    return () => geo.dispose();
  }, [geo]);

  const tf = usePageTexture(front, 'front', { w: texW, h: texH, aniso });
  const tb = usePageTexture(back, 'back', { w: texW, h: texH, aniso, mirror: true });
  const bumpMap = getBump();

  useFrame(() => {
    const t = clamp(progress.get(), 0, 1);
    const v = progress.getVelocity();
    const L = last.current;
    if (L.t !== -1 && Math.abs(t - L.t) < 1e-5 && Math.abs(v - L.v) < 1e-3) return;
    L.t = t;
    L.v = v;

    pageProfile(prof, { segments: COLS, width: lw, t, velocity: v, stiffness: cover ? 2.4 : 1 });
    applyProfile(geo, prof);

    // Height in the pile: right pile has the cover on top, left pile grows upward.
    group.current.position.y = lerp((count - index + 1) * gap, (index + 1) * gap, smoothstep(0.3, 0.7, t));
  });

  return (
    <group ref={group}>
      <mesh geometry={geo} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial map={tf} bumpMap={bumpMap} bumpScale={0.8} roughness={0.95} metalness={0} side={THREE.FrontSide} />
      </mesh>
      {tb && (
        // only the front mesh casts shadows, otherwise the two faces shadow each other
        <mesh geometry={geo} receiveShadow frustumCulled={false}>
          <meshStandardMaterial map={tb} bumpMap={bumpMap} bumpScale={0.8} roughness={0.95} metalness={0} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
}

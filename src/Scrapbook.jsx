import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AnimatePresence, MotionConfig, animate, motion, motionValue } from 'framer-motion';
import Leaf from './Leaf';
import { useBook } from './useBook';

const W = 3; // page width in world units; everything else derives from it
const ZERO = motionValue(0); // the static back board never moves

// crumpled-paper desk, drawn by the browser (SVG lighting filter), no image asset
const DESK = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='700' height='700'><filter id='p'><feTurbulence type='fractalNoise' baseFrequency='.011 .014' numOctaves='4' seed='7'/><feDiffuseLighting lighting-color='#f3ead6' surfaceScale='2.4'><feDistantLight azimuth='235' elevation='64'/></feDiffuseLighting></filter><rect width='100%' height='100%' filter='url(#p)'/></svg>"
)}")`;

/* ───────────────────────── 3D scene ───────────────────────── */

function Scene({ sides, leaves, book, tilt, single, H, texH }) {
  const { camera, size, gl, invalidate } = useThree();
  const group = useRef();
  const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const mapSize = texH < 1000 ? 1024 : 2048;

  // The canvas renders on demand: only when a motion value actually moves.
  useEffect(() => {
    const off = [...book.mvs, book.pan, tilt].map((mv) => mv.on('change', invalidate));
    return () => off.forEach((fn) => fn());
  }, [book.mvs, book.pan, tilt, invalidate]);

  useFrame(() => {
    group.current.position.x = book.pan.get() * W;

    // Fit the book to the viewport (mobile first: width is the constraint on phones).
    const tl = tilt.get();
    const fov = (camera.fov * Math.PI) / 180;
    const aspect = size.width / size.height;
    const needW = single ? W * 1.12 : W * 2.2;
    const needH = H * 1.12 * Math.cos(tl) + 0.6;
    const d = Math.max(needW / 2 / (Math.tan(fov / 2) * aspect), needH / 2 / Math.tan(fov / 2));
    camera.up.set(0, 0, -1);
    camera.position.set(0, d * Math.cos(tl), d * Math.sin(tl));
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[-4, 10, 6]} intensity={2} castShadow shadow-mapSize={[mapSize, mapSize]} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-9, 9, 9, -9, 1, 30]} />
      </directionalLight>

      <group ref={group}>
        {Array.from({ length: leaves }, (_, i) => (
          <Leaf key={i} index={i} count={leaves} progress={book.mvs[i]} front={sides[2 * i]} back={sides[2 * i + 1]} W={W} H={H} texH={texH} aniso={aniso} cover={i === 0} />
        ))}
        {/* back board: inside of the back cover, never turns */}
        <Leaf index={leaves} count={leaves} progress={ZERO} front={sides[2 * leaves]} back={null} W={W} H={H} texH={texH} aniso={aniso} cover />
      </group>

      <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial opacity={0.3} />
      </mesh>
    </>
  );
}

/* ───────────────────────── DOM controls ───────────────────────── */

const pill = {
  background: 'rgba(255,252,245,.88)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  borderRadius: 999,
  boxShadow: '0 6px 22px rgba(80,55,30,.18)',
  color: '#3a2c20',
  fontFamily: "ui-rounded, 'SF Pro Rounded', system-ui, sans-serif",
};
const arrow = (dir) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={dir > 0 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} />
  </svg>
);

function Controls({ book, flat, setFlat }) {
  const stop = (e) => e.stopPropagation(); // don't start a page drag from the UI
  const btn = (dir, enabled) => (
    <motion.button
      className="sb-btn"
      aria-label={dir > 0 ? 'Next page' : 'Previous page'}
      disabled={!enabled}
      onClick={() => book.go(dir)}
      whileTap={{ scale: 0.88 }}
      style={{ width: 44, height: 44, border: 0, background: 'none', color: 'inherit', borderRadius: 999, display: 'grid', placeItems: 'center', opacity: enabled ? 1 : 0.3, cursor: enabled ? 'pointer' : 'default' }}
    >
      {arrow(dir)}
    </motion.button>
  );

  return (
    <>
      <style>{`.sb-btn:focus-visible{outline:2px solid #5f8a55;outline-offset:2px}`}</style>

      <motion.div
        onPointerDown={stop}
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 140, damping: 20, delay: 0.15 }}
        style={{ ...pill, position: 'absolute', top: 'max(12px, env(safe-area-inset-top))', right: 12, display: 'flex', padding: 4 }}
        role="group"
        aria-label="View"
      >
        {['Flat', '3D'].map((m) => {
          const on = (m === 'Flat') === flat;
          return (
            <button key={m} className="sb-btn" aria-pressed={on} onClick={() => setFlat(m === 'Flat')} style={{ position: 'relative', border: 0, background: 'none', padding: '8px 14px', minHeight: 36, borderRadius: 999, font: 'inherit', fontSize: 14, color: on ? '#fff8ea' : 'inherit', cursor: 'pointer' }}>
              {on && <motion.span layoutId="sb-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: '#2b2118' }} />}
              <span style={{ position: 'relative' }}>{m}</span>
            </button>
          );
        })}
      </motion.div>

      <motion.div
        onPointerDown={stop}
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 140, damping: 20, delay: 0.25 }}
        style={{ ...pill, position: 'absolute', bottom: 'max(14px, env(safe-area-inset-bottom))', left: '50%', x: '-50%', display: 'flex', alignItems: 'center', padding: 4 }}
      >
        {btn(-1, book.canPrev)}
        <div aria-live="polite" style={{ minWidth: 64, textAlign: 'center', fontSize: 15, fontVariantNumeric: 'tabular-nums', position: 'relative', height: 22, overflow: 'hidden' }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={book.label} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.18 }} style={{ position: 'absolute', inset: 0, lineHeight: '22px' }}>
              {book.label}
            </motion.span>
          </AnimatePresence>
        </div>
        {btn(1, book.canNext)}
      </motion.div>
    </>
  );
}

/* ───────────────────────── component ───────────────────────── */

/**
 * <Scrapbook pages={pages} />   — fill a sized parent (height: 100dvh works well).
 *
 * pages           array of page definitions (see sampleData.js). Index 0 is the front
 *                 cover, 1 the inside of the cover, … the last one is the inside of the
 *                 back cover. An even count is padded with one blank page.
 * mode            'auto' (one page on phones, spread elsewhere) | 'single' | 'spread'
 * singleBreakpoint  container width (px) under which 'auto' picks single-page
 * pageRatio       page width / height
 * ui              show the built-in controls
 * onPageChange    ({ s, side }) => void
 */
export default function Scrapbook({
  pages,
  pageRatio = 3 / 4,
  mode = 'auto',
  singleBreakpoint = 560,
  ui = true,
  background,
  onPageChange,
  className,
  style,
}) {
  const rootRef = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = rootRef.current;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const single = mode === 'single' || (mode === 'auto' && width > 0 && width < singleBreakpoint);
  const sides = useMemo(() => {
    const p = pages.length >= 3 ? pages : [...pages, ...Array(3 - pages.length).fill({})];
    return p.length % 2 ? p : [...p, {}];
  }, [pages]);
  const leaves = (sides.length - 1) / 2;
  const H = W / pageRatio;
  const [texH] = useState(() => (typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600 ? 768 : 1024));

  const book = useBook({ leaves, single });
  useEffect(() => onPageChange?.(book.view), [book.view]); // eslint-disable-line react-hooks/exhaustive-deps

  // Flat = straight top-down, 3D = tilted. Framer Motion springs the camera angle.
  const [flat, setFlat] = useState(false);
  const tilt = useMemo(() => motionValue(0.8), []);
  useEffect(() => {
    animate(tilt, flat ? 0 : single ? 0.5 : 0.8, { type: 'spring', stiffness: 70, damping: 16 });
  }, [flat, single, tilt]);

  /* gestures: drag a page with your finger, flick to commit, tap an edge to flip */
  const gesture = useRef(null);
  const travel = () => (rootRef.current?.clientWidth ?? 360) * (single ? 0.8 : 0.55);

  const onPointerDown = (e) => {
    if (e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { x0: e.clientX, dir: 0, action: null };
  };
  const onPointerMove = (e) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x0;
    if (!g.dir) {
      if (Math.abs(dx) < 8) return;
      g.dir = dx < 0 ? 1 : -1;
      g.action = book.begin(g.dir);
    }
    if (g.action?.kind === 'turn') book.dragTo((g.dir < 0 ? 1 : 0) - dx / travel());
  };
  const onPointerUp = (e) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (!g.dir) {
      const r = rootRef.current.getBoundingClientRect();
      book.go((e.clientX - r.left) / r.width > (single ? 0.4 : 0.5) ? 1 : -1);
      return;
    }
    book.end(Math.abs(e.clientX - g.x0) > 40);
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') book.go(1);
    if (e.key === 'ArrowLeft') book.go(-1);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        className={className}
        tabIndex={0}
        role="group"
        aria-label="Interactive scrapbook. Use the arrow keys or drag a page to turn it."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => book.end()}
        onKeyDown={onKeyDown}
        style={{ position: 'relative', width: '100%', height: '100%', minHeight: 320, overflow: 'hidden', touchAction: 'none', userSelect: 'none', outline: 'none', background: background ?? `${DESK}, #e8dcc3`, ...style }}
      >
        <Canvas
          shadows
          flat
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ fov: 32, near: 0.1, far: 80, position: [0, 12, 0] }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          style={{ position: 'absolute', inset: 0 }}
        >
          <Scene sides={sides} leaves={leaves} book={book} tilt={tilt} single={single} H={H} texH={texH} />
        </Canvas>
        {ui && <Controls book={book} flat={flat} setFlat={setFlat} />}
      </div>
    </MotionConfig>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { animate, motionValue, useReducedMotion } from 'framer-motion';
import { clamp } from './curl';

/**
 * Book state machine.
 *
 *  s     number of leaves already turned to the left (0 … leaves)
 *  side  only used in single-page (phone) mode: which page of the spread is on screen
 *
 * Spread mode:  next/prev always turn a leaf.
 * Single mode:  next/prev alternate between turning a leaf and panning
 *               from the left page to the right page of the same spread.
 */
export function planMove({ s, side }, { single, leaves }, dir) {
  const turn = (leaf, next) => ({
    kind: 'turn',
    leaf,
    from: dir > 0 ? 0 : 1,
    to: dir > 0 ? 1 : 0,
    next,
  });

  if (!single) {
    if (dir > 0) return s < leaves ? turn(s, { s: s + 1, side: 'right' }) : null;
    return s > 0 ? turn(s - 1, { s: s - 1, side: 'right' }) : null;
  }
  if (dir > 0) {
    if (side === 'left') return { kind: 'pan', next: { s, side: 'right' } };
    return s < leaves ? turn(s, { s: s + 1, side: 'left' }) : null;
  }
  if (side === 'right') return s > 0 ? { kind: 'pan', next: { s, side: 'left' } } : null;
  return turn(s - 1, { s: s - 1, side: 'right' });
}

/** Where the camera looks, in page widths relative to the spine. */
const focusOf = (v, single) => (single ? (v.side === 'right' ? -0.5 : 0.5) : v.s === 0 ? -0.5 : 0);

export function useBook({ leaves, single = false }) {
  const reduce = useReducedMotion();
  const mvs = useMemo(() => Array.from({ length: leaves }, () => motionValue(0)), [leaves]);
  const pan = useMemo(() => motionValue(-0.5), []);
  const [view, setView] = useState({ s: 0, side: 'right' });

  const viewRef = useRef(view);
  const dragRef = useRef(null);
  const cfg = useRef({});
  cfg.current = { single, leaves, reduce };

  const api = useMemo(() => {
    const leafSpring = (velocity = 0) =>
      cfg.current.reduce
        ? { type: 'tween', duration: 0.2 }
        : {
            type: 'spring',
            stiffness: 110,
            damping: 17,
            velocity: clamp(velocity, -3, 3), // a hard flick must not make it bounce away
            restDelta: 0.0005,
            restSpeed: 0.01,
          };
    const panSpring = () =>
      cfg.current.reduce ? { type: 'tween', duration: 0.2 } : { type: 'spring', stiffness: 90, damping: 18 };

    const commit = (v) => {
      viewRef.current = v;
      setView(v);
      animate(pan, focusOf(v, cfg.current.single), panSpring());
    };
    const apply = (a, velocity = 0) => {
      commit(a.next);
      if (a.kind === 'turn') animate(mvs[a.leaf], a.to, leafSpring(velocity));
    };
    const plan = (dir) => planMove(viewRef.current, cfg.current, dir);

    return {
      commit,

      /** Programmatic / tap navigation. dir: +1 next, -1 previous */
      go(dir) {
        const a = plan(dir);
        if (a) apply(a);
      },

      /** Finger down + moved: pick what this drag will do. Returns the action or null. */
      begin(dir) {
        const a = plan(dir);
        if (!a) return null;
        if (a.kind === 'turn') mvs[a.leaf].stop();
        dragRef.current = a;
        return a;
      },

      /** Finger follows the page: p = 0..1 progress of the leaf being dragged. */
      dragTo(p) {
        const a = dragRef.current;
        if (a?.kind === 'turn') mvs[a.leaf].set(clamp(p, 0, 1));
      },

      /** Finger up. Decides commit vs. snap-back from position AND flick velocity. */
      end(panCommit = false) {
        const a = dragRef.current;
        dragRef.current = null;
        if (!a) return;
        if (a.kind === 'pan') {
          if (panCommit) commit(a.next);
          return;
        }
        const mv = mvs[a.leaf];
        const sign = a.to - a.from; // +1 or -1
        const v = mv.getVelocity();
        const toward = (mv.get() - a.from) * sign; // 0..1 progress toward the target
        const speed = v * sign;
        if (speed > 1.2 || (toward > 0.5 && speed > -1.2)) apply(a, v);
        else animate(mv, a.from, leafSpring(v));
      },
    };
  }, [mvs, pan]);

  // Phone ⇄ tablet switch (or rotation): keep the same leaf, re-centre the view.
  useEffect(() => {
    const v = viewRef.current;
    api.commit({ s: v.s, side: single && v.s > 0 ? v.side : 'right' });
  }, [single, api]);

  const total = leaves * 2 + 1;
  const label = single
    ? String(view.side === 'right' ? view.s * 2 + 1 : view.s * 2)
    : view.s === 0
      ? '1'
      : `${view.s * 2}–${Math.min(view.s * 2 + 1, total)}`;

  return {
    view,
    mvs,
    pan,
    label,
    total,
    canNext: !!planMove(view, { single, leaves }, 1),
    canPrev: !!planMove(view, { single, leaves }, -1),
    ...api,
  };
}

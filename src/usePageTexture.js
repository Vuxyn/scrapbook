import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { drawPage, preparePage } from './pageArt';

/**
 * Paints `page` immediately (placeholders), then repaints once photos and the
 * handwriting font have loaded. `mirror` is for the back face of a leaf:
 * the back is seen from the other side, so its u axis is flipped.
 */
export function usePageTexture(page, side, { w, h, aniso = 4, mirror = false }) {
  const invalidate = useThree((s) => s.invalidate);

  const texture = useMemo(() => {
    if (!page) return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    if (mirror) {
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = -1;
      t.offset.x = 1;
    }
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!page, w, h, aniso, mirror]);

  useEffect(() => {
    if (!texture) return;
    let alive = true;
    const ctx = texture.image.getContext('2d');
    const paint = (imgs) => {
      drawPage(ctx, w, h, page, side, imgs);
      texture.needsUpdate = true;
      invalidate();
    };
    paint({});
    preparePage(page).then((imgs) => alive && paint(imgs));
    return () => {
      alive = false;
    };
  }, [texture, page, side, w, h, invalidate]);

  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

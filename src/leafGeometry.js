import * as THREE from 'three';

export const COLS = 28; // columns along the page width (more = smoother curl)
export const ROWS = 2;

/**
 * Flat leaf lying on the XZ plane, spine at x = 0, page extends to +x.
 * Top of the page is at -z (the camera's "up"), normal faces +y.
 * uv.u = 0 at the spine, uv.v = 1 at the top edge.
 */
export function makeLeafGeometry(w, h) {
  const nx = COLS + 1;
  const nz = ROWS + 1;
  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const idx = [];

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      pos[k * 3] = (i / COLS) * w;
      pos[k * 3 + 2] = (j / ROWS - 0.5) * h;
      uv[k * 2] = i / COLS;
      uv[k * 2 + 1] = 1 - j / ROWS;
    }
  }
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      idx.push(a, c, b, b, c, d); // counter-clockwise seen from +y
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** profile = Float32Array of (x, y) per column from pageProfile() */
export function applyProfile(geometry, profile) {
  const attr = geometry.attributes.position;
  const a = attr.array;
  const nx = COLS + 1;
  for (let j = 0; j <= ROWS; j++) {
    for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 3;
      a[k] = profile[i * 2];
      a[k + 1] = profile[i * 2 + 1];
    }
  }
  attr.needsUpdate = true;
  geometry.computeVertexNormals();
}

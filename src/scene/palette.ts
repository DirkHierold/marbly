import * as THREE from 'three';

export type SceneTheme = 'light' | 'dark';

/** Monochrome scene colours; `background` matches the UI's --background so the header blends in. */
export type ScenePalette = {
  background: number;
  platformTop: number;
  platformSide: number;
  wallTop: number;
  wallSide: number;
  marble: number;
  hemisphere: number;
  sun: number;
};

export const PALETTES: Record<SceneTheme, ScenePalette> = {
  light: {
    background: 0xffffff,
    platformTop: 0xf0f0f0,
    platformSide: 0xcfcfcf,
    wallTop: 0xe2e2e2,
    wallSide: 0xb5b5b5,
    marble: 0x111111,
    hemisphere: 0.9,
    sun: 0.7,
  },
  dark: {
    background: 0x0a0a0a,
    platformTop: 0x3c3c3c,
    platformSide: 0x262626,
    wallTop: 0x4c4c4c,
    wallSide: 0x2e2e2e,
    marble: 0xf2f2f2,
    hemisphere: 0.8,
    sun: 0.9,
  },
};

/** Size of one checker square in world units. */
const CHECKER_CELL = 1;

/**
 * A 2×2 checker texture: white and light grey, so the material colour tints it per theme.
 * `contrast` 1 gives a black/white pattern (goal), lower values a subtle floor pattern.
 */
export function createCheckerTexture(width: number, depth: number, contrast = 0.12): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 2;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas context unavailable');
  const shade = Math.round(255 * (1 - contrast));
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 2, 2);
  context.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
  context.fillRect(0, 0, 1, 1);
  context.fillRect(1, 1, 1, 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Crisp squares up close; mipmaps blend distant squares into flat grey instead of flickering moiré.
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(width / (2 * CHECKER_CELL), depth / (2 * CHECKER_CELL));
  return texture;
}

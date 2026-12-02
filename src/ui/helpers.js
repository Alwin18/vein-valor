import { isSfxEnabled } from '../state/gameState.js';

function getCgGame() {
  return globalThis.CrazyGames?.SDK?.game;
}

export function cgLoadingStart() {
  try { getCgGame()?.sdkGameLoadingStart?.(); } catch {}
}

export function cgLoadingStop() {
  try { getCgGame()?.sdkGameLoadingStop?.(); } catch {}
}

export function cgGameplayStart() {
  try { getCgGame()?.gameplayStart?.(); } catch {}
}

export function cgGameplayStop() {
  try { getCgGame()?.gameplayStop?.(); } catch {}
}

/** Play a sound effect if SFX is enabled in cached settings. */
export function playSfx(scene, key, volume = 0.45) {
  if (!isSfxEnabled() || !scene.sound) return;
  if (scene.cache.audio.exists(key)) {
    scene.sound.play(key, { volume });
  }
}

/** Create a crisp pixel-styled interactive button. */
export function createButton(scene, x, y, width, height, label, onClick, opts = {}) {
  const bgColor = opts.bgColor ?? 0x2b1620;
  const hoverColor = opts.hoverColor ?? 0x452030;
  const borderColor = opts.borderColor ?? 0x9e2a3b;
  const textColor = opts.textColor ?? '#f5e6e8';
  const fontSize = opts.fontSize ?? '11px';

  const container = scene.add.container(x, y);
  const bg = scene.add
    .rectangle(0, 0, width, height, bgColor)
    .setStrokeStyle(2, borderColor)
    .setInteractive({ useHandCursor: true });

  const txt = scene.add
    .text(0, 0, label, {
      fontFamily: 'monospace',
      fontSize,
      color: textColor,
      align: 'center',
    })
    .setOrigin(0.5);

  container.add([bg, txt]);

  let enabled = opts.enabled !== false;

  const setEnabled = (val) => {
    enabled = val;
    bg.setAlpha(val ? 1 : 0.45);
    txt.setAlpha(val ? 1 : 0.45);
    if (val) bg.setInteractive({ useHandCursor: true });
    else bg.disableInteractive();
  };

  setEnabled(enabled);

  bg.on('pointerover', () => {
    if (enabled) bg.setFillStyle(hoverColor);
  });
  bg.on('pointerout', () => {
    bg.setFillStyle(bgColor);
  });
  bg.on('pointerdown', () => {
    if (!enabled) return;
    playSfx(scene, opts.sfx ?? 'sfx_click', 0.35);
    onClick();
  });

  return { container, bg, txt, setEnabled };
}

/** Tile the dungeon floor across the 640x360 canvas. */
export function drawDungeonBackdrop(scene) {
  for (let x = 0; x < 640; x += 32) {
    for (let y = 0; y < 360; y += 32) {
      scene.add
        .image(x + 16, y + 16, 'floor_1')
        .setDisplaySize(32, 32)
        .setAlpha(0.32);
    }
  }
  // Top dark header strip
  scene.add.rectangle(320, 24, 640, 48, 0x0e080c, 0.92).setStrokeStyle(1, 0x3b1c26);
  // Bottom control strip
  scene.add.rectangle(320, 330, 640, 60, 0x0e080c, 0.92).setStrokeStyle(1, 0x3b1c26);
}

/** Create a shared < page/total > pager bar. */
export function createPager(scene, centerX, y, onChange) {
  const prevBtn = createButton(scene, centerX - 54, y, 44, 26, '<', () => onChange(-1), {
    fontSize: '11px',
  });
  const pageText = scene.add
    .text(centerX, y, '', { fontFamily: 'monospace', fontSize: '10px', color: '#f5e6e8' })
    .setOrigin(0.5);
  const nextBtn = createButton(scene, centerX + 54, y, 44, 26, '>', () => onChange(1), {
    fontSize: '11px',
  });

  return {
    update(page, totalPages) {
      pageText.setText(`${page + 1}/${totalPages}`);
      prevBtn.setEnabled(page > 0);
      nextBtn.setEnabled(page < totalPages - 1);
    },
  };
}

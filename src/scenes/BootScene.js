import * as Phaser from 'phaser';
import { cgLoadingStart, cgLoadingStop } from '../ui/helpers.js';

const SPRITE_FRAMES = {
  knight: 'knight_m_idle_anim_f',
  muddy: 'muddy_anim_f',
  skelet: 'skelet_idle_anim_f',
  imp: 'imp_idle_anim_f',
  orc: 'orc_warrior_idle_anim_f',
  boss: 'big_demon_idle_anim_f',
  morana: 'wizzard_f_idle_anim_f',
  vael: 'necromancer_anim_f',
  // Fase 2 sprites
  chort: 'chort_idle_anim_f',
  angel: 'angel_idle_anim_f',
  golem: 'big_zombie_idle_anim_f',
  gambler: 'doc_idle_anim_f',
  ice_zombie: 'ice_zombie_anim_f',
  masked_orc: 'masked_orc_idle_anim_f',
  pumpkin: 'pumpkin_dude_idle_anim_f',
  ogre: 'ogre_idle_anim_f',
};

const SFX_KEYS = [
  'sfx_hit',
  'sfx_surge',
  'sfx_shield',
  'sfx_essence',
  'sfx_level_up',
  'sfx_pact_buy',
  'sfx_click',
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    cgLoadingStart();
    const base = 'assets/sprites/dungeon/frames';

    for (const [key, prefix] of Object.entries(SPRITE_FRAMES)) {
      for (let i = 0; i < 4; i++) {
        this.load.image(`${key}_${i}`, `${base}/${prefix}${i}.png`);
      }
    }

    this.load.image('floor_1', `${base}/floor_1.png`);
    this.load.image('heart_full', `${base}/ui_heart_full.png`);
    this.load.image('essence_icon', `${base}/coin_anim_f0.png`);
    this.load.image('sword_normal', `${base}/weapon_knight_sword.png`);
    this.load.image('sword_surge', `${base}/weapon_red_gem_sword.png`);
    this.load.image('skull', `${base}/skull.png`);

    for (const sfx of SFX_KEYS) {
      this.load.audio(sfx, `assets/sfx/${sfx}.wav`);
    }
  }

  create() {
    for (const key of Object.keys(SPRITE_FRAMES)) {
      this.anims.create({
        key: `${key}_idle`,
        frames: [0, 1, 2, 3].map((i) => ({ key: `${key}_${i}` })),
        frameRate: 6,
        repeat: -1,
      });
    }

    cgLoadingStop();
    this.scene.start('TitleScene');
  }
}

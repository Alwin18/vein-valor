import { HELPER_NPCS, RARE_RELICS } from '../data/helpersNpc.js';
import { BLOOD_PACTS, drawRandomPacts, getPactCost } from '../data/pacts.js';
import { createButton, playSfx } from './helpers.js';

const EFFECT_BY_NAME = Object.fromEntries(
  [...BLOOD_PACTS, ...HELPER_NPCS, ...RARE_RELICS].map((item) => [item.name, item.effectText])
);

function createModalFrame(scene, width, height, borderColor, depth) {
  const container = scene.add.container(0, 0).setDepth(depth);
  const backdrop = scene.add.rectangle(320, 180, 640, 360, 0x090407, 0.86).setInteractive();
  const panel = scene.add.rectangle(320, 180, width, height, 0x1a0d13).setStrokeStyle(2, borderColor);
  container.add([backdrop, panel]);
  return container;
}

/** Build the Blood Pact modal offered between waves (includes Helpers & Consumables). */
export function createBloodPactModal(
  scene,
  { wave, hero, hiredHelperIds, onSpendHp, onAcceptCard, onClose }
) {
  const modal = createModalFrame(scene, 560, 270, 0x9e2a3b, 50);

  const vael = scene.add.sprite(84, 86, 'vael_0').setScale(2.2).play('vael_idle');
  const title = scene.add.text(118, 70, `WAVE ${wave} CLEARED — VAEL, THE BLOOD BROKER`, {
    fontFamily: 'monospace',
    fontSize: '12px',
    fontStyle: 'bold',
    color: '#e63946',
  });
  const quote = scene.add.text(118, 88, '"Choose a Blood Pact, Item, or Helper... if your veins can afford it."', {
    fontFamily: 'monospace',
    fontSize: '9px',
    color: '#c9a9b0',
  });

  const cardContainer = scene.add.container(0, 0);
  modal.add([vael, title, quote, cardContainer]);

  const renderCards = () => {
    cardContainer.removeAll(true);
    const choices = drawRandomPacts(3, hiredHelperIds);

    choices.forEach((card, i) => {
      const cx = 148 + i * 172;
      const cy = 182;
      const costInfo = getPactCost(card, hero);
      const isHelper = card.category === 'helper';
      const isItem = card.category === 'consumable';
      const borderColor = isHelper ? 0x4cc9f0 : isItem ? 0xf4a261 : 0x7a2232;
      const tag = isHelper ? '[HELPER] ' : isItem ? '[ITEM] ' : '';

      const cardBg = scene.add.rectangle(cx, cy, 156, 128, 0x26121a).setStrokeStyle(1, borderColor);
      const nameTxt = scene.add
        .text(cx, cy - 44, `${tag}${card.name}`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: isHelper ? '#4cc9f0' : isItem ? '#f4a261' : '#f5e6e8',
          align: 'center',
          wordWrap: { width: 144 },
        })
        .setOrigin(0.5);
      const effTxt = scene.add
        .text(cx, cy - 12, card.effectText, {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#95d5b2',
          align: 'center',
          wordWrap: { width: 140 },
        })
        .setOrigin(0.5);
      const costTxt = scene.add
        .text(cx, cy + 18, `${card.costLabel} (-${costInfo.amount})`, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#ff4d6d',
          align: 'center',
        })
        .setOrigin(0.5);

      const buyBtn = createButton(
        scene,
        cx,
        cy + 44,
        120,
        24,
        costInfo.canAfford ? (isHelper ? 'HIRE HELPER' : 'ACCEPT') : 'TOO WEAK',
        () => {
          onSpendHp(costInfo.amount, costInfo.field);
          onAcceptCard(card);
          playSfx(scene, 'sfx_pact_buy', 0.45);
          onClose();
        },
        { enabled: costInfo.canAfford, fontSize: '9px', sfx: 'sfx_pact_buy' }
      );

      cardContainer.add([cardBg, nameTxt, effTxt, costTxt, buyBtn.container]);
    });

    const rerollCost = Math.max(1, Math.round(hero.hp * 0.15));
    const canReroll = hero.hp - rerollCost >= 1;
    const rerollBtn = createButton(
      scene,
      240,
      282,
      150,
      26,
      `REROLL (-${rerollCost} HP)`,
      () => {
        onSpendHp(rerollCost, 'hp');
        renderCards();
      },
      { enabled: canReroll, fontSize: '10px' }
    );

    const skipBtn = createButton(
      scene,
      408,
      282,
      130,
      26,
      'SKIP (FREE)',
      () => onClose(),
      { fontSize: '10px' }
    );

    cardContainer.add([rerollBtn.container, skipBtn.container]);
  };

  renderCards();
  return modal;
}

/** Build random NPC Event modal: The Gambler. */
export function createGamblerModal(scene, { hero, onSpendHp, onWinRelic, onClose }) {
  const modal = createModalFrame(scene, 440, 220, 0xffbe0b, 52);

  const npc = scene.add.sprite(154, 126, 'gambler_0').setScale(2.6).play('gambler_idle');
  const title = scene.add.text(192, 108, 'THE GAMBLER APPEARS!', {
    fontFamily: 'monospace',
    fontSize: '13px',
    fontStyle: 'bold',
    color: '#ffbe0b',
  });
  const quote = scene.add.text(
    192,
    128,
    '"Wager 30% of your blood? 50% chance for a Rare Relic!\n50% chance... nothing at all."',
    {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#f5e6e8',
      wordWrap: { width: 310 },
    }
  );

  const resultTxt = scene.add
    .text(320, 186, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#80ed99',
      align: 'center',
    })
    .setOrigin(0.5);

  const wagerCost = Math.max(1, Math.round(hero.hp * 0.3));
  const canBet = hero.hp - wagerCost >= 1;

  const btnGroup = scene.add.container(0, 0);
  const betBtn = createButton(
    scene,
    242,
    244,
    156,
    28,
    `GAMBLE (-${wagerCost} HP)`,
    () => {
      onSpendHp(wagerCost, 'hp');
      btnGroup.removeAll(true);
      if (Math.random() < 0.5) {
        const relic = RARE_RELICS[Math.floor(Math.random() * RARE_RELICS.length)];
        onWinRelic(relic);
        playSfx(scene, 'sfx_level_up', 0.5);
        resultTxt.setColor('#80ed99').setText(`JACKPOT! ${relic.name}: ${relic.effectText}`);
      } else {
        playSfx(scene, 'sfx_hit', 0.4);
        resultTxt.setColor('#ff4d6d').setText('BUST! "Better luck next bleed..."');
      }
      const contBtn = createButton(scene, 320, 244, 150, 28, 'CONTINUE', onClose, {
        fontSize: '10px',
      });
      modal.add(contBtn.container);
    },
    { enabled: canBet, bgColor: 0x5c3d0a, hoverColor: 0x855910, borderColor: 0xffbe0b, fontSize: '10px' }
  );

  const leaveBtn = createButton(scene, 408, 244, 132, 28, 'WALK AWAY', onClose, {
    fontSize: '10px',
  });

  btnGroup.add([betBtn.container, leaveBtn.container]);
  modal.add([npc, title, quote, resultTxt, btnGroup]);
  return modal;
}

/** Build the ESC pause menu overlay. */
export function createPauseMenuModal(scene, { onResume, onFinish, onQuit }) {
  const menu = createModalFrame(scene, 260, 196, 0x9e2a3b, 55);

  menu.add(
    scene.add
      .text(320, 112, 'PAUSED', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#e63946',
      })
      .setOrigin(0.5)
  );

  const resumeBtn = createButton(scene, 320, 154, 170, 28, 'LANJUTKAN', onResume, {
    bgColor: 0x6b1424,
    hoverColor: 0x911d32,
    borderColor: 0xff4d6d,
    fontSize: '11px',
  });
  const finishBtn = createButton(scene, 320, 192, 170, 28, 'SELESAI', onFinish, {
    fontSize: '11px',
  });
  const quitBtn = createButton(scene, 320, 230, 170, 28, 'QUIT', onQuit, {
    bgColor: 0x261216,
    hoverColor: 0x4a1a22,
    borderColor: 0x6e2b36,
    fontSize: '11px',
  });

  menu.add([resumeBtn.container, finishBtn.container, quitBtn.container]);
  return menu;
}

/** Build the end-of-run summary overlay. */
export function createRunSummaryModal(scene, { voluntary, wave, kills, runEssence, onAltar, onRetry }) {
  const overlay = createModalFrame(scene, 380, 210, 0xe63946, 60);

  overlay.add(
    scene.add
      .text(320, 108, voluntary ? 'RUN ENDED' : 'YOUR VEINS RAN DRY', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#e63946',
      })
      .setOrigin(0.5)
  );

  overlay.add(
    scene.add
      .text(
        320,
        164,
        `Wave Reached: ${wave}\nEnemies Slain: ${kills}\nCrimson Essence Gained: +${runEssence}`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#f5e6e8',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5)
  );

  const campBtn = createButton(scene, 235, 244, 145, 30, 'RETURN TO ALTAR', onAltar, {
    bgColor: 0x6b1424,
    hoverColor: 0x911d32,
    borderColor: 0xff4d6d,
    fontSize: '10px',
  });
  const retryBtn = createButton(scene, 405, 244, 145, 30, 'QUICK RETRY', onRetry, {
    fontSize: '10px',
  });

  overlay.add([campBtn.container, retryBtn.container]);
  return overlay;
}

/** Build the Active Pacts / Helpers / Relics inspection popup. */
export function createActivePactsModal(scene, { pactCounts, onClose }) {
  const modal = createModalFrame(scene, 520, 260, 0x9e2a3b, 54);

  modal.add(
    scene.add
      .text(320, 72, 'ACTIVE PACTS, HELPERS & RELICS', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#e63946',
      })
      .setOrigin(0.5)
  );

  const entries = [...pactCounts.entries()];
  if (entries.length === 0) {
    modal.add(
      scene.add
        .text(320, 175, 'No active pacts, helpers, or relics yet.\nClear a wave to visit Vael, The Blood Broker.', {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#c9a9b0',
          align: 'center',
          lineSpacing: 6,
        })
        .setOrigin(0.5)
    );
  } else {
    entries.slice(0, 12).forEach(([name, count], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 80 + col * 250;
      const y = 102 + row * 28;
      const label = count > 1 ? `${name} x${count}` : name;
      const effect = EFFECT_BY_NAME[name] || '';

      modal.add(
        scene.add.text(x, y, `${label}`, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#f5e6e8',
        })
      );
      modal.add(
        scene.add.text(x, y + 11, effect, {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: '#95d5b2',
        })
      );
    });
    if (entries.length > 12) {
      modal.add(
        scene.add
          .text(320, 266, `...and ${entries.length - 12} more`, {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: '#c9a9b0',
          })
          .setOrigin(0.5)
      );
    }
  }

  const closeBtn = createButton(scene, 320, 286, 140, 26, 'CLOSE [Tab]', onClose, {
    fontSize: '10px',
  });
  modal.add(closeBtn.container);
  return modal;
}

// Per-move animations. Each function receives an `ax` (anim ctx):
//   ax.scene             — Phaser scene
//   ax.actor             — attacker sprite (knight)
//   ax.target            — defender sprite (enemy)
//   ax.actorPos / targetPos — { x, y } centers
//   ax.dir               — +1 if facing right, -1 left
//   ax.didDamage(amount) — call when damage number should float up
//   ax.didStatus(label, color)
//   ax.didHeal(amount)
//   ax.fail(msg)         — for moves that fizzle
// Returns a Promise that resolves when the animation completes.

import {
  wait, shake, flash, screenFlash, screenShake, slashArc, lungeForward, windup,
  burst, ringPulse, shieldBubble, floatIcon, sleepZzz, staggerStars,
} from './effects.js';

async function basic(ax, color = 0xffffff) {
  await lungeForward(ax.scene, ax.actor, ax.dir, 24, 160);
  slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, color);
  flash(ax.scene, ax.target, 0xffffff, 70);
  shake(ax.scene, ax.target, 4, 180);
  await wait(ax.scene, 200);
}

export const MOVE_ANIMS = {
  wooden_strike: async (ax) => {
    await lungeForward(ax.scene, ax.actor, ax.dir, 24, 150);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y - 4, ax.dir, 0xd9a05a);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 5, tint: 0xd9a05a, speed: 60 });
    flash(ax.scene, ax.target, 0xffffff, 60);
    shake(ax.scene, ax.target, 3, 150);
    await wait(ax.scene, 180);
  },

  lunge: async (ax) => {
    // Hard dash with red trail
    const trail = ax.scene.add.image(ax.actor.x, ax.actor.y, 'knight_attack_0').setAlpha(0.4).setTint(0xff4a3a).setScale(ax.actor.scaleX, ax.actor.scaleY).setDepth(ax.actor.depth - 1);
    ax.scene.tweens.add({ targets: trail, alpha: 0, duration: 240, onComplete: () => trail.destroy() });
    await lungeForward(ax.scene, ax.actor, ax.dir, 40, 180);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, 0xff4a3a, 1.2);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 8, tint: 0xff7766, speed: 110 });
    screenShake(ax.scene, 0.004, 160);
    flash(ax.scene, ax.target, 0xffffff, 80);
    shake(ax.scene, ax.target, 5, 200);
    await wait(ax.scene, 220);
  },

  brace: async (ax) => {
    await windup(ax.scene, ax.actor, ax.dir, 200);
    shieldBubble(ax.scene, ax.actorPos.x, ax.actorPos.y - 4);
    burst(ax.scene, ax.actorPos.x, ax.actorPos.y - 10, { count: 6, tint: 0x66ccff, speed: 50 });
    ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 4, 0x66ccff, 1.2, 350);
    await wait(ax.scene, 300);
  },

  cut: async (ax) => {
    await lungeForward(ax.scene, ax.actor, ax.dir, 18, 120);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, 0xff3344, 1);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 7, texture: 'fx_blood', tint: 0xff3344, speed: 90, gravity: 1, scale: 1 });
    flash(ax.scene, ax.target, 0xff5555, 80);
    shake(ax.scene, ax.target, 3, 150);
    await wait(ax.scene, 200);
  },

  bash: async (ax) => {
    await windup(ax.scene, ax.actor, ax.dir, 240);
    await lungeForward(ax.scene, ax.actor, ax.dir, 30, 160);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, 0xeeaa22, 1.4);
    screenShake(ax.scene, 0.007, 200);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 10, tint: 0xeeaa22, speed: 90 });
    flash(ax.scene, ax.target, 0xffeecc, 100);
    shake(ax.scene, ax.target, 7, 260);
    staggerStars(ax.scene, ax.targetPos.x, ax.targetPos.y);
    await wait(ax.scene, 260);
  },

  inspect: async (ax) => {
    // Knight tilts, magnifying glass-style sparkle on enemy
    ringPulse(ax.scene, ax.targetPos.x, ax.targetPos.y, 0x99ffff, 1.5, 500);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 4, tint: 0x99ffff, speed: 40 });
    flash(ax.scene, ax.target, 0x99ffff, 100);
    await wait(ax.scene, 280);
  },

  spit_fire: async (ax) => {
    // Knight bobs head back then sprays flames toward enemy
    ax.scene.tweens.add({ targets: ax.actor, y: ax.actor.y - 4, duration: 100, yoyo: true });
    await wait(ax.scene, 100);
    const midX = (ax.actorPos.x + ax.targetPos.x) / 2;
    const midY = ax.actorPos.y - 4;
    burst(ax.scene, midX, midY, {
      count: 14, texture: 'fx_flame', tint: 0xff8a30, speed: 140,
      angle: 0, spreadAngle: 0.7,
    });
    await wait(ax.scene, 80);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 10, texture: 'fx_flame', tint: 0xff9040, speed: 70 });
    flash(ax.scene, ax.target, 0xff7733, 120);
    shake(ax.scene, ax.target, 3, 200);
    await wait(ax.scene, 220);
  },

  catch_breath: async (ax) => {
    // Knight pants, green sparkles around himself
    for (let i = 0; i < 3; i++) {
      ax.scene.time.delayedCall(i * 120, () => {
        burst(ax.scene, ax.actorPos.x, ax.actorPos.y, { count: 5, tint: 0x55ff88, speed: 40 });
      });
    }
    ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 4, 0x55ff88, 1.1, 500);
    await wait(ax.scene, 480);
  },

  riposte: async (ax) => {
    // Quick flash; if didn't fail, a sharp blade gleam
    if (ax.failed) {
      floatIcon(ax.scene, ax.actorPos.x, ax.actorPos.y - 20, 'fx_q', 0xaaaaaa);
      await wait(ax.scene, 280);
      return;
    }
    screenFlash(ax.scene, 0xffffff, 0.3, 80);
    await lungeForward(ax.scene, ax.actor, ax.dir, 36, 140);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, 0xcceeff, 1.5);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, -ax.dir, 0xcceeff, 1.5);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 12, tint: 0xddffff, speed: 130 });
    screenShake(ax.scene, 0.005, 160);
    flash(ax.scene, ax.target, 0xffffff, 110);
    shake(ax.scene, ax.target, 7, 240);
    await wait(ax.scene, 260);
  },

  battle_cry: async (ax) => {
    // Two expanding yellow rings from knight
    ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 4, 0xffe680, 2.0, 600);
    ax.scene.time.delayedCall(150, () => ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 4, 0xfff088, 2.2, 600));
    ax.scene.tweens.add({ targets: ax.actor, scaleX: ax.actor.scaleX * 1.08, scaleY: ax.actor.scaleY * 1.08, duration: 120, yoyo: true });
    burst(ax.scene, ax.actorPos.x, ax.actorPos.y - 4, { count: 8, tint: 0xffe680, speed: 60 });
    await wait(ax.scene, 480);
  },

  heavy_swing: async (ax) => {
    if (ax.failed) {
      floatIcon(ax.scene, ax.actorPos.x, ax.actorPos.y - 20, 'fx_q', 0xaaaaaa);
      await wait(ax.scene, 280); return;
    }
    // Long windup, big impact, full screen shake
    await windup(ax.scene, ax.actor, ax.dir, 360);
    await lungeForward(ax.scene, ax.actor, ax.dir, 36, 180);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, 0xeeeeee, 1.8);
    screenFlash(ax.scene, 0xffffff, 0.6, 100);
    screenShake(ax.scene, 0.012, 280);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 16, tint: 0xeeeeee, speed: 160 });
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 8, texture: 'fx_flame', tint: 0xffd66a, speed: 110 });
    flash(ax.scene, ax.target, 0xffffff, 140);
    shake(ax.scene, ax.target, 10, 360);
    await wait(ax.scene, 360);
  },

  parry: async (ax) => {
    await windup(ax.scene, ax.actor, ax.dir, 180);
    shieldBubble(ax.scene, ax.actorPos.x, ax.actorPos.y - 4);
    ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 6, 0xaaccff, 1.3, 380);
    burst(ax.scene, ax.actorPos.x, ax.actorPos.y - 6, { count: 5, tint: 0xaaccff, speed: 50 });
    await wait(ax.scene, 320);
  },

  quick_step: async (ax) => {
    // Afterimage trail
    for (let i = 0; i < 3; i++) {
      ax.scene.time.delayedCall(i * 50, () => {
        const t = ax.scene.add.image(ax.actor.x, ax.actor.y, 'knight_walk_0').setAlpha(0.4).setTint(0xaaeeff).setScale(ax.actor.scaleX, ax.actor.scaleY).setDepth(ax.actor.depth - 1);
        ax.scene.tweens.add({ targets: t, alpha: 0, duration: 220, onComplete: () => t.destroy() });
      });
    }
    await lungeForward(ax.scene, ax.actor, ax.dir, 28, 140);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 4, tint: 0xaaeeff, speed: 60 });
    flash(ax.scene, ax.target, 0xffffff, 50);
    shake(ax.scene, ax.target, 2, 120);
    await wait(ax.scene, 160);
  },
};

// Enemy attack animations keyed by enemy AI move name.
export const ENEMY_ANIMS = {
  Nibble: async (ax) => {
    await lungeForward(ax.scene, ax.actor, ax.dir, 16, 120);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 4, texture: 'fx_blood', tint: 0xff5566, speed: 70 });
    flash(ax.scene, ax.target, 0xff8888, 60);
    shake(ax.scene, ax.target, 3, 150);
    await wait(ax.scene, 180);
  },
  Yawn: async (ax) => {
    await sleepZzz(ax.scene, ax.actorPos.x, ax.actorPos.y - 18);
    await wait(ax.scene, 240);
  },
  'Half-Hearted Swing': async (ax) => {
    await windup(ax.scene, ax.actor, ax.dir, 200);
    await lungeForward(ax.scene, ax.actor, ax.dir, 20, 150);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, 0xaaaaaa);
    flash(ax.scene, ax.target, 0xffffff, 70);
    shake(ax.scene, ax.target, 4, 180);
    await wait(ax.scene, 200);
  },
  'Sack-Punch': async (ax) => {
    await windup(ax.scene, ax.actor, ax.dir, 180);
    await lungeForward(ax.scene, ax.actor, ax.dir, 22, 140);
    burst(ax.scene, ax.targetPos.x, ax.targetPos.y, { count: 10, tint: 0xd0a060, speed: 80 });
    flash(ax.scene, ax.target, 0xffffff, 80);
    shake(ax.scene, ax.target, 5, 200);
    await wait(ax.scene, 220);
  },
  'Ring the Bell': async (ax) => {
    ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 8, 0xffd66a, 2.4, 600);
    ax.scene.time.delayedCall(120, () => ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 8, 0xfff088, 2.6, 600));
    ax.scene.tweens.add({ targets: ax.actor, x: ax.actor.x - 2, duration: 60, yoyo: true, repeat: 3 });
    await wait(ax.scene, 200);
    flash(ax.scene, ax.target, 0xffffff, 80);
    shake(ax.scene, ax.target, 3, 200);
    staggerStars(ax.scene, ax.targetPos.x, ax.targetPos.y);
    await wait(ax.scene, 300);
  },
  'Hat-Swat': async (ax) => {
    await lungeForward(ax.scene, ax.actor, ax.dir, 18, 130);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y - 4, ax.dir, 0xeeaa22);
    flash(ax.scene, ax.target, 0xffffff, 60);
    shake(ax.scene, ax.target, 3, 150);
    await wait(ax.scene, 180);
  },
  'Heavy Swing': async (ax) => {
    await windup(ax.scene, ax.actor, ax.dir, 320);
    await lungeForward(ax.scene, ax.actor, ax.dir, 32, 160);
    slashArc(ax.scene, ax.targetPos.x, ax.targetPos.y, ax.dir, 0xeeeeee, 1.6);
    screenShake(ax.scene, 0.01, 240);
    flash(ax.scene, ax.target, 0xffffff, 110);
    shake(ax.scene, ax.target, 8, 280);
    await wait(ax.scene, 280);
  },
  'Wake Up Call': async (ax) => {
    // Clap pulse, then sound rings
    ax.scene.tweens.add({ targets: ax.actor, scaleX: ax.actor.scaleX * 1.1, duration: 80, yoyo: true });
    ringPulse(ax.scene, ax.actorPos.x, ax.actorPos.y - 6, 0xff5544, 2.2, 500);
    await wait(ax.scene, 200);
    flash(ax.scene, ax.target, 0xffeecc, 100);
    staggerStars(ax.scene, ax.targetPos.x, ax.targetPos.y);
    shake(ax.scene, ax.target, 4, 200);
    await wait(ax.scene, 280);
  },
};

export function getMoveAnim(moveKey) {
  return MOVE_ANIMS[moveKey] || basic;
}

export function getEnemyAnim(moveName) {
  return ENEMY_ANIMS[moveName] || (async (ax) => {
    await lungeForward(ax.scene, ax.actor, ax.dir, 20, 150);
    flash(ax.scene, ax.target, 0xffffff, 70);
    shake(ax.scene, ax.target, 3, 150);
    await wait(ax.scene, 180);
  });
}

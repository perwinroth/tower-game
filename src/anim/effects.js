// Reusable visual effect primitives for combat.
// Every helper returns a Promise that resolves when the effect completes,
// so move animations can sequence steps via async/await.
//
// All helpers take a Phaser scene as first arg and operate in screen-space.

export function wait(scene, ms) {
  return new Promise((res) => scene.time.delayedCall(ms, res));
}

export function shake(scene, target, amount = 4, ms = 220) {
  return new Promise((res) => {
    const ox = target.x, oy = target.y;
    let t = 0;
    const step = 20;
    const id = scene.time.addEvent({
      delay: step, loop: true,
      callback: () => {
        t += step;
        target.x = ox + (Math.random() * 2 - 1) * amount;
        target.y = oy + (Math.random() * 2 - 1) * amount;
        if (t >= ms) {
          id.remove();
          target.x = ox; target.y = oy;
          res();
        }
      },
    });
  });
}

export function flash(scene, target, color = 0xffffff, ms = 80) {
  return new Promise((res) => {
    target.setTintFill(color);
    scene.time.delayedCall(ms, () => {
      target.clearTint();
      res();
    });
  });
}

export function screenFlash(scene, color = 0xffffff, alpha = 0.5, ms = 100) {
  const r = scene.add.rectangle(scene.scale.width / 2, scene.scale.height / 2, scene.scale.width, scene.scale.height, color, alpha)
    .setDepth(9999);
  return new Promise((res) => scene.tweens.add({
    targets: r, alpha: 0, duration: ms, onComplete: () => { r.destroy(); res(); },
  }));
}

export function screenShake(scene, intensity = 0.006, ms = 200) {
  scene.cameras.main.shake(ms, intensity);
  return wait(scene, ms);
}

export function damagePopup(scene, x, y, amount, color = '#ffffff') {
  const t = scene.add.text(x, y, String(amount), {
    fontFamily: 'VT323, monospace', resolution: 2, fontSize: '19px', color, stroke: '#000000', strokeThickness: 3,
  }).setOrigin(0.5).setDepth(1000);
  scene.tweens.add({
    targets: t,
    y: y - 24,
    alpha: 0,
    duration: 700,
    ease: 'Cubic.easeOut',
    onComplete: () => t.destroy(),
  });
}

export function statusPopup(scene, x, y, label, color = '#ffaa44') {
  const t = scene.add.text(x, y, label, {
    fontFamily: 'VT323, monospace', resolution: 2, fontSize: '13px', color, stroke: '#000000', strokeThickness: 2,
  }).setOrigin(0.5).setDepth(1000);
  scene.tweens.add({
    targets: t, y: y - 18, alpha: 0, duration: 800, ease: 'Quad.easeOut',
    onComplete: () => t.destroy(),
  });
}

// Particle-like burst using cloned 'fx_spark' (or any texture) shot outward.
export function burst(scene, x, y, opts = {}) {
  const {
    count = 8, texture = 'fx_spark', speed = 80, life = 350,
    tint = 0xffffff, gravity = 0, scale = 1, spreadAngle = Math.PI * 2,
    angle = 0,
  } = opts;
  for (let i = 0; i < count; i++) {
    const a = angle - spreadAngle / 2 + (spreadAngle * i) / Math.max(1, count - 1) + (Math.random() - 0.5) * 0.3;
    const vx = Math.cos(a) * speed * (0.5 + Math.random() * 0.7);
    const vy = Math.sin(a) * speed * (0.5 + Math.random() * 0.7);
    const p = scene.add.image(x, y, texture).setTint(tint).setScale(scale).setDepth(900);
    scene.tweens.add({
      targets: p,
      x: x + vx * (life / 1000),
      y: y + vy * (life / 1000) + gravity * (life / 1000) * 50,
      alpha: 0,
      scale: scale * 0.2,
      duration: life,
      onComplete: () => p.destroy(),
    });
  }
}

// Forward lunge: sprite tweens toward target, then snaps back.
export function lungeForward(scene, sprite, direction = 1, distance = 30, ms = 160) {
  return new Promise((res) => {
    const ox = sprite.x;
    scene.tweens.add({
      targets: sprite,
      x: ox + distance * direction,
      duration: ms / 2,
      yoyo: true,
      ease: 'Cubic.easeOut',
      onComplete: () => { sprite.x = ox; res(); },
    });
  });
}

// Sprite "windup" lean back, then forward.
export function windup(scene, sprite, direction = 1, ms = 220) {
  return new Promise((res) => {
    const ox = sprite.x;
    scene.tweens.add({
      targets: sprite, x: ox - 6 * direction, duration: ms * 0.5, ease: 'Quad.easeOut',
      onComplete: () => {
        scene.tweens.add({
          targets: sprite, x: ox, duration: ms * 0.5, ease: 'Quad.easeIn', onComplete: res,
        });
      },
    });
  });
}

// Slash arc over the target.
export function slashArc(scene, x, y, direction = 1, color = 0xffffff, scale = 1) {
  const s = scene.add.image(x, y, 'fx_slash').setTint(color).setScale(0.4 * scale).setDepth(950);
  s.setAngle(direction > 0 ? -30 : 210);
  scene.tweens.add({
    targets: s,
    scaleX: 1.3 * scale,
    scaleY: 1.3 * scale,
    alpha: 0,
    angle: s.angle + (direction > 0 ? 90 : -90),
    duration: 220,
    onComplete: () => s.destroy(),
  });
  return wait(scene, 100);
}

export function ringPulse(scene, x, y, color = 0xffe680, scale = 1.5, ms = 400) {
  const r = scene.add.image(x, y, 'fx_ring').setTint(color).setScale(0.3).setDepth(940);
  scene.tweens.add({
    targets: r, scale, alpha: 0, duration: ms, ease: 'Quad.easeOut',
    onComplete: () => r.destroy(),
  });
  return wait(scene, ms / 2);
}

export function shieldBubble(scene, x, y) {
  const s = scene.add.image(x, y, 'fx_shield').setDepth(940).setAlpha(0);
  scene.tweens.add({ targets: s, alpha: 0.9, duration: 100 });
  scene.tweens.add({
    targets: s, alpha: 0, duration: 500, delay: 600,
    onComplete: () => s.destroy(),
  });
  return wait(scene, 500);
}

export function floatIcon(scene, x, y, texture, color = 0xffffff, ms = 600) {
  const s = scene.add.image(x, y, texture).setTint(color).setDepth(950);
  scene.tweens.add({
    targets: s, y: y - 16, alpha: 0, duration: ms,
    onComplete: () => s.destroy(),
  });
  return wait(scene, ms / 2);
}

// Spawn floating Zzz above target.
export function sleepZzz(scene, x, y) {
  for (let i = 0; i < 3; i++) {
    scene.time.delayedCall(i * 120, () => {
      const z = scene.add.image(x + i * 4, y - i * 6, 'fx_z').setTint(0xddddee).setDepth(950);
      scene.tweens.add({
        targets: z, y: z.y - 16, x: z.x + 6, alpha: 0, duration: 700,
        onComplete: () => z.destroy(),
      });
    });
  }
  return wait(scene, 400);
}

// Stagger stars circling target.
export function staggerStars(scene, x, y) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const s = scene.add.image(x + Math.cos(a) * 12, y - 18 + Math.sin(a) * 4, 'fx_star').setDepth(950);
    scene.tweens.add({
      targets: s,
      x: x + Math.cos(a + Math.PI) * 14,
      y: y - 18 + Math.sin(a + Math.PI) * 4,
      alpha: 0,
      angle: 360,
      duration: 600,
      onComplete: () => s.destroy(),
    });
  }
  return wait(scene, 400);
}

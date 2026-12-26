// Motor de escena HD 1280×720: movimiento de Matías, seguimiento de Hannah y Suki,
// detección de objetos recolectables, distracciones móviles (hazards) y cámara suave.

import { W, buildLocation } from './renderer.js?v=7';
import { sfx } from './audio.js';

function createEntity(x, speed = 260) {
  return {
    x,
    dir: 1,
    moving: false,
    walkT: 0,
    target: null,
    speed,
    onArrive: null,
    pose: 'front',
    emote: null,
    follow: false,
    visible: true,
    sit: false,
    slowTimer: 0,
  };
}

export class Scene {
  constructor(cfg) {
    this.loc = cfg.loc;
    this.time = cfg.time;
    this.locOpts = cfg.locOpts || {};
    this.L = buildLocation(cfg.loc, cfg.time, this.locOpts);
    this.width = this.L.width;

    this.player = createEntity(cfg.playerX ?? 150, 275);
    this.player.yOff = cfg.playerYOff || 0;
    this.hannah = createEntity(cfg.hannah ? cfg.hannah.x : 780, 255);
    this.hannah.visible = !!cfg.hannah;
    if (cfg.hannah) {
      Object.assign(this.hannah, {
        pose: cfg.hannah.pose || 'front',
        dir: cfg.hannah.dir || -1,
        emote: cfg.hannah.emote || null,
        follow: !!cfg.hannah.follow,
        sit: !!cfg.hannah.sit,
        yOff: cfg.hannah.yOff || 0,
      });
    }

    this.cat = createEntity((cfg.playerX ?? 150) - 85, 290);
    this.cat.visible = !!cfg.cat;
    this.cat.follow = !!cfg.cat;

    this.secondCat = createEntity((cfg.playerX ?? 150) - 135, 285);
    this.secondCat.colorId = cfg.secondCatColor || null;
    this.secondCat.visible = !!cfg.secondCatColor;
    this.secondCat.follow = !!cfg.secondCatColor;

    this.missionId = cfg.missionId ?? null;
    this.pettingAnim = null;
    this.snow = !!cfg.snow;

    this.objects = cfg.objects || [];
    this.npcs = cfg.npcs || [];
    this.hazards = (cfg.hazards || []).map((h) => ({ ...h, cool: 0 }));
    this.onHazardHit = cfg.onHazardHit || null;

    this.matiasGreek = !!cfg.matiasGreek;
    this.hannahGreek = !!cfg.hannahGreek;
    this.isGala = !!cfg.isGala;
    this.coupleSprite = cfg.coupleSprite || null;
    this.coupleYOffset = cfg.coupleYOffset || 0;
    this.coupleCenterX = cfg.coupleCenterX ?? null;
    this.heat40 = !!cfg.heat40;
    this.rain = !!cfg.rain;
    this.vignette = cfg.vignette || 0;
    this.skyOverlayAlpha = 0;
    this.warmSunsetAlpha = cfg.warmSunsetAlpha || 0;
    this.fade = 0;

    this.camX = Math.max(0, Math.min(this.width - W, this.player.x - W / 2));
    this.nearest = null;
    this.busy = false;
    this.stepT = 0;
    this.onTick = cfg.onTick || null;
  }

  isVisible(ob) { return !ob.when || ob.when(); }

  walkTo(ent, targetX) {
    return new Promise((res) => {
      if (ent.onArrive) ent.onArrive();
      ent.target = Math.max(40, Math.min(this.width - 40, targetX));
      ent.onArrive = res;
    });
  }

  _stepToTarget(ent, dt) {
    const d = ent.target - ent.x;
    const step = ent.speed * dt;
    if (Math.abs(d) <= step) {
      ent.x = ent.target;
      ent.target = null;
      ent.moving = false;
      const cb = ent.onArrive;
      ent.onArrive = null;
      if (cb) cb();
    } else {
      ent.x += Math.sign(d) * step;
      ent.dir = Math.sign(d);
      ent.moving = true;
      ent.walkT += dt;
    }
  }

  _followLeader(ent, leader, gap, dt) {
    const want = leader.x - leader.dir * gap;
    const d = want - ent.x;
    if (Math.abs(d) > 26) {
      const mult = Math.abs(d) > 180 ? 1.45 : 1;
      ent.x += Math.sign(d) * Math.min(Math.abs(d), ent.speed * mult * dt);
      ent.dir = Math.sign(d);
      ent.moving = true;
      ent.walkT += dt;
    } else {
      ent.moving = false;
      ent.dir = leader.x >= ent.x ? 1 : -1;
    }
  }

  update(dt, input, locked, pointerTargetX = null) {
    const p = this.player;
    if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);

    if (p.target != null) {
      this._stepToTarget(p, dt);
    } else if (!locked) {
      let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (!dx && pointerTargetX != null && Math.abs(pointerTargetX - p.x) > 18) {
        dx = Math.sign(pointerTargetX - p.x);
      }
      if (dx) {
        const effSpeed = p.slowTimer > 0 ? p.speed * 0.45 : p.speed;
        p.x += dx * effSpeed * dt;
        p.dir = dx;
        p.moving = true;
        p.walkT += dt;
        p.sit = false;
        p.pose = 'front';
      } else {
        p.moving = false;
      }
    } else {
      p.moving = false;
    }

    p.x = Math.max(40, Math.min(this.width - 40, p.x));
    if (p.moving) {
      this.stepT += dt;
      if (this.stepT > 0.32) { this.stepT = 0; sfx('step'); }
    }

    // Hannah
    const h = this.hannah;
    if (h.visible) {
      if (h.target != null) this._stepToTarget(h, dt);
      else if (h.follow && !h.sit) this._followLeader(h, p, 84, dt);
      else h.moving = false;
    }

    // Suki
    const c = this.cat;
    if (c.visible) {
      if (c.target != null) this._stepToTarget(c, dt);
      else if (c.follow && !c.sleep) this._followLeader(c, p, 138, dt);
    }

    // Segundo gatito adoptado en el Refugio Patitas
    const c2 = this.secondCat;
    if (c2 && c2.visible) {
      if (c2.target != null) this._stepToTarget(c2, dt);
      else if (c2.follow && !c2.sleep) this._followLeader(c2, p, 186, dt);
    }

    // Distracciones / peatones móviles en escena (los que tienen passive:true caminan de ambiente sin chocar)
    for (const hz of this.hazards) {
      hz.x += hz.vx * dt;
      if (hz.x < hz.minX) { hz.x = hz.minX; hz.vx = Math.abs(hz.vx); }
      if (hz.x > hz.maxX) { hz.x = hz.maxX; hz.vx = -Math.abs(hz.vx); }
      if (hz.passive) continue;
      if (hz.cool > 0) hz.cool -= dt;
      if (!locked && hz.cool <= 0 && Math.abs(hz.x - p.x) < 42) {
        hz.cool = 2.2;
        p.slowTimer = 1.1;
        p.x = Math.max(40, p.x - Math.sign(hz.vx || 1) * 38);
        if (this.onHazardHit) this.onHazardHit(hz);
      }
    }

    if (!locked && this.onTick) this.onTick(dt);

    // Seguimiento de cámara suave
    const targetCam = Math.max(0, Math.min(this.width - W, p.x - W / 2));
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6.5);

    // Objeto interactivo más cercano
    this.nearest = null;
    if (!locked) {
      let best = 99999;
      for (const ob of this.objects) {
        if ((!ob.act && !ob.petAct) || !this.isVisible(ob)) continue;
        const ox = typeof ob.x === 'function' ? ob.x() : ob.x;
        const d = Math.abs(ox - p.x);
        const reach = ob.r || 78;
        if (d < reach && d < best) {
          best = d;
          this.nearest = ob;
        }
      }
      if (input.takePet() && this.nearest?.petAct) {
        return { __petOnly: true, target: this.nearest };
      }
      if (input.takeAction() && this.nearest?.act) return this.nearest;
    } else {
      input.takePet();
      input.takeAction();
    }
    return null;
  }
}

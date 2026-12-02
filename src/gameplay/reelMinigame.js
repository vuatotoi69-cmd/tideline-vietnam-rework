// The reel-in fight: tension vs catch-progress with telegraphed surges, fish
// fatigue, gear modifiers, a wandering fight point on the water, leaping fish
// during surges, and the final landing arc into the boat/dock.

import * as THREE from "three";
import { CONFIG } from "../data/config.js";
import { events } from "../state/gameState.js";
import { FISH_BY_ID } from "../data/fishData.js";
import { createFishMesh } from "../fish/fishFactory.js";
import { clamp, lerp, randRange } from "../utils/utils.js";

const WATER_Y = CONFIG.water.level;

export class ReelFight {
  constructor(scene, effects, audio) {
    this.scene = scene;
    this.effects = effects;
    this.audio = audio;
    this.active = false;
    this.phase = "idle"; // idle | fight | landing
    this.fishPoint = new THREE.Vector3();
    this.playerSpot = new THREE.Vector3();
    this.fishMesh = null;
  }

  /**
   * @param {object} fish   rolled fish instance
   * @param {Vector3} startPos bobber position when hooked
   * @param {Vector3} playerSpot
   * @param {object} stats { reelSpeed, lineStrength, control }
   */
  start(fish, startPos, playerSpot, stats) {
    this.fish = fish;
    this.stats = stats;
    this.playerSpot.copy(playerSpot);
    this.active = true;
    this.phase = "fight";
    this.t = 0;
    this.reeling = false;
    this.tension = CONFIG.reel.startTension;
    this.stamina = 100;
    this.progress = 0;
    this.snapTimer = 0;
    this.slackTimer = 0;
    this.landingTimer = null;

    const dx = startPos.x - playerSpot.x;
    const dz = startPos.z - playerSpot.z;
    this.startDist = Math.max(4, Math.sqrt(dx * dx + dz * dz));
    this.angle = Math.atan2(dx, dz); // angle around player, z-forward convention
    this.angleDrift = randRange(0.2, 0.5) * (Math.random() < 0.5 ? -1 : 1);
    this.fishPoint.copy(startPos);
    this.fishPoint.y = WATER_Y;

    this.surgeState = "calm"; // calm | telegraph | active
    this.surgeTimer = 7 * 0.7; // first surge comes a little earlier
    this.surgeT = 0;
    this.splashTimer = 0;

    // a real mesh of the actual rolled fish, revealed during jumps + landing
    this.fishMesh = createFishMesh(FISH_BY_ID[fish.speciesId], fish.sizeCm);
    this.fishMesh.visible = false;
    this.scene.add(this.fishMesh);
    this.jump = null;
    this.landing = null;
  }

  setReeling(on) {
    if (this.phase === "fight") this.reeling = on;
  }

  end() {
    this.active = false;
    this.phase = "idle";
    this.reeling = false;
    if (this.fishMesh) {
      this.scene.remove(this.fishMesh);
      this.fishMesh = null;
    }
  }

  get tired() {
    return this.stamina <= 0;
  }

  // ---------- surge cycle ----------

  updateSurge(dt) {
    if (this.surgeState === "calm") {
      this.surgeTimer -= dt;
      if (this.surgeTimer <= 0) {
        this.surgeState = "telegraph";
        this.surgeT = 0.8;
        this.audio.play("surgeWarn");
        this.tryJump();
      }
    } else if (this.surgeState === "telegraph") {
      this.surgeT -= dt;
      if (this.surgeT <= 0) {
        this.surgeState = "active";
        this.surgeT = 1.6;
      }
    } else if (this.surgeState === "active") {
      this.surgeT -= dt;
      if (this.surgeT <= 0) {
        this.surgeState = "calm";
        this.surgeTimer = 5.4;
      }
    }
  }

  tryJump() {
    if (this.fish.sizeCm < 30 || Math.random() > 0.75) {
      this.effects.splash(this.fishPoint, 0.9);
      return;
    }
    this.jump = { t: 0, dur: 0.85, from: this.fishPoint.clone() };
    this.effects.splash(this.fishPoint, 1.2);
    this.audio.play("splash", { strength: 0.8 });
  }

  updateJump(dt) {
    if (!this.jump) return;
    this.jump.t += dt;
    const k = this.jump.t / this.jump.dur;
    if (k >= 1) {
      this.effects.splash(this.fishPoint, 1.1);
      this.effects.ripple(this.fishPoint, 2.4, 1);
      this.fishMesh.visible = false;
      this.jump = null;
      return;
    }
    const h = clamp(this.fish.sizeCm / 110, 0.5, 2.2);
    const arc = Math.sin(k * Math.PI) * h;
    this.fishMesh.visible = true;
    this.fishMesh.position.set(this.fishPoint.x, WATER_Y + arc, this.fishPoint.z);
    this.fishMesh.rotation.z = lerp(0.9, -1.2, k);
    this.fishMesh.rotation.y = this.angle + Math.PI / 2;
  }

  // ---------- main update ----------

  update(dt) {
    if (!this.active) return;
    if (this.phase === "landing") {
      this.updateLanding(dt);
      return;
    }

    const { lineStrength = 1, rodPower = 1, rodFlex = 1, hookHold = 1 } = this.stats;
    const fishStrength = this.fish.fight.strength;
    this.t += dt;
    this.updateSurge(dt);
    this.updateJump(dt);
    const surging = this.surgeState === "active";

    // Prototype tension equation: pulling builds load; relaxing releases it.
    const tensionDelta = (this.reeling ? 18 : -24)
      + (surging ? fishStrength * 13 / Math.max(0.25, lineStrength) : 0)
      - rodFlex * 3;
    this.tension += tensionDelta * dt;

    if (this.tension > 100) this.snapTimer += dt;
    else this.snapTimer = 0;
    if (this.snapTimer >= 0.45) {
      const fish = this.fish;
      this.end();
      events.emit("fight:snap", { fish });
      return;
    }

    if (surging && this.tension < 10) this.slackTimer += dt;
    else this.slackTimer = Math.max(0, this.slackTimer - dt * 0.5);
    if (this.slackTimer >= 2.5) {
      const fish = this.fish;
      this.end();
      events.emit("fight:escape", { fish, reason: "Dây bị chùng quá lâu, cá đã tuột mất!" });
      return;
    }

    if (this.reeling && this.tension >= 25 && this.tension <= 78) {
      this.stamina = Math.max(0, this.stamina - (2 * rodPower + 0.5 * hookHold) * dt);
    }
    this.tension = clamp(this.tension, 0, 120);
    this.progress = 100 - this.stamina;

    if (this.stamina <= 0) {
      this.landingTimer = (this.landingTimer ?? 2.5) - dt;
      if (this.landingTimer <= 0) {
        this.beginLanding();
        return;
      }
    }

    if (this.t > CONFIG.reel.maxFightTime * 2.5) {
      const fish = this.fish;
      this.end();
      events.emit("fight:escape", { fish, reason: "Cá đã vùng thoát sau một hồi giằng co!" });
      return;
    }

    const dist = lerp(this.startDist, CONFIG.reel.minFishDist, this.progress / 100);
    this.angle += Math.sin(this.t * 0.7) * this.angleDrift * dt;
    if (surging) this.angle += Math.sin(this.t * 6) * 1.1 * dt;
    this.fishPoint.set(
      this.playerSpot.x + Math.sin(this.angle) * dist,
      WATER_Y,
      this.playerSpot.z + Math.cos(this.angle) * dist
    );

    this.splashTimer -= dt;
    if (this.splashTimer <= 0 && !this.jump) {
      this.effects.ripple(this.fishPoint, surging ? 2.2 : 1.4, 0.8);
      if (surging || Math.random() < 0.4) this.effects.splash(this.fishPoint, surging ? 0.8 : 0.4);
      this.splashTimer = surging ? 0.13 : 0.26;
    }

    events.emit("fight:update", {
      tension: this.tension,
      progress: this.progress,
      stamina: this.stamina,
      surge: this.surgeState,
      time: this.t,
    });
  }

  // ---------- landing ----------

  beginLanding() {
    this.phase = "landing";
    this.reeling = false;
    this.effects.splash(this.fishPoint, 1.6);
    this.effects.ripple(this.fishPoint, 3.4, 1.4);
    this.audio.play("splash", { strength: 1.3 });
    const from = this.fishPoint.clone();
    from.y = WATER_Y;
    const to = this.playerSpot.clone();
    to.y += 1.1;
    const mid = from.clone().lerp(to, 0.5);
    mid.y += 3.4;
    this.landing = { t: 0, dur: 0.9, from, mid, to };
    events.emit("fight:update", { tension: 0, progress: 100, surge: "calm", landing: true });
  }

  updateLanding(dt) {
    const L = this.landing;
    L.t += dt;
    const k = clamp(L.t / L.dur, 0, 1);
    // quadratic bezier through the high midpoint
    const a = L.from.clone().lerp(L.mid, k);
    const b = L.mid.clone().lerp(L.to, k);
    const p = a.lerp(b, k);
    this.fishMesh.visible = true;
    this.fishMesh.position.copy(p);
    this.fishMesh.rotation.y += dt * 4;
    this.fishMesh.rotation.z = lerp(0.8, -0.4, k);
    if (k >= 1) {
      const fish = this.fish;
      this.end();
      events.emit("fight:landed", { fish });
    }
  }
}

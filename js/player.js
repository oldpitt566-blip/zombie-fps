import * as THREE from "three";
import { resolveCircleObstacles, getSupportFloorY } from "./world.js?v=14";

export class PlayerController {
  constructor(camera, scene) {
    this.camera = camera;
    this.eyeHeight = 1.72;
    this.radius = 0.55;

    this.position = new THREE.Vector3(0, this.eyeHeight, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;

    this.maxHp = 100;
    this.hp = 100;
    this.downed = false;
    this.currentEyeHeight = this.eyeHeight;
    this.stamina = 100;
    this.isSprinting = false;
    this.moveSpeedRatio = 0;

    this.bobTimer = 0;
    this.recoilPitch = 0;
    this.shakeAmount = 0;

    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false,
    };

    // Tactical Flashlight placed forward of the first-person viewmodel so it lights the world ahead
    // without blinding or overexposing held weapons / the Battle Chicken!
    this.flashlightOn = true;
    this.flashlight = new THREE.SpotLight(0xfff4dd, 56, 44, Math.PI / 5.2, 0.58, 1.35);
    this.flashlight.position.set(0.12, -0.06, -0.92);
    this.flashlight.castShadow = false; // Enabled automatically in High quality mode
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.camera.near = 0.5;
    this.flashlight.shadow.camera.far = 40;

    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.06, -14);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    scene.add(this.camera);
    this.reset();
  }

  reset(seatIndex = 0) {
    const offsets = [
      [0, 0],
      [-2.1, 1.4],
      [2.1, 1.4],
      [0, -2.1],
    ];
    const [ox, oz] = offsets[seatIndex % offsets.length] || [0, 0];
    this.position.set(ox, this.eyeHeight, oz);
    this.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;
    this.maxHp = 100;
    this.hp = this.maxHp;
    this.downed = false;
    this.currentEyeHeight = this.eyeHeight;
    this.stamina = 100;
    this.recoilPitch = 0;
    this.shakeAmount = 0;
    this.flashlightOn = true;
    this._syncFlashlight();
    this._applyCameraTransform(0);
  }

  setDowned(isDowned) {
    this.downed = !!isDowned;
    if (this.downed) {
      this.hp = 0;
      this.isSprinting = false;
    }
  }

  revive(hpAmount = 60) {
    this.downed = false;
    this.hp = Math.min(this.maxHp, hpAmount);
    this.stamina = 100;
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this._syncFlashlight();
    return this.flashlightOn;
  }

  _syncFlashlight() {
    this.flashlight.visible = this.flashlightOn;
  }

  onMouseMove(dx, dy, sensitivity = 0.0021) {
    this.yaw -= dx * sensitivity;
    this.pitch -= dy * sensitivity;
    const maxPitch = Math.PI / 2 - 0.06;
    if (this.pitch > maxPitch) this.pitch = maxPitch;
    if (this.pitch < -maxPitch) this.pitch = -maxPitch;
  }

  addRecoil(kickPitch, kickYaw = 0) {
    this.recoilPitch = Math.min(0.16, this.recoilPitch + kickPitch);
    this.yaw += (Math.random() - 0.5) * kickYaw;
  }

  addDamageShake(amount = 0.08) {
    this.shakeAmount = Math.min(0.18, this.shakeAmount + amount);
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    this.addDamageShake(0.1);
    return this.hp <= 0;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  boostMaxHp(amount) {
    this.maxHp += amount;
    this.hp = Math.min(this.maxHp, this.hp + amount + 20);
  }

  update(dt, obstacles, isAiming) {
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const moveDir = new THREE.Vector3();
    if (this.keys.forward) moveDir.add(forward);
    if (this.keys.backward) moveDir.sub(forward);
    if (this.keys.right) moveDir.add(right);
    if (this.keys.left) moveDir.sub(right);

    const moving = moveDir.lengthSq() > 0;
    if (moving) moveDir.normalize();

    const wantsSprint = !this.downed && this.keys.sprint && this.keys.forward && !isAiming && this.stamina > 6;
    this.isSprinting = wantsSprint && moving;

    if (this.isSprinting) {
      this.stamina = Math.max(0, this.stamina - 28 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 18 * dt);
    }

    let speed = this.downed ? 1.55 : 5.4;
    if (this.isSprinting) speed = 8.4;
    else if (isAiming && !this.downed) speed = 3.2;

    const accel = this.grounded ? 14 : 7.5;
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, moveDir.x * speed, Math.min(1, accel * dt));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, moveDir.z * speed, Math.min(1, accel * dt));

    if (!this.downed && this.keys.jump && this.grounded) {
      this.velocity.y = 7.4;
      this.grounded = false;
    }

    const targetEye = this.downed ? 0.62 : this.eyeHeight;
    this.currentEyeHeight = THREE.MathUtils.lerp(this.currentEyeHeight, targetEye, Math.min(1, 10 * dt));

    // Gravity
    this.velocity.y -= 17.5 * dt;

    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this.position.y += this.velocity.y * dt;

    // 3D Obstacle Vaulting & Step-Over: allow jumping over & standing on low obstacles (guardrails, tables, crates, barricades)
    const rawFootY = Math.max(0, this.position.y - this.currentEyeHeight);
    const stepClearance = this.grounded ? 0.36 : 0.42;

    resolveCircleObstacles(this.position, this.radius, obstacles, rawFootY, stepClearance);

    const floorY = getSupportFloorY(this.position.x, this.position.z, this.radius, rawFootY, obstacles, stepClearance);
    const minEyeY = floorY + this.currentEyeHeight;

    if (this.position.y <= minEyeY && this.velocity.y <= 0) {
      // Smoothly lift onto low obstacle top when stepping/vaulting up, or snap cleanly on landing
      const diffY = minEyeY - this.position.y;
      if (diffY > 0.04 && diffY <= stepClearance + 0.08) {
        this.position.y = THREE.MathUtils.lerp(this.position.y, minEyeY, Math.min(1, 18 * dt));
      } else {
        this.position.y = minEyeY;
      }
      this.velocity.y = 0;
      this.grounded = true;
    } else if (this.position.y > minEyeY + 0.06) {
      this.grounded = false;
    }

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.moveSpeedRatio = Math.min(1.4, horizSpeed / 5.4);

    if (this.grounded && horizSpeed > 0.35) {
      this.bobTimer += dt * (this.isSprinting ? 13 : 8.8);
    }

    // Smooth recoil & damage shake decay
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, Math.min(1, 14 * dt));
    this.shakeAmount = Math.max(0, this.shakeAmount - 0.55 * dt);

    this._applyCameraTransform(horizSpeed);
  }

  _applyCameraTransform(horizSpeed) {
    const bobAmp = this.grounded ? Math.min(0.065, horizSpeed * 0.008) : 0;
    const bobY = Math.sin(this.bobTimer) * bobAmp;
    const shakeX = (Math.random() - 0.5) * this.shakeAmount;
    const shakeY = (Math.random() - 0.5) * this.shakeAmount;

    this.camera.position.set(
      this.position.x + shakeX * 0.5,
      this.position.y + bobY + shakeY * 0.5,
      this.position.z
    );

    const euler = new THREE.Euler(
      Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch + this.recoilPitch + shakeY * 0.4)),
      this.yaw + shakeX * 0.4,
      0,
      "YXZ"
    );
    this.camera.quaternion.setFromEuler(euler);
  }
}

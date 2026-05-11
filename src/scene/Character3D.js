import * as THREE from 'three';

export class EffectsManager {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
    this.group = new THREE.Group();
    this.currentState = 'idle';
    this.elapsed = 0;

    // 粒子系统
    this.particles = null;
    this.particlePositions = [];
    this.particleVelocities = [];
    this.particleCount = 40;

    // 光晕效果
    this.glow = null;

    // 动态阴影
    this.dynamicShadow = null;

    this.buildEffects();
    // 不直接加到场景，由 Character.js 管理
    // this.sceneManager.addToScene(this.group);

    // 注册帧更新
    this.sceneManager.addUpdateCallback((delta, elapsed) => this.update(delta, elapsed));
  }

  buildEffects() {
    // === 1. 光晕效果 ===
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 512;
    glowCanvas.height = 512;
    const ctx = glowCanvas.getContext('2d');

    const gradient = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    gradient.addColorStop(0, 'rgba(255, 220, 180, 0.5)');
    gradient.addColorStop(0.3, 'rgba(255, 200, 150, 0.3)');
    gradient.addColorStop(0.6, 'rgba(200, 180, 255, 0.15)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);

    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
    });
    this.glow = new THREE.Sprite(glowMaterial);
    this.glow.scale.set(380, 380, 1);
    this.glow.position.y = -50;
    this.glow.position.z = -15; // 明确放在角色后面
    this.group.add(this.glow);

    console.log('[Effects] Glow created', this.glow.position, this.glow.scale);

    // === 2. 粒子系统 ===
    this.particleCount = 60;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.particleCount * 3);
    const colors = new Float32Array(this.particleCount * 3);

    for (let i = 0; i < this.particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 60 + Math.random() * 100;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = -50 + Math.sin(angle) * radius * 0.8 + (Math.random() - 0.5) * 150;
      positions[i * 3 + 2] = 10; // 明确放在角色前面

      const isGold = Math.random() > 0.3;
      colors[i * 3] = isGold ? 1.0 : 0.7;
      colors[i * 3 + 1] = isGold ? 0.8 : 0.7;
      colors[i * 3 + 2] = isGold ? 0.3 : 0.9;

      this.particlePositions.push({
        baseX: positions[i * 3],
        baseY: positions[i * 3 + 1],
        baseZ: positions[i * 3 + 2],
      });
      this.particleVelocities.push({
        speed: 0.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleCanvas = document.createElement('canvas');
    particleCanvas.width = 64;
    particleCanvas.height = 64;
    const pCtx = particleCanvas.getContext('2d');
    const pGrad = pCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    pGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    pGrad.addColorStop(0.3, 'rgba(255, 255, 255, 1)');
    pGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0.5)');
    pGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    pCtx.fillStyle = pGrad;
    pCtx.fillRect(0, 0, 64, 64);
    const particleTexture = new THREE.CanvasTexture(particleCanvas);

    const particleMat = new THREE.PointsMaterial({
      size: 10,
      map: particleTexture,
      transparent: true,
      opacity: 1.0,
      vertexColors: true,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.particles = new THREE.Points(particleGeo, particleMat);
    this.group.add(this.particles);

    console.log('[Effects] Particles created', this.particleCount, 'particles at z=10');

    // === 3. 动态阴影 ===
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 512;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    const sGrad = sCtx.createRadialGradient(256, 64, 0, 256, 64, 256);
    sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
    sGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.15)');
    sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 512, 128);

    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadowMaterial = new THREE.SpriteMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.6,
    });
    this.dynamicShadow = new THREE.Sprite(shadowMaterial);
    this.dynamicShadow.scale.set(220, 55, 1);
    this.dynamicShadow.position.y = -180;
    this.dynamicShadow.position.z = -10;
    this.group.add(this.dynamicShadow);
  }

  setState(state) {
    this.currentState = state || 'idle';

    switch (this.currentState) {
      case 'happy':
        this.particles.material.opacity = 0.8;
        this.glow.material.opacity = 1.0;
        break;
      case 'sad':
        this.particles.material.opacity = 0.3;
        this.glow.material.opacity = 0.4;
        break;
      case 'sleepy':
        this.particles.material.opacity = 0.2;
        this.glow.material.opacity = 0.3;
        break;
      case 'surprise':
        this.particles.material.opacity = 0.9;
        this.glow.material.opacity = 1.2;
        break;
      default:
        this.particles.material.opacity = 0.6;
        this.glow.material.opacity = 0.8;
    }
  }

  update(delta, elapsed) {
    this.elapsed = elapsed;

    // 更新粒子
    if (this.particles) {
      const positions = this.particles.geometry.attributes.position.array;

      for (let i = 0; i < this.particleCount; i++) {
        const vel = this.particleVelocities[i];
        const base = this.particlePositions[i];

        positions[i * 3] = base.baseX + Math.sin(elapsed * vel.speed + vel.phase) * 10;
        positions[i * 3 + 1] = base.baseY + Math.sin(elapsed * vel.speed * 0.5 + vel.phase) * 8;
        positions[i * 3 + 2] = base.baseZ + Math.sin(elapsed * vel.speed * 0.3 + vel.phase) * 5;
      }

      this.particles.geometry.attributes.position.needsUpdate = true;

      // 根据状态调整粒子速度
      switch (this.currentState) {
        case 'happy':
          this.particles.rotation.y = elapsed * 0.3;
          break;
        case 'sad':
          this.particles.rotation.y = elapsed * 0.05;
          break;
        case 'surprise':
          this.particles.rotation.y = elapsed * 0.5;
          break;
        default:
          this.particles.rotation.y = elapsed * 0.15;
      }
    }

    // 光晕呼吸效果
    if (this.glow) {
      const breathe = 1 + Math.sin(elapsed * 1.5) * 0.05;
      this.glow.scale.set(300 * breathe, 300 * breathe, 1);
    }

    // 阴影随状态变化
    if (this.dynamicShadow) {
      switch (this.currentState) {
        case 'happy':
          this.dynamicShadow.scale.set(200, 55, 1);
          this.dynamicShadow.material.opacity = 0.65;
          break;
        case 'sad':
          this.dynamicShadow.scale.set(210, 45, 1);
          this.dynamicShadow.material.opacity = 0.4;
          break;
        case 'surprise':
          this.dynamicShadow.scale.set(180, 40, 1);
          this.dynamicShadow.material.opacity = 0.7;
          break;
        case 'sleepy':
          this.dynamicShadow.scale.set(220, 60, 1);
          this.dynamicShadow.material.opacity = 0.3;
          break;
        default:
          this.dynamicShadow.scale.set(200, 50, 1);
          this.dynamicShadow.material.opacity = 0.6;
      }
    }
  }

  setGroupOffset(x, y) {
    this.group.position.set(x, y, 0);
  }
}

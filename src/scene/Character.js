import * as THREE from 'three';
import liukanshanImg from '../assets/sources/刘看山.png';
import kanbanImg from '../assets/sources/看板.png';
import kanbanChengpinImg from '../assets/sources/看板成品.png';
import { FrameGenerator } from './FrameGenerator.js';
import { EffectsManager } from './Character3D.js';

function createPlaceholderTexture(drawFn, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function drawShadow(ctx, s) {
  ctx.clearRect(0, 0, s, s);
  ctx.beginPath();
  ctx.ellipse(s / 2, s / 2, s * 0.3, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.fill();
}

export class Character {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
    this.group = new THREE.Group();
    this.layers = {};
    this.currentScale = 1;
    this.breathPhase = 0;
    this.idlePhase = 0;

    // 3D 特效管理器
    this.effects = new EffectsManager(sceneManager);

    // 帧生成器（2D 表情系统）
    this.frameGenerator = new FrameGenerator(liukanshanImg);
    this.isFrameGeneratorReady = false;

    this.buildLayers();
    this.sceneManager.addToScene(this.group);

    // 将 3D 特效添加到角色组中
    this.group.add(this.effects.group);

    this.setupIdleAnimations();

    // 初始化帧生成器
    this.initFrameGenerator();
  }

  async initFrameGenerator() {
    try {
      await this.frameGenerator.load();
      this.isFrameGeneratorReady = true;
      console.log('[Character] FrameGenerator loaded');
    } catch (err) {
      console.error('[Character] FrameGenerator load failed:', err);
    }
  }

  buildLayers() {
    const loader = new THREE.TextureLoader();

    // 阴影
    const shadowTex = createPlaceholderTexture((ctx, s) => drawShadow(ctx, s));
    this.layers.shadow = this.createSprite(shadowTex, 160, 40);
    this.layers.shadow.position.y = -180;
    this.layers.shadow.material.opacity = 0.5;

    // 角色主体
    this.layers.body = this.createPlaceholderSprite(200, 250);
    this.layers.body.position.y = -50;
    loader.load(liukanshanImg, (tex) => {
      this.applyTexture(this.layers.body, tex, 250);
    });

    // 画板（放在角色右侧）
    this.layers.canvasBoard = this.createPlaceholderSprite(150, 180);
    this.layers.canvasBoard.position.set(140, -20, 0);
    this.layers.canvasBoard.visible = false;
    loader.load(kanbanImg, (tex) => {
      this.applyTexture(this.layers.canvasBoard, tex, 180);
    });

    // 成品（与画板同位置）
    this.layers.finishedArt = this.createPlaceholderSprite(150, 180);
    this.layers.finishedArt.position.set(140, -20, 0);
    this.layers.finishedArt.visible = false;
    loader.load(kanbanChengpinImg, (tex) => {
      this.applyTexture(this.layers.finishedArt, tex, 180);
    });

    Object.values(this.layers).forEach((sprite) => {
      this.group.add(sprite);
    });
  }

  createPlaceholderSprite(width, height) {
    const material = new THREE.SpriteMaterial({
      transparent: true,
      opacity: 0,
      alphaTest: 0.01,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(width, height, 1);
    sprite.userData.baseScaleX = width;
    sprite.userData.baseScaleY = height;
    return sprite;
  }

  applyTexture(sprite, texture, targetHeight) {
    if (!sprite || !texture || !texture.image) return;
    const aspect = texture.image.width / texture.image.height;
    const w = targetHeight * aspect;
    const h = targetHeight;
    sprite.scale.set(w, h, 1);
    sprite.userData.baseScaleX = w;
    sprite.userData.baseScaleY = h;
    sprite.material.map = texture;
    sprite.material.opacity = sprite.visible ? 1 : 0;
    sprite.material.needsUpdate = true;
  }

  setPropVisibility(state) {
    const showBoard = state === 'waiting' || state === 'painting';
    const showArt = state === 'showing_art';
    this.transitionSprite(this.layers.canvasBoard, showBoard);
    this.transitionSprite(this.layers.finishedArt, showArt);
  }

  transitionSprite(sprite, targetVisible) {
    if (!sprite) return;

    // 停止之前的过渡
    this.stopSpriteTransition(sprite);

    // 如果是显示，先设置 visible
    if (targetVisible && !sprite.visible) {
      sprite.visible = true;
    }

    const targetOpacity = targetVisible ? 1 : 0;
    const targetScaleMult = targetVisible ? 1 : 0.7;
    const startOpacity = sprite.material.opacity;
    const startScaleMult = sprite.scale.x / sprite.userData.baseScaleX;
    const startTime = performance.now();
    const duration = 350;

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      const ease = t * (2 - t); // ease-out

      sprite.material.opacity = startOpacity + (targetOpacity - startOpacity) * ease;
      const scaleMult = startScaleMult + (targetScaleMult - startScaleMult) * ease;
      sprite.scale.set(
        sprite.userData.baseScaleX * scaleMult,
        sprite.userData.baseScaleY * scaleMult,
        1
      );

      if (t >= 1) {
        if (!targetVisible) {
          sprite.visible = false;
        }
        this.sceneManager.removeUpdateCallback(tick);
        sprite.userData.transitionTick = null;
      }
    };

    sprite.userData.transitionTick = tick;
    this.sceneManager.addUpdateCallback(tick);
  }

  stopSpriteTransition(sprite) {
    if (!sprite || !sprite.userData.transitionTick) return;
    this.sceneManager.removeUpdateCallback(sprite.userData.transitionTick);
    sprite.userData.transitionTick = null;
  }

  createSprite(texture, width, height) {
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.01,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(width, height, 1);
    return sprite;
  }

  setScale(scale) {
    this.currentScale = scale;
    this.group.scale.set(scale, scale, 1);
  }

  setGroupOffset(x, y) {
    this.group.position.set(x, y, 0);
  }

  getScale() {
    return this.currentScale;
  }

  getWorldBottom() {
    return this.layers.shadow.position.y - this.layers.shadow.scale.y / 2;
  }

  getWorldTop() {
    return this.layers.body.position.y + this.layers.body.scale.y / 2;
  }

  getWorldLeft() {
    return -this.layers.body.scale.x / 2;
  }

  getWorldRight() {
    return this.layers.body.scale.x / 2;
  }

  setExpression(type) {
    if (!this.isFrameGeneratorReady) return;

    let texture = null;
    switch (type) {
      case 'happy':
        texture = this.frameGenerator.generateHappyFrame();
        break;
      case 'sad':
        texture = this.frameGenerator.generateSadFrame();
        break;
      case 'surprise':
        texture = this.frameGenerator.generateSurpriseFrame();
        break;
      case 'love':
        texture = this.frameGenerator.generateLoveFrame();
        break;
      case 'thinking':
        texture = this.frameGenerator.generateToneFrame(0, 0.9, 0.95);
        break;
      default:
        texture = this.frameGenerator.getOriginalTexture();
        break;
    }

    if (texture) {
      this.setTexture(texture);
    }
  }

  setMouth(type) {
    if (!this.isFrameGeneratorReady) return;

    let texture = null;
    switch (type) {
      case 'open_big':
        texture = this.frameGenerator.generateTalkFrame(1);
        break;
      case 'open_mid':
        texture = this.frameGenerator.generateTalkFrame(0.6);
        break;
      case 'open_small':
        texture = this.frameGenerator.generateTalkFrame(0.3);
        break;
      case 'closed':
        texture = this.frameGenerator.generateTalkFrame(0);
        break;
      default:
        texture = this.frameGenerator.getOriginalTexture();
        break;
    }

    if (texture) {
      this.setTexture(texture);
    }
  }

  setTexture(texture) {
    if (this.layers.body && texture) {
      this.layers.body.material.map = texture;
      this.layers.body.material.needsUpdate = true;
    }
  }

  setHeadParallax(mouseX, mouseY) {
    // 3D特效不需要鼠标视差（已有粒子环绕）
  }

  setupIdleAnimations() {
    this.sceneManager.addUpdateCallback((delta, elapsed) => {
      this.breathPhase = elapsed;
      this.idlePhase = elapsed;

      const idleFloat = Math.sin(elapsed * 0.8) * 1.5;

      // body 浮动
      this.layers.body.position.y = -50 + idleFloat;

      // 2D 配件（画板、成品）持续浮动
      if (this.layers.canvasBoard) {
        this.layers.canvasBoard.position.y = -20 + idleFloat;
      }
      if (this.layers.finishedArt) {
        this.layers.finishedArt.position.y = -20 + idleFloat;
      }
    });
  }
}

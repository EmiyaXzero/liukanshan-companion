import * as THREE from 'three';

// 默认眼睛和嘴巴位置配置（基于 250px 高的角色）
const DEFAULT_PARTS_CONFIG = {
  // 眼睛区域（相对于图片中心）
  leftEye: { x: -22, y: 55, width: 28, height: 28 },
  rightEye: { x: 22, y: 55, width: 28, height: 28 },
  // 嘴巴区域
  mouth: { x: 0, y: 35, width: 24, height: 24 },
  // 鼻子区域
  nose: { x: 0, y: 48, width: 16, height: 16 },
};

export class FrameGenerator {
  constructor(imageUrl, partsConfig = DEFAULT_PARTS_CONFIG) {
    this.imageUrl = imageUrl;
    this.partsConfig = partsConfig;
    this.sourceImage = null;
    this.sourceCanvas = null;
    this.sourceCtx = null;
    this.isLoaded = false;
    this.textureCache = new Map();
  }

  async load() {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.sourceImage = img;
        this.sourceCanvas = document.createElement('canvas');
        this.sourceCanvas.width = img.width;
        this.sourceCanvas.height = img.height;
        this.sourceCtx = this.sourceCanvas.getContext('2d');
        this.sourceCtx.drawImage(img, 0, 0);
        this.isLoaded = true;
        resolve();
      };
      img.onerror = reject;
      img.src = this.imageUrl;
    });
  }

  // 生成眨眼帧
  generateBlinkFrame(closedRatio = 0) {
    if (!this.isLoaded) return null;
    const cacheKey = `blink_${closedRatio}`;
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = this.sourceCanvas.width;
    canvas.height = this.sourceCanvas.height;
    const ctx = canvas.getContext('2d');

    // 绘制原图
    ctx.drawImage(this.sourceImage, 0, 0);

    // 绘制眼皮遮罩
    const { leftEye, rightEye } = this.partsConfig;
    const eyelidHeight = leftEye.height * closedRatio;

    ctx.fillStyle = '#F5F5F5';
    // 左眼皮
    ctx.fillRect(
      leftEye.x - leftEye.width / 2,
      leftEye.y - leftEye.height / 2,
      leftEye.width,
      eyelidHeight
    );
    // 右眼皮
    ctx.fillRect(
      rightEye.x - rightEye.width / 2,
      rightEye.y - rightEye.height / 2,
      rightEye.width,
      eyelidHeight
    );

    // 眼皮边缘线
    ctx.strokeStyle = '#E0E0E0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftEye.x - leftEye.width / 2, leftEye.y - leftEye.height / 2 + eyelidHeight);
    ctx.lineTo(leftEye.x + leftEye.width / 2, leftEye.y - leftEye.height / 2 + eyelidHeight);
    ctx.moveTo(rightEye.x - rightEye.width / 2, rightEye.y - rightEye.height / 2 + eyelidHeight);
    ctx.lineTo(rightEye.x + rightEye.width / 2, rightEye.y - rightEye.height / 2 + eyelidHeight);
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 生成说话帧
  generateTalkFrame(mouthOpenRatio = 0) {
    if (!this.isLoaded) return null;
    const cacheKey = `talk_${mouthOpenRatio}`;
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = this.sourceCanvas.width;
    canvas.height = this.sourceCanvas.height;
    const ctx = canvas.getContext('2d');

    // 绘制原图
    ctx.drawImage(this.sourceImage, 0, 0);

    // 绘制张开的嘴巴
    const { mouth } = this.partsConfig;
    const mouthOpenHeight = mouth.height * mouthOpenRatio * 0.5;

    // 清除原嘴巴区域
    ctx.fillStyle = '#F5F5F5';
    ctx.fillRect(
      mouth.x - mouth.width / 2,
      mouth.y - mouth.height / 2,
      mouth.width,
      mouth.height
    );

    // 绘制张开的嘴巴
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.ellipse(
      mouth.x,
      mouth.y,
      mouth.width * 0.4,
      mouthOpenHeight,
      0, 0, Math.PI * 2
    );
    ctx.fill();

    // 舌头（如果嘴巴张开足够大）
    if (mouthOpenRatio > 0.5) {
      ctx.fillStyle = '#FF6B6B';
      ctx.beginPath();
      ctx.ellipse(
        mouth.x,
        mouth.y + mouthOpenHeight * 0.3,
        mouth.width * 0.25,
        mouthOpenHeight * 0.5,
        0, 0, Math.PI
      );
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 生成色调变换帧
  generateToneFrame(hueShift = 0, saturation = 1, brightness = 1) {
    if (!this.isLoaded) return null;
    const cacheKey = `tone_${hueShift}_${saturation}_${brightness}`;
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = this.sourceCanvas.width;
    canvas.height = this.sourceCanvas.height;
    const ctx = canvas.getContext('2d');

    // 应用滤镜
    ctx.filter = `hue-rotate(${hueShift}deg) saturate(${saturation}) brightness(${brightness})`;
    ctx.drawImage(this.sourceImage, 0, 0);
    ctx.filter = 'none';

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 生成开心帧（暖色调 + 腮红 + 星星）
  generateHappyFrame() {
    if (!this.isLoaded) return null;
    const cacheKey = 'happy';
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = this.sourceCanvas.width;
    canvas.height = this.sourceCanvas.height;
    const ctx = canvas.getContext('2d');

    // 暖色调（更明显）
    ctx.filter = 'hue-rotate(15deg) saturate(1.4) brightness(1.1)';
    ctx.drawImage(this.sourceImage, 0, 0);
    ctx.filter = 'none';

    // 添加腮红（更大更明显）
    ctx.fillStyle = 'rgba(255, 120, 120, 0.45)';
    const { leftEye, rightEye } = this.partsConfig;
    ctx.beginPath();
    ctx.ellipse(leftEye.x - 12, leftEye.y - 18, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rightEye.x + 12, rightEye.y - 18, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // 添加星星
    ctx.fillStyle = '#FFD700';
    const drawStar = (cx, cy, r) => {
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFD700';
        ctx.stroke();
      }
    };
    drawStar(leftEye.x - 30, leftEye.y + 30, 8);
    drawStar(rightEye.x + 35, rightEye.y + 25, 6);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 生成难过帧（冷色调 + 蓝灰色叠加）
  generateSadFrame() {
    if (!this.isLoaded) return null;
    const cacheKey = 'sad';
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = this.sourceCanvas.width;
    canvas.height = this.sourceCanvas.height;
    const ctx = canvas.getContext('2d');

    // 冷色调（更明显）
    ctx.filter = 'hue-rotate(-20deg) saturate(0.6) brightness(0.85)';
    ctx.drawImage(this.sourceImage, 0, 0);
    ctx.filter = 'none';

    // 蓝灰色叠加
    ctx.fillStyle = 'rgba(100, 120, 180, 0.12)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 眼睛区域加暗
    const { leftEye, rightEye } = this.partsConfig;
    ctx.fillStyle = 'rgba(80, 80, 120, 0.15)';
    ctx.beginPath();
    ctx.ellipse(leftEye.x, leftEye.y + 5, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rightEye.x, rightEye.y + 5, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 生成惊喜帧（亮度提高 + 黄色光晕）
  generateSurpriseFrame() {
    if (!this.isLoaded) return null;
    const cacheKey = 'surprise';
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = this.sourceCanvas.width;
    canvas.height = this.sourceCanvas.height;
    const ctx = canvas.getContext('2d');

    // 提高亮度和饱和度
    ctx.filter = 'brightness(1.15) saturate(1.3)';
    ctx.drawImage(this.sourceImage, 0, 0);
    ctx.filter = 'none';

    // 添加黄色光晕
    const gradient = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2 - 30,
      20,
      canvas.width / 2, canvas.height / 2 - 30,
      120
    );
    gradient.addColorStop(0, 'rgba(255, 255, 200, 0.2)');
    gradient.addColorStop(1, 'rgba(255, 255, 200, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 生成爱心帧（粉色色调 + 大腮红）
  generateLoveFrame() {
    if (!this.isLoaded) return null;
    const cacheKey = 'love';
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = this.sourceCanvas.width;
    canvas.height = this.sourceCanvas.height;
    const ctx = canvas.getContext('2d');

    // 粉色色调（更明显）
    ctx.filter = 'hue-rotate(335deg) saturate(1.5) brightness(1.08)';
    ctx.drawImage(this.sourceImage, 0, 0);
    ctx.filter = 'none';

    // 大腮红
    ctx.fillStyle = 'rgba(255, 140, 170, 0.5)';
    const { leftEye, rightEye } = this.partsConfig;
    ctx.beginPath();
    ctx.ellipse(leftEye.x - 12, leftEye.y - 15, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rightEye.x + 12, rightEye.y - 15, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 粉色光晕
    const gradient = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2 - 20,
      30,
      canvas.width / 2, canvas.height / 2 - 20,
      100
    );
    gradient.addColorStop(0, 'rgba(255, 200, 220, 0.15)');
    gradient.addColorStop(1, 'rgba(255, 200, 220, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 获取原始纹理
  getOriginalTexture() {
    if (!this.isLoaded) return null;
    const cacheKey = 'original';
    if (this.textureCache.has(cacheKey)) return this.textureCache.get(cacheKey);

    const texture = new THREE.CanvasTexture(this.sourceCanvas);
    texture.needsUpdate = true;
    this.textureCache.set(cacheKey, texture);
    return texture;
  }

  // 清除缓存
  clearCache() {
    this.textureCache.forEach((texture) => texture.dispose());
    this.textureCache.clear();
  }
}

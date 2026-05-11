export const STATES = {
  IDLE: 'idle',
  TALKING: 'talking',
  HAPPY: 'happy',
  SAD: 'sad',
  THINKING: 'thinking',
  SURPRISE: 'surprise',
  LOVE: 'love',
  SLEEPY: 'sleepy',
  WAITING: 'waiting',
  PAINTING: 'painting',
  SHOWING_ART: 'showing_art',
};

const STATE_PRIORITY = {
  talking: 5,
  sleepy: 4,
  happy: 3,
  sad: 3,
  thinking: 3,
  surprise: 3,
  love: 3,
  idle: 0,
};

export class AnimationManager {
  constructor(character) {
    this.character = character;
    this.currentState = STATES.IDLE;
    this.previousState = STATES.IDLE;
    this.mouthTimer = null;
    this.mouthOpen = false;
    this.mouthInterval = null;
    this.idleTimer = null;
    this.paintingAnim = null;
    this.isPaintingActive = false;
    this.showingArtAnim = null;
    this.isShowingArtActive = false;

    // 眨眼动画
    this.blinkTimer = null;
    this.isBlinking = false;

    // 启动眨眼动画
    this.startBlinkAnimation();
  }

  setState(state) {
    if (state === 'idle') {
      this.startIdleReturn();
      return;
    }

    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }

    const newState = state || STATES.IDLE;
    if (this.currentState !== newState) {
      this.previousState = this.currentState;
      this.currentState = newState;
    }

    // 同步状态到 3D 特效
    if (this.character.effects) {
      this.character.effects.setState(newState);
    }

    // 更新道具显隐
    if (this.character.setPropVisibility) {
      this.character.setPropVisibility(newState);
    }
    console.log('[AnimationManager] setState:', newState, 'previous:', this.previousState);

    if (newState === STATES.TALKING) {
      this.startMouthAnimation();
    } else {
      this.stopMouthAnimation();
    }

    if (newState === STATES.PAINTING) {
      this.startPaintingAnimation();
    } else {
      this.stopPaintingAnimation();
    }

    if (newState === STATES.SHOWING_ART) {
      this.startShowingArtAnimation();
    } else {
      this.stopShowingArtAnimation();
    }

    if (newState === STATES.IDLE || newState === STATES.WAITING) {
      this.character.setExpression('neutral');
      this.character.setMouth('smile');
      return;
    }

    this.character.setExpression(newState);

    if (newState === STATES.HAPPY) {
      this.character.setMouth('open_big');
    } else if (newState === STATES.SAD) {
      this.character.setMouth('closed');
    } else if (newState === STATES.SURPRISE) {
      this.character.setMouth('open_mid');
    } else if (newState === STATES.LOVE) {
      this.character.setMouth('smile');
    } else if (newState === STATES.THINKING || newState === STATES.PAINTING) {
      this.character.setMouth('closed');
    } else {
      this.character.setMouth('smile');
    }
  }

  startIdleReturn() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.currentState = STATES.IDLE;
    this.stopMouthAnimation();
    this.stopPaintingAnimation();
    this.stopShowingArtAnimation();
    this.stopBlinkAnimation();
    if (this.character.setPropVisibility) {
      this.character.setPropVisibility(STATES.IDLE);
    }
    this.character.setExpression('neutral');
    this.character.setMouth('smile');
    this.idleTimer = null;

    // 同步状态到 3D 特效
    if (this.character.effects) {
      this.character.effects.setState(STATES.IDLE);
    }

    // 重新启动眨眼动画
    this.startBlinkAnimation();
  }

  startMouthAnimation() {
    this.stopMouthAnimation();
    const mouthTypes = ['closed', 'open_small', 'open_mid', 'open_big', 'open_mid', 'open_small'];
    let idx = 0;

    this.mouthInterval = setInterval(() => {
      if (this.currentState !== STATES.TALKING) {
        this.stopMouthAnimation();
        return;
      }
      this.character.setMouth(mouthTypes[idx % mouthTypes.length]);
      idx++;
    }, 150);
  }

  stopMouthAnimation() {
    if (this.mouthInterval) {
      clearInterval(this.mouthInterval);
      this.mouthInterval = null;
    }
    this.character.setMouth('smile');
  }

  // 眨眼动画
  startBlinkAnimation() {
    const blink = async () => {
      if (this.isBlinking || !this.character.isFrameGeneratorReady) {
        this.scheduleNextBlink();
        return;
      }

      this.isBlinking = true;

      // 闭眼过程
      const closeSteps = [0.3, 0.6, 1, 0.6, 0.3, 0];
      for (const ratio of closeSteps) {
        const texture = this.character.frameGenerator.generateBlinkFrame(ratio);
        if (texture) {
          this.character.setTexture(texture);
        }
        await new Promise(r => setTimeout(r, 50));
      }

      this.isBlinking = false;
      this.scheduleNextBlink();
    };

    const scheduleNextBlink = () => {
      const interval = 2000 + Math.random() * 4000; // 2-6秒随机眨眼
      this.blinkTimer = setTimeout(blink, interval);
    };

    this.scheduleNextBlink = scheduleNextBlink;
    scheduleNextBlink();
  }

  stopBlinkAnimation() {
    if (this.blinkTimer) {
      clearTimeout(this.blinkTimer);
      this.blinkTimer = null;
    }
    this.isBlinking = false;
  }

  startPaintingAnimation() {
    this.stopPaintingAnimation();
    this.isPaintingActive = true;
    const startTime = performance.now() / 1000;

    this.paintingAnim = (delta, elapsed) => {
      if (!this.isPaintingActive) return;
      const sway = Math.sin((elapsed - startTime) * 4) * 3;
      this.character.layers.body.position.x = sway;
      if (this.character.layers.canvasBoard) {
        this.character.layers.canvasBoard.position.x = 140 + sway;
      }
    };
    this.character.sceneManager.addUpdateCallback(this.paintingAnim);
  }

  stopPaintingAnimation() {
    this.isPaintingActive = false;
    this.character.layers.body.position.x = 0;
    if (this.character.layers.canvasBoard) {
      this.character.layers.canvasBoard.position.x = 140;
    }
  }

  startShowingArtAnimation() {
    this.stopShowingArtAnimation();
    this.isShowingArtActive = true;
    const startTime = performance.now() / 1000;

    this.showingArtAnim = (delta, elapsed) => {
      if (!this.isShowingArtActive) return;
      const duration = 1.5;
      const t = Math.min((elapsed - startTime) / duration, 1);
      const bounce = Math.sin(t * Math.PI) * 0.15 + 1;
      const art = this.character.layers.finishedArt;
      if (art) {
        art.scale.set(
          art.userData.baseScaleX * bounce,
          art.userData.baseScaleY * bounce,
          1
        );
      }
    };
    this.character.sceneManager.addUpdateCallback(this.showingArtAnim);
  }

  stopShowingArtAnimation() {
    this.isShowingArtActive = false;
    const art = this.character.layers.finishedArt;
    if (art) {
      art.scale.set(art.userData.baseScaleX, art.userData.baseScaleY, 1);
    }
  }

  mapEmotion(emotion) {
    const map = {
      happy: STATES.HAPPY,
      sad: STATES.SAD,
      thinking: STATES.THINKING,
      surprise: STATES.SURPRISE,
      love: STATES.LOVE,
      neutral: STATES.IDLE,
    };
    return map[emotion] || STATES.IDLE;
  }
}

import * as THREE from 'three';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;

    this.scene = new THREE.Scene();

    const aspect = window.innerWidth / window.innerHeight;
    const frustumSize = 400;
    this.camera = new THREE.OrthographicCamera(
      (frustumSize * aspect) / -2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      frustumSize / -2,
      0.1,
      1000
    );
    this.camera.position.z = 100;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setClearColor(0x000000, 0);

    // 环境光（2D角色为主，3D特效辅助）
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    this.scene.add(ambientLight);

    this.updateCallbacks = [];
    this._lastTime = performance.now();
    this._elapsed = 0;

    window.addEventListener('resize', () => this.onResize());

    this.animate();
  }

  onResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;
    const frustumSize = 400;

    this.camera.left = (frustumSize * aspect) / -2;
    this.camera.right = (frustumSize * aspect) / 2;
    this.camera.top = frustumSize / 2;
    this.camera.bottom = frustumSize / -2;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  addUpdateCallback(callback) {
    this.updateCallbacks.push(callback);
  }

  removeUpdateCallback(callback) {
    const idx = this.updateCallbacks.indexOf(callback);
    if (idx !== -1) {
      this.updateCallbacks.splice(idx, 1);
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const now = performance.now();
    const delta = (now - this._lastTime) / 1000;
    this._lastTime = now;
    this._elapsed += delta;

    for (const cb of this.updateCallbacks) {
      cb(delta, this._elapsed);
    }

    this.renderer.render(this.scene, this.camera);
  }

  addToScene(object) {
    this.scene.add(object);
  }
}

import { SceneManager } from './scene/SceneManager.js';
import { Character } from './scene/Character.js';
import { AnimationManager } from './scene/AnimationManager.js';
import { ChatService } from './llm/ChatService.js';
import { ChatPanel } from './ui/ChatPanel.js';
import { IntentRouter } from './features/IntentRouter.js';
import './style.css';

const canvas = document.getElementById('lks-canvas');
const sceneManager = new SceneManager(canvas);
const character = new Character(sceneManager);
const animManager = new AnimationManager(character);
const chatService = new ChatService();

let chatPanel = null;
let intentRouter = null;

function isElectron() {
  return typeof window.electronAPI !== 'undefined';
}

function handleEmotionChange(state) {
  if (state === 'idle') {
    animManager.setState('idle');
  } else {
    animManager.setState(state);
  }
}

// 初始化意图路由
intentRouter = new IntentRouter(chatService, handleEmotionChange);

// 创建聊天面板，传入意图路由
chatPanel = new ChatPanel(chatService, handleEmotionChange, intentRouter);

chatPanel.onToggle = (isOpen) => {
  if (isOpen) {
    character.setGroupOffset(-180, 0);
    animManager.setState('waiting');
  } else {
    character.setGroupOffset(0, 0);
    animManager.setState('idle');
  }
};

let isDragging = false;
let didDrag = false;
let dragStartX = 0;
let dragStartY = 0;
let windowStartX = 0;
let windowStartY = 0;
let lastClickTime = 0;
let isInactivityTimer = null;

function resetInactivityTimer() {
  if (isInactivityTimer) clearTimeout(isInactivityTimer);
  isInactivityTimer = setTimeout(() => {
    if (!chatPanel.isOpen) {
      animManager.setState('sleepy');
      chatPanel.addMessage('ai', '嗷...你是不是忘了看山了？看山有点困了...💤');
    }
  }, 180000);
}

function isClickOnUI(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY);
  return el && el.closest && (el.closest('#chat-panel') || el.closest('.settings-overlay'));
}

let activeContextMenu = null;

function createContextMenu(x, y) {
  removeContextMenu();
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.innerHTML = `
    <div class="context-menu-item" data-action="chat">💬 打开聊天</div>
    <div class="context-menu-item" data-action="hide">👻 隐藏</div>
    <div class="context-menu-sep"></div>
    <div class="context-menu-item context-menu-danger" data-action="quit">🚪 退出</div>
  `;
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  document.body.appendChild(menu);
  activeContextMenu = menu;

  menu.addEventListener('click', (e) => {
    const item = e.target.nodeType === 3 ? e.target.parentElement : e.target;
    const action = item.closest('.context-menu-item')?.dataset.action;
    if (!action) return;
    removeContextMenu();
    if (action === 'chat') {
      chatPanel.show();
      character.setGroupOffset(-180, 0);
    } else if (action === 'hide') {
      if (isElectron()) window.electronAPI.minimizeWindow();
    } else if (action === 'quit') {
      if (isElectron()) window.electronAPI.quitApp();
      else window.close();
    }
  });
}

function removeContextMenu() {
  if (activeContextMenu) {
    activeContextMenu.remove();
    activeContextMenu = null;
  }
}

document.addEventListener('click', () => removeContextMenu());

canvas.addEventListener('mousedown', async (e) => {
  resetInactivityTimer();
  didDrag = false;

  const now = Date.now();
  if (now - lastClickTime < 300) {
    lastClickTime = 0;
    return;
  }
  lastClickTime = now;

  isDragging = true;
  dragStartX = e.screenX;
  dragStartY = e.screenY;

  if (isElectron()) {
    const pos = await window.electronAPI.getWindowPosition();
    windowStartX = pos[0];
    windowStartY = pos[1];
  }
});

canvas.addEventListener('dblclick', (e) => {
  onDoubleClick(e);
});

function onDoubleClick(e) {
  const effectEl = document.createElement('div');
  effectEl.textContent = '✨';
  effectEl.style.cssText = `
    position: fixed;
    left: ${e.clientX - 10}px;
    top: ${e.clientY - 30}px;
    font-size: 24px;
    pointer-events: none;
    transition: all 1s ease-out;
    z-index: 9999;
  `;
  document.body.appendChild(effectEl);
  requestAnimationFrame(() => {
    effectEl.style.transform = 'translateY(-40px) scale(1.5)';
    effectEl.style.opacity = '0';
  });
  setTimeout(() => effectEl.remove(), 1000);

  animManager.setState('happy');
  setTimeout(() => animManager.setState('idle'), 2000);
}

window.addEventListener('mousemove', (e) => {
  if (isDragging) {
    const dx = e.screenX - dragStartX;
    const dy = e.screenY - dragStartY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      didDrag = true;
    }
    if (isElectron() && windowStartX !== undefined) {
      window.electronAPI.setWindowPosition(windowStartX + dx, windowStartY + dy);
    }
  }

  if (isElectron()) {
    if (chatPanel.isOpen) {
      window.electronAPI.setIgnoreMouseEvents(false);
    } else {
      const canvasRect = canvas.getBoundingClientRect();
      const localX = e.clientX - canvasRect.left;
      const localY = e.clientY - canvasRect.top;

      const scale = character.getScale();
      const worldTop = character.getWorldTop();
      const worldBottom = character.getWorldBottom();
      const worldLeft = character.getWorldLeft();
      const worldRight = character.getWorldRight();

      const cx = canvasRect.width / 2;
      const cy = canvasRect.height / 2;

      const charBounds = {
        left: cx + worldLeft * scale,
        right: cx + worldRight * scale,
        top: cy - worldTop * scale,
        bottom: cy - worldBottom * scale,
      };

      const isOverCharacter =
        localX >= charBounds.left &&
        localX <= charBounds.right &&
        localY >= charBounds.top &&
        localY <= charBounds.bottom;

      window.electronAPI.setIgnoreMouseEvents(!isOverCharacter, { forward: true });
    }
  }

  character.setHeadParallax(e.clientX, e.clientY);
});

window.addEventListener('mouseup', () => {
  if (isDragging && didDrag && chatPanel.isOpen) {
    chatPanel.hide();
  }
  isDragging = false;
});

canvas.addEventListener('click', (e) => {
  if (didDrag) {
    didDrag = false;
    return;
  }

  if (chatPanel.isOpen) {
    if (isClickOnUI(e)) return;
    chatPanel.hide();
  } else {
    chatPanel.show();
  }
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  createContextMenu(e.clientX, e.clientY);
});

window.addEventListener('wheel', (e) => {
  if (chatPanel.isOpen && isClickOnUI(e)) return;
  e.preventDefault();
  const scaleDelta = e.deltaY > 0 ? -0.1 : 0.1;
  const currentScale = character.getScale();
  const newScale = Math.max(0.3, Math.min(2.5, currentScale + scaleDelta));
  character.setScale(newScale);
}, { passive: false });

const statusEl = document.createElement('div');
statusEl.textContent = '🦊 刘看山来了～';
statusEl.style.cssText = `
  position: fixed;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 102, 255, 0.85);
  color: white;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 13px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  pointer-events: none;
  opacity: 1;
  transition: opacity 2s ease-in-out;
  z-index: 9999;
`;
document.body.appendChild(statusEl);
setTimeout(() => {
  statusEl.style.opacity = '0';
  setTimeout(() => statusEl.remove(), 2000);
}, 3000);

resetInactivityTimer();

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && chatPanel.isOpen) {
    chatPanel.hide();
  }
});

console.log('刘看山桌面伴侣启动成功 ✨');

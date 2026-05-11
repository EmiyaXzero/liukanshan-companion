import { QuickMenu } from './QuickMenu.js';
import { zhihuAPI } from '../api/ZhihuAPI.js';

export class ChatPanel {
  constructor(chatService, onEmotionChange, intentRouter = null) {
    this.chatService = chatService;
    this.onEmotionChange = onEmotionChange;
    this.intentRouter = intentRouter;
    this.zhihuAPI = zhihuAPI;
    this.onToggle = null;
    this.isOpen = false;
    this.isGenerating = false;
    this.container = null;
    this.messagesEl = null;
    this.inputEl = null;
    this.sendBtn = null;
    this.typewriterTimer = null;
    this.quickMenu = null;
    this.build();
  }

  build() {
    this.container = document.createElement('div');
    this.container.id = 'chat-panel';
    this.container.innerHTML = `
      <div class="chat-header">
        <span class="chat-title">🦊 刘看山</span>
        <div class="chat-header-actions">
          <button class="chat-settings-btn" title="设置">⚙</button>
          <button class="chat-close-btn" title="收起">✕</button>
        </div>
      </div>
      <div class="chat-messages"></div>
      <div class="chat-input-area">
        <div class="chat-quick-menu"></div>
        <div class="chat-input-row">
          <input type="text" class="chat-input" placeholder="和刘看山聊聊～（输入 / 查看快捷指令）" autocomplete="off" />
          <button class="chat-send-btn" title="发送">➤</button>
        </div>
      </div>
    `;
    document.body.appendChild(this.container);

    // 初始化快捷菜单
    const quickMenuContainer = this.container.querySelector('.chat-quick-menu');
    this.quickMenu = new QuickMenu((cmd) => this.handleQuickCommand(cmd));
    this.quickMenu.mount(quickMenuContainer);

    this.messagesEl = this.container.querySelector('.chat-messages');
    this.inputEl = this.container.querySelector('.chat-input');
    this.sendBtn = this.container.querySelector('.chat-send-btn');
    const closeBtn = this.container.querySelector('.chat-close-btn');
    const settingsBtn = this.container.querySelector('.chat-settings-btn');

    this.sendBtn.addEventListener('click', () => this.handleSend());
    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleSend();
      }
    });
    closeBtn.addEventListener('click', () => this.toggle());
    settingsBtn.addEventListener('click', () => this.showSettings());

    const header = this.container.querySelector('.chat-header');
    let dragStartX = 0, dragStartY = 0, winStartX = 0, winStartY = 0, headerDragging = false;
    header.addEventListener('mousedown', async (e) => {
      if (e.target.closest('button')) return;
      headerDragging = true;
      dragStartX = e.screenX;
      dragStartY = e.screenY;
      if (window.electronAPI?.getWindowPosition) {
        const pos = await window.electronAPI.getWindowPosition();
        winStartX = pos[0];
        winStartY = pos[1];
      }
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!headerDragging) return;
      const dx = e.screenX - dragStartX;
      const dy = e.screenY - dragStartY;
      if (window.electronAPI?.setWindowPosition) {
        window.electronAPI.setWindowPosition(winStartX + dx, winStartY + dy);
      }
    });
    window.addEventListener('mouseup', () => { headerDragging = false; });

    this.addMessage('ai', '嗷！你好呀～我是刘看山！有什么想聊的吗？');
    this.hide();
  }

  toggle() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.show();
    } else {
      this.hide();
    }
  }

  show() {
    this.container.classList.add('visible');
    this.isOpen = true;
    if (this.onToggle) this.onToggle(true);
    if (window.electronAPI?.resizeWindow) {
      window.electronAPI.resizeWindow(760, 500);
    }
    setTimeout(() => this.inputEl.focus(), 300);
  }

  hide() {
    this.container.classList.remove('visible');
    this.isOpen = false;
    if (this.onToggle) this.onToggle(false);
    if (window.electronAPI?.resizeWindow) {
      window.electronAPI.resizeWindow(400, 500);
    }
  }

  addMessage(role, text) {
    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg chat-msg-${role}`;
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble';
    bubble.textContent = text;
    msgEl.appendChild(bubble);
    this.messagesEl.appendChild(msgEl);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  addHTMLMessage(role, html) {
    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg chat-msg-${role}`;
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble chat-bubble-html';
    bubble.innerHTML = html;

    // 用事件委托处理链接点击
    bubble.addEventListener('click', (e) => {
      const link = e.target.closest('a[target="_blank"]');
      if (link) {
        e.preventDefault();
        e.stopPropagation();
        const url = link.href;
        if (url) {
          if (window.electronAPI?.openExternal) {
            window.electronAPI.openExternal(url);
          } else {
            window.open(url, '_blank');
          }
        }
      }
    });

    msgEl.appendChild(bubble);
    this.messagesEl.appendChild(msgEl);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  async handleSend() {
    const text = this.inputEl.value.trim();
    if (!text || this.isGenerating) return;

    this.inputEl.value = '';
    this.addMessage('user', text);
    this.isGenerating = true;
    this.sendBtn.disabled = true;
    this.inputEl.disabled = true;

    try {
      let result = null;

      // 先尝试意图路由
      if (this.intentRouter) {
        result = await this.intentRouter.route(text);
      }

      // 如果意图路由没有处理，使用默认聊天
      if (!result) {
        this.onEmotionChange('waiting');
        setTimeout(() => this.onEmotionChange('painting'), 300);

        const paintStartTime = Date.now();
        result = await this.chatService.sendMessage(text);
        const paintElapsed = Date.now() - paintStartTime;
        const minPaintTime = 1500;
        if (paintElapsed < minPaintTime) {
          await new Promise((r) => setTimeout(r, minPaintTime - paintElapsed));
        }
      }

      this.onEmotionChange('showing_art');

      // 根据结果类型选择渲染方式
      if (result.html) {
        this.addHTMLMessage('ai', result.html);
      } else {
        await this.typewriterEffect(result.text);
      }

      // 回答完成后根据返回的情绪状态切换表情
      if (result.emotion) {
        this.onEmotionChange(result.emotion);
      }
      // 延迟后恢复空闲状态
      setTimeout(() => this.onEmotionChange('idle'), 4000);
    } catch (err) {
      console.error('[ChatPanel] handleSend error:', err);
      this.addMessage('ai', '嗷...看山好像走神了，没听清你说什么，能再说一遍吗？');
      this.onEmotionChange(this.isOpen ? 'waiting' : 'idle');
    } finally {
      this.isGenerating = false;
      this.sendBtn.disabled = false;
      this.inputEl.disabled = false;
    }
  }

  // 处理快捷指令
  async handleQuickCommand(cmd) {
    this.inputEl.value = cmd;
    await this.handleSend();
  }

  async typewriterEffect(text, speed = 30) {
    const msgEl = document.createElement('div');
    msgEl.className = 'chat-msg chat-msg-ai';
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble';
    msgEl.appendChild(bubble);
    this.messagesEl.appendChild(msgEl);

    return new Promise((resolve) => {
      let i = 0;
      this.typewriterTimer = setInterval(() => {
        if (i < text.length) {
          bubble.textContent += text[i];
          this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
          i++;
        } else {
          clearInterval(this.typewriterTimer);
          this.typewriterTimer = null;
          resolve();
        }
      }, speed);
    });
  }

  showSettings() {
    const config = this.chatService.getConfig();
    const zhihuConfig = this.zhihuAPI.getConfig();
    
    // 检测配置状态
    const isLLMConfigured = !!config.apiKey;
    const isZhihuConfigured = !!zhihuConfig.accessSecret;
    
    const overlay = document.createElement('div');
    overlay.className = 'settings-overlay';
    overlay.innerHTML = `
      <div class="settings-panel">
        <div class="settings-title">⚙ 设置</div>

        ${!isLLMConfigured ? `
        <div class="settings-guide">
          <div class="settings-guide-icon">🤖</div>
          <div class="settings-guide-title">配置大模型，让看山变聪明！</div>
          <div class="settings-guide-text">
            刘看山现在使用基础回复模式，配置大模型 API 后可以：<br>
            ✅ 智能回答各种问题<br>
            ✅ 理解上下文，连续对话<br>
            ✅ 根据你的情绪调整表情<br><br>
            <strong>推荐服务：</strong><br>
            • DeepSeek: https://platform.deepseek.com<br>
            • 通义千问: https://dashscope.aliyun.com<br>
            • Ollama (本地): http://localhost:11434
          </div>
        </div>
        ` : ''}

        <div class="settings-section">
          <div class="settings-section-title">🤖 LLM 设置 ${isLLMConfigured ? '✅' : ''}</div>
          <label class="settings-label">
            API 地址
            <input type="text" class="settings-input" id="s-apiUrl" value="${config.apiUrl}" placeholder="https://api.deepseek.com/v1/chat/completions" />
          </label>
          <label class="settings-label">
            API Key
            <input type="password" class="settings-input" id="s-apiKey" value="${config.apiKey}" placeholder="sk-..." />
          </label>
          <label class="settings-label">
            模型
            <input type="text" class="settings-input" id="s-model" value="${config.model}" placeholder="deepseek-chat" />
          </label>
          <div class="settings-hint">
            ${isLLMConfigured ? '✅ 已配置，将使用大模型智能回复' : '⚠️ 未配置，使用基础回复模式'}
          </div>
        </div>

        ${!isZhihuConfigured ? `
        <div class="settings-guide">
          <div class="settings-guide-icon">🔍</div>
          <div class="settings-guide-title">配置知乎 API，获取真实热榜！</div>
          <div class="settings-guide-text">
            看山现在使用的是模拟数据，配置知乎 API 后可以：<br>
            ✅ 查看实时知乎热榜<br>
            ✅ 搜索真实知乎内容<br>
            ✅ 基于真实数据与你互动<br><br>
            <strong>获取方式：</strong><br>
            1. 访问 https://developer.zhihu.com<br>
            2. 注册并创建应用<br>
            3. 复制 Access Secret 粘贴到这里
          </div>
        </div>
        ` : ''}

        <div class="settings-section">
          <div class="settings-section-title">🔍 知乎 API 设置 ${isZhihuConfigured ? '✅' : ''}</div>
          <label class="settings-label">
            ZHIHU_ACCESS_SECRET
            <input type="password" class="settings-input" id="s-zhihuSecret" value="${zhihuConfig.accessSecret}" placeholder="知乎开放平台 Access Secret" />
          </label>
          <label class="settings-label">
            API 基础地址（可选）
            <input type="text" class="settings-input" id="s-zhihuBaseUrl" value="${zhihuConfig.baseUrl || 'https://developer.zhihu.com'}" placeholder="https://developer.zhihu.com" />
          </label>
          <div class="settings-hint">
            ${isZhihuConfigured ? '✅ 已配置，将使用真实知乎 API' : '⚠️ 未配置，使用 Mock 模拟数据'}
          </div>
        </div>

        <div class="settings-actions">
          <button class="settings-cancel-btn">取消</button>
          <button class="settings-save-btn">保存</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('.settings-cancel-btn').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
    overlay.querySelector('.settings-save-btn').addEventListener('click', () => {
      // 保存 LLM 设置
      const newApiKey = overlay.querySelector('#s-apiKey').value;
      this.chatService.saveConfig({
        apiUrl: overlay.querySelector('#s-apiUrl').value,
        apiKey: newApiKey,
        model: overlay.querySelector('#s-model').value,
      });

      // 保存知乎 API 设置
      const zhihuSecret = overlay.querySelector('#s-zhihuSecret').value;
      const zhihuBaseUrl = overlay.querySelector('#s-zhihuBaseUrl').value;
      this.zhihuAPI.saveConfig({
        accessSecret: zhihuSecret,
        baseUrl: zhihuBaseUrl || 'https://developer.zhihu.com',
        useMock: !zhihuSecret
      });

      overlay.remove();
      
      // 根据配置结果显示不同的提示
      if (newApiKey && zhihuSecret) {
        this.addMessage('ai', '嗷！太棒了！大模型和知乎 API 都配置好啦～看山现在可以展示全部功能了！🎉');
      } else if (newApiKey) {
        this.addMessage('ai', '嗷！大模型 API 配置好啦～看山变聪明了！再去配置知乎 API 就能看真实热榜咯～');
      } else if (zhihuSecret) {
        this.addMessage('ai', '嗷！知乎 API 配置好啦～现在可以看到真实热榜了！再去配置大模型看山就能更聪明地回答你！');
      } else {
        this.addMessage('ai', '嗷～设置保存好啦！配置大模型或知乎 API 可以解锁更多功能哦～');
      }
    });
  }
}

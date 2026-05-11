export class QuickMenu {
  constructor(onCommand) {
    this.onCommand = onCommand;
    this.container = null;
    this.build();
  }

  build() {
    this.container = document.createElement('div');
    this.container.id = 'quick-menu';
    this.container.innerHTML = `
      <div class="quick-menu-items">
        <button class="quick-btn" data-cmd="/热榜" title="获取今日知乎热榜">
          <span class="quick-icon">📰</span>
          <span class="quick-label">热榜</span>
        </button>
        <button class="quick-btn" data-cmd="/推荐" title="推荐盐选小说">
          <span class="quick-icon">📚</span>
          <span class="quick-label">盐选</span>
        </button>
        <button class="quick-btn" data-cmd="/创作" title="创作助手">
          <span class="quick-icon">✍️</span>
          <span class="quick-label">创作</span>
        </button>
        <button class="quick-btn" data-cmd="/学习" title="学习伴侣">
          <span class="quick-icon">📖</span>
          <span class="quick-label">学习</span>
        </button>
        <button class="quick-btn" data-cmd="/心情" title="查看刘看山心情">
          <span class="quick-icon">🦊</span>
          <span class="quick-label">心情</span>
        </button>
        <button class="quick-btn quick-btn-refresh" data-cmd="/刷新" title="清除缓存，获取最新数据">
          <span class="quick-icon">🔄</span>
          <span class="quick-label">刷新</span>
        </button>
      </div>
    `;

    // 绑定事件
    this.container.querySelectorAll('.quick-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cmd = btn.dataset.cmd;
        if (this.onCommand) {
          this.onCommand(cmd);
        }
      });
    });
  }

  mount(parent) {
    parent.insertBefore(this.container, parent.firstChild);
  }

  show() {
    if (this.container) this.container.style.display = 'flex';
  }

  hide() {
    if (this.container) this.container.style.display = 'none';
  }
}

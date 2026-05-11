import { zhihuAPI } from '../api/ZhihuAPI.js';

export class NovelReader {
  constructor(chatService, onEmotionChange) {
    this.chatService = chatService;
    this.onEmotionChange = onEmotionChange;
    this.currentNovel = null;
    this.currentChapter = null;
    this.readingMode = false;
  }

  // 推荐小说
  async recommend(emotion = 'neutral') {
    const novels = await zhihuAPI.getRecommendedNovels(emotion);
    return { html: this._formatRecommendationHTML(novels), emotion: 'happy' };
  }

  // 获取小说列表
  async listNovels(category = null) {
    const novels = await zhihuAPI.getNovels(category);
    return { html: this._formatNovelListHTML(novels), emotion: 'neutral' };
  }

  // 开始阅读小说
  async startReading(novelId) {
    const novel = await zhihuAPI.getNovel(novelId);
    if (!novel) {
      return { text: '嗷...看山没找到这本小说呢，换一本试试？', emotion: 'neutral' };
    }

    this.currentNovel = novel;
    this.currentChapter = novel.chapters[0];
    this.readingMode = true;

    return {
      text: this._formatNovelIntro(novel),
      emotion: 'happy',
      novel: novel
    };
  }

  // 读取下一章
  async nextChapter() {
    if (!this.currentNovel || !this.currentChapter) {
      return { text: '嗷，看山不知道你在读什么呢～先选一本小说吧？', emotion: 'neutral' };
    }

    const currentIndex = this.currentNovel.chapters.findIndex(c => c.id === this.currentChapter.id);
    if (currentIndex >= this.currentNovel.chapters.length - 1) {
      return { text: '嗷！这本小说看山已经陪你读完啦～要不要换一本？', emotion: 'happy' };
    }

    this.currentChapter = this.currentNovel.chapters[currentIndex + 1];
    return {
      text: this._formatChapter(this.currentChapter),
      emotion: 'neutral',
      chapter: this.currentChapter
    };
  }

  // 获取当前章节的吐槽/解读
  getAnnotations() {
    if (!this.currentChapter) return [];
    return this.currentChapter.annotations || [];
  }

  // 退出阅读模式
  exitReading() {
    this.currentNovel = null;
    this.currentChapter = null;
    this.readingMode = false;
    return { text: '嗷，好的～退出阅读模式了，想聊点别的吗？', emotion: 'neutral' };
  }

  // 格式化推荐结果（HTML）
  _formatRecommendationHTML(novels) {
    let html = `<div class="novel-container">`;
    html += `<div class="novel-header">嗷！看山根据你的心情给你推荐几本好故事～</div>`;
    html += `<div class="novel-items">`;

    novels.forEach((novel, index) => {
      html += `<div class="novel-item">`;
      html += `<div class="novel-item-header">`;
      html += `<span class="novel-index">${index + 1}</span>`;
      html += `<span class="novel-title">《${this._escapeHTML(novel.title)}》</span>`;
      html += `<span class="novel-rating">⭐ ${novel.rating}</span>`;
      html += `</div>`;
      html += `<div class="novel-meta">`;
      html += `<span>📝 ${this._escapeHTML(novel.author)}</span>`;
      html += `<span>📂 ${this._escapeHTML(novel.category)}</span>`;
      html += `</div>`;
      html += `<div class="novel-desc">${this._escapeHTML(novel.description)}</div>`;
      html += `<div class="novel-tags">`;
      novel.tags.forEach(tag => {
        html += `<span class="novel-tag">${this._escapeHTML(tag)}</span>`;
      });
      html += `</div>`;
      html += `</div>`;
    });

    html += `</div>`;
    html += `<div class="novel-footer">想读哪本？告诉看山书名就好～</div>`;
    html += `</div>`;
    return html;
  }

  // 格式化小说列表（HTML）
  _formatNovelListHTML(novels) {
    let html = `<div class="novel-container">`;
    html += `<div class="novel-header">嗷！这是盐选小说库，看看有没有感兴趣的～</div>`;
    html += `<div class="novel-items">`;

    novels.forEach((novel, index) => {
      html += `<div class="novel-item">`;
      html += `<div class="novel-item-header">`;
      html += `<span class="novel-index">${index + 1}</span>`;
      html += `<span class="novel-title">《${this._escapeHTML(novel.title)}》</span>`;
      html += `<span class="novel-author">${this._escapeHTML(novel.author)}</span>`;
      html += `</div>`;
      html += `<div class="novel-desc">${this._escapeHTML(novel.description)}</div>`;
      html += `</div>`;
    });

    html += `</div>`;
    html += `<div class="novel-footer">想读哪本？告诉看山书名就好～</div>`;
    html += `</div>`;
    return html;
  }

  _escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // 格式化推荐结果（纯文本，备用）
  _formatRecommendation(novels) {
    const lines = ['嗷！看山根据你的心情给你推荐几本好故事～', ''];

    novels.forEach((novel, index) => {
      lines.push(`📖 ${index + 1}.《${novel.title}》`);
      lines.push(`   作者：${novel.author} | 分类：${novel.category} | 评分：${novel.rating}`);
      lines.push(`   ${novel.description}`);
      lines.push(`   标签：${novel.tags.join('、')}`);
      lines.push('');
    });

    lines.push('想读哪本？告诉看山书名就好～');

    return lines.join('\n');
  }

  // 格式化小说列表
  _formatNovelList(novels) {
    const lines = ['嗷！这是盐选小说库，看看有没有感兴趣的～', ''];

    novels.forEach((novel, index) => {
      lines.push(`${index + 1}.《${novel.title}》- ${novel.author}`);
      lines.push(`   ${novel.description}`);
    });

    lines.push('');
    lines.push('想读哪本？告诉看山书名就好～');

    return lines.join('\n');
  }

  // 格式化小说介绍
  _formatNovelIntro(novel) {
    const lines = [
      `嗷！《${novel.title}》是一本很棒的小说呢！`,
      '',
      `📝 作者：${novel.author}`,
      `📂 分类：${novel.category}`,
      `⭐ 评分：${novel.rating}`,
      `📋 简介：${novel.description}`,
      '',
      `一共有 ${novel.chapters.length} 章，看山陪你一起读～`,
      '',
      '准备好了吗？看山开始念第一章了嗷～'
    ];

    return lines.join('\n');
  }

  // 格式化章节内容
  _formatChapter(chapter) {
    const lines = [
      `📖 ${chapter.title}`,
      '',
      chapter.content,
      ''
    ];

    // 添加刘看山的吐槽
    if (chapter.annotations && chapter.annotations.length > 0) {
      lines.push('---');
      lines.push('🦊 看山的吐槽：');
      chapter.annotations.forEach(annotation => {
        lines.push(`💬 ${annotation.text}`);
      });
    }

    return lines.join('\n');
  }
}

import { HotList } from '../features/HotList.js';
import { NovelReader } from '../features/NovelReader.js';
import { CreativeWriter } from '../features/CreativeWriter.js';

// 意图类型
export const INTENTS = {
  HOT_LIST: 'hotList',
  NOVEL_RECOMMEND: 'novelRecommend',
  NOVEL_READ: 'novelRead',
  NOVEL_NEXT: 'novelNext',
  NOVEL_EXIT: 'novelExit',
  CREATIVE: 'creative',
  CREATIVE_EXPAND: 'creativeExpand',
  LEARNING: 'learning',
  MOOD: 'mood',
  REFRESH: 'refresh',
  CHAT: 'chat'
};

// 快捷指令映射
const COMMAND_MAP = {
  '/热榜': INTENTS.HOT_LIST,
  '/推荐': INTENTS.NOVEL_RECOMMEND,
  '/创作': INTENTS.CREATIVE,
  '/学习': INTENTS.LEARNING,
  '/心情': INTENTS.MOOD,
  '/下一章': INTENTS.NOVEL_NEXT,
  '/退出阅读': INTENTS.NOVEL_EXIT,
  '/刷新': INTENTS.REFRESH
};

// 自然语言意图识别
const INTENT_PATTERNS = {
  [INTENTS.HOT_LIST]: /热榜|热点|今天.*什么|新闻|发生.*什么/,
  [INTENTS.NOVEL_RECOMMEND]: /推荐.*小说|小说.*推荐|盐选|看.*故事|有什么.*小说|想看.*小说/,
  [INTENTS.NOVEL_READ]: /读|看|开始.*阅读|我要.*看/,
  [INTENTS.NOVEL_NEXT]: /下一章|继续|下一节|然后呢/,
  [INTENTS.NOVEL_EXIT]: /退出|不看了|结束.*阅读/,
  [INTENTS.CREATIVE]: /创作|写.*故事|帮我写|大纲|编.*故事/,
  [INTENTS.CREATIVE_EXPAND]: /扩写|展开|详细.*写|继续.*写/,
  [INTENTS.LEARNING]: /学习|课程|知识|复习|教.*我/,
  [INTENTS.MOOD]: /心情|状态|怎么样|你好/
};

export class IntentRouter {
  constructor(chatService, onEmotionChange) {
    this.chatService = chatService;
    this.onEmotionChange = onEmotionChange;

    // 初始化功能模块
    this.hotList = new HotList(chatService, onEmotionChange);
    this.novelReader = new NovelReader(chatService, onEmotionChange);
    this.creativeWriter = new CreativeWriter(chatService, onEmotionChange);

    // 当前模式
    this.currentMode = null; // 'reading' | 'creative' | null
    this.currentContext = {};
  }

  // 检测意图
  detectIntent(text) {
    const trimmed = text.trim();

    // 检查快捷指令
    if (COMMAND_MAP[trimmed]) {
      return COMMAND_MAP[trimmed];
    }

    // 检查自然语言
    for (const [intent, pattern] of Object.entries(INTENT_PATTERNS)) {
      if (pattern.test(trimmed)) {
        return intent;
      }
    }

    // 如果在阅读模式，默认为下一章
    if (this.currentMode === 'reading') {
      return INTENTS.NOVEL_NEXT;
    }

    return INTENTS.CHAT;
  }

  // 路由请求
  async route(text) {
    const intent = this.detectIntent(text);

    switch (intent) {
      case INTENTS.HOT_LIST:
        return await this.handleHotList();

      case INTENTS.NOVEL_RECOMMEND:
        return await this.handleNovelRecommend();

      case INTENTS.NOVEL_READ:
        return await this.handleNovelRead(text);

      case INTENTS.NOVEL_NEXT:
        return await this.handleNovelNext();

      case INTENTS.NOVEL_EXIT:
        return await this.handleNovelExit();

      case INTENTS.CREATIVE:
        return await this.handleCreative(text);

      case INTENTS.CREATIVE_EXPAND:
        return await this.handleCreativeExpand(text);

      case INTENTS.LEARNING:
        return await this.handleLearning();

      case INTENTS.MOOD:
        return await this.handleMoodWithConfig(text);

      case INTENTS.REFRESH:
        return await this.handleRefresh();

      case INTENTS.CHAT:
      default:
        return null; // 返回 null 表示使用默认聊天
    }
  }

  // 处理热榜
  async handleHotList() {
    this.onEmotionChange('waiting');
    const result = await this.hotList.broadcast();
    this.onEmotionChange(result.emotion);
    return result;
  }

  // 处理小说推荐
  async handleNovelRecommend() {
    this.onEmotionChange('thinking');
    const result = await this.novelReader.recommend('neutral');
    this.onEmotionChange(result.emotion || 'happy');
    return result;
  }

  // 处理开始阅读
  async handleNovelRead(text) {
    // 尝试从文本中提取小说名
    const novels = await this.novelReader.listNovels();
    let targetNovel = null;

    // 简单匹配：检查文本中是否包含小说名
    for (const novel of novels) {
      if (text.includes(novel.title) || text.includes(novel.id.toString())) {
        targetNovel = novel;
        break;
      }
    }

    // 如果没有匹配到，推荐第一本
    if (!targetNovel) {
      const allNovels = await this.novelReader.listNovels();
      if (allNovels.length > 0) {
        targetNovel = allNovels[0];
      }
    }

    if (targetNovel) {
      this.currentMode = 'reading';
      this.currentContext = { novelId: targetNovel.id };
      const result = await this.novelReader.startReading(targetNovel.id);
      this.onEmotionChange(result.emotion);
      return result;
    }

    return { text: '嗷...看山没找到这本小说呢，换一本试试？', emotion: 'neutral' };
  }

  // 处理下一章
  async handleNovelNext() {
    if (this.currentMode !== 'reading') {
      return null;
    }

    const result = await this.novelReader.nextChapter();
    this.onEmotionChange(result.emotion);

    // 如果读完了，退出阅读模式
    if (result.text.includes('读完')) {
      this.currentMode = null;
      this.currentContext = {};
    }

    return result;
  }

  // 处理退出阅读
  async handleNovelExit() {
    if (this.currentMode !== 'reading') {
      return null;
    }

    const result = this.novelReader.exitReading();
    this.currentMode = null;
    this.currentContext = {};
    this.onEmotionChange(result.emotion);
    return result;
  }

  // 处理创作
  async handleCreative(text) {
    // 尝试提取题材
    const genres = this.creativeWriter.getGenres();
    let targetGenre = null;

    for (const genre of genres) {
      if (text.includes(genre.name) || text.includes(genre.id)) {
        targetGenre = genre;
        break;
      }
    }

    // 如果没有匹配到，让用户选择
    if (!targetGenre) {
      const genreList = genres.map(g => `${g.emoji} ${g.name} - ${g.description}`).join('\n');
      return {
        text: `嗷！想写什么类型的故事？看山帮你构思～\n\n${genreList}\n\n告诉看山题材就好～`,
        emotion: 'thinking'
      };
    }

    this.currentMode = 'creative';
    this.currentContext = { genreId: targetGenre.id };

    const result = await this.creativeWriter.startCreative(targetGenre.id);
    this.onEmotionChange(result.emotion);
    return result;
  }

  // 处理扩写
  async handleCreativeExpand(text) {
    if (this.currentMode !== 'creative') {
      return null;
    }

    // 尝试提取章节号
    const match = text.match(/(\d+)/);
    const index = match ? parseInt(match[1]) - 1 : 0;

    const result = await this.creativeWriter.expandStory(index);
    this.onEmotionChange(result.emotion);
    return result;
  }

  // 处理学习
  async handleLearning() {
    return {
      text: '嗷！学习伴侣功能还在开发中～目前可以先看热榜或者看盐选小说嗷！',
      emotion: 'thinking'
    };
  }

  // 处理心情（带配置提示）
  async handleMoodWithConfig(text) {
    const result = await this.handleMood();
    
    // 检查是否配置了 LLM
    const config = this.chatService.getConfig();
    if (!config.apiKey) {
      // 未配置 LLM，在回复后添加提示
      result.text += '\n\n---\n💡 配置大模型 API 可解锁智能对话功能 · 点击右上角 ⚙️ 立即配置';
    }
    
    return result;
  }

  // 处理心情
  async handleMood() {
    const moods = [
      { text: '嗷！看山今天心情超好！因为又能陪你聊天啦～', emotion: 'happy' },
      { text: '嗷～看山今天有点想你呢，终于等到你来了！', emotion: 'love' },
      { text: '嗷！看山刚才在想一个很深奥的问题...为什么北极狐不怕冷呢？', emotion: 'thinking' },
      { text: '嗷嗷！看山今天精神满满！有什么想聊的吗？', emotion: 'happy' },
      { text: '嗷～看山刚才在看知乎上的有趣回答，学到好多新东西！', emotion: 'surprise' }
    ];

    const mood = moods[Math.floor(Math.random() * moods.length)];
    this.onEmotionChange(mood.emotion);
    return mood;
  }

  // 处理刷新缓存
  async handleRefresh() {
    // 清除缓存
    if (this.hotList.zhihuAPI) {
      this.hotList.zhihuAPI.clearCache();
    }
    // 直接导入 zhihuAPI 清除缓存
    const { zhihuAPI } = await import('../api/ZhihuAPI.js');
    zhihuAPI.clearCache();

    this.onEmotionChange('happy');
    return { text: '嗷！缓存已经清除了～现在可以获取最新数据啦！', emotion: 'happy' };
  }

  // 获取当前模式
  getCurrentMode() {
    return this.currentMode;
  }

  // 重置模式
  resetMode() {
    this.currentMode = null;
    this.currentContext = {};
  }
}

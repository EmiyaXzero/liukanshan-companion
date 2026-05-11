import { MockData } from './MockData.js';

const ZHIHU_CONFIG_KEY = 'lks-zhihu-config';
const ZHIHU_CACHE_KEY = 'lks-zhihu-cache';
const DEFAULT_BASE_URL = 'https://developer.zhihu.com';
const CACHE_DURATION = 30 * 60 * 1000; // 30 分钟缓存

export class ZhihuAPI {
  constructor() {
    this.config = this.loadConfig();
    this.cache = this.loadCache();
  }

  loadConfig() {
    try {
      const saved = localStorage.getItem(ZHIHU_CONFIG_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {}
    return {
      accessSecret: '',
      baseUrl: DEFAULT_BASE_URL,
      useMock: true
    };
  }

  loadCache() {
    try {
      const saved = localStorage.getItem(ZHIHU_CACHE_KEY);
      if (saved) {
        const cache = JSON.parse(saved);
        // 检查缓存是否过期
        if (cache.timestamp && Date.now() - cache.timestamp < CACHE_DURATION) {
          return cache;
        }
      }
    } catch {}
    return { hotList: null, timestamp: 0 };
  }

  saveCache(key, data) {
    this.cache[key] = data;
    this.cache.timestamp = Date.now();
    try {
      localStorage.setItem(ZHIHU_CACHE_KEY, JSON.stringify(this.cache));
    } catch {}
  }

  getCache(key) {
    if (this.cache[key] && this.cache.timestamp) {
      if (Date.now() - this.cache.timestamp < CACHE_DURATION) {
        return this.cache[key];
      }
    }
    return null;
  }

  clearCache() {
    this.cache = { hotList: null, timestamp: 0 };
    localStorage.removeItem(ZHIHU_CACHE_KEY);
  }

  saveConfig(config) {
    this.config = { ...this.config, ...config };
    localStorage.setItem(ZHIHU_CONFIG_KEY, JSON.stringify(this.config));
    // 如果设置了 accessSecret，自动切换到真实 API
    if (this.config.accessSecret) {
      this.config.useMock = false;
    }
  }

  getConfig() {
    return { ...this.config };
  }

  isConfigured() {
    return !!this.config.accessSecret;
  }

  getSearchEndpoint() {
    return `${this.config.baseUrl.replace(/\/+$/, '')}/api/v1/content/zhihu_search`;
  }

  getHotListEndpoint() {
    return `${this.config.baseUrl.replace(/\/+$/, '')}/api/v1/content/hot_list`;
  }

  // 调用知乎热榜 API
  async fetchHotList(limit = 10) {
    if (!this.config.accessSecret) {
      throw new Error('请先配置 ZHIHU_ACCESS_SECRET');
    }

    const params = new URLSearchParams({ Limit: String(Math.max(1, Math.min(30, limit))) });
    const url = `${this.getHotListEndpoint()}?${params}`;
    console.log('[ZhihuAPI] Fetching hot list from:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.config.accessSecret}`,
        'X-Request-Timestamp': String(Math.floor(Date.now() / 1000))
      }
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`HTTP ${response.status}: ${body}`);
    }

    const data = await response.json();
    console.log('[ZhihuAPI] Hot list response:', data);
    return this.normalizeHotList(data);
  }

  // 标准化热榜数据
  normalizeHotList(apiResp) {
    // 正确格式：Data.Items[]
    const data = apiResp.Data || {};
    const items = data.Items || [];

    return {
      code: apiResp.Code || 0,
      message: apiResp.Message || '',
      total: data.Total || items.length,
      item_count: items.length,
      items: items.filter(item => typeof item === 'object' && item !== null).map(item => ({
        title: item.Title || '',
        url: item.Url || '',
        thumbnail_url: item.ThumbnailUrl || '',
        summary: item.Summary || ''
      }))
    };
  }

  // 调用知乎搜索 API
  async searchZhihu(query, count = 10) {
    if (!this.config.accessSecret) {
      throw new Error('请先配置 ZHIHU_ACCESS_SECRET');
    }

    const params = new URLSearchParams({ Query: query, Count: String(Math.max(1, Math.min(10, count))) });
    const url = `${this.getEndpoint()}?${params}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.config.accessSecret}`,
        'X-Request-Timestamp': String(Math.floor(Date.now() / 1000))
      }
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`HTTP ${response.status}: ${body}`);
    }

    const data = await response.json();
    return this.normalizeResult(data);
  }

  // 标准化返回结果
  normalizeResult(apiResp) {
    const data = apiResp.Data || {};
    const items = data.Items || [];

    return {
      code: apiResp.Code || -1,
      message: apiResp.Message || '',
      item_count: items.length,
      items: items.map(item => ({
        title: item.Title || '',
        url: item.Url || '',
        author_name: item.AuthorName || '',
        summary: item.ContentText || '',
        vote_up_count: item.VoteUpCount || 0,
        comment_count: item.CommentCount || 0,
        edit_time: item.EditTime || 0
      }))
    };
  }

  // 获取热榜（优先真实 API，失败回退 Mock）
  async getHotList(limit = 10) {
    // 先检查缓存
    const cached = this.getCache('hotList');
    if (cached) {
      console.log('[ZhihuAPI] Using cached hot list');
      return cached;
    }

    if (!this.config.useMock && this.config.accessSecret) {
      try {
        const result = await this.fetchHotList(limit);
        if (result.items && result.items.length > 0) {
          const hotList = result.items.map((item, index) => ({
            id: index + 1,
            title: item.title,
            url: item.url,
            thumbnail_url: item.thumbnail_url,
            summary: item.summary,
            sentiment: this.guessSentiment(item.title),
            isReal: true
          }));
          // 缓存结果
          this.saveCache('hotList', hotList);
          return hotList;
        }
      } catch (err) {
        console.warn('[ZhihuAPI] Hot list API failed, trying search:', err.message);
        // 如果热榜 API 失败，尝试搜索
        try {
          const searchResult = await this.searchZhihu('今日热榜 热点', limit);
          if (searchResult.items && searchResult.items.length > 0) {
            const hotList = searchResult.items.map((item, index) => ({
              id: index + 1,
              title: item.title,
              heat: item.vote_up_count * 100 + item.comment_count * 50,
              category: this.guessCategory(item.title),
              sentiment: this.guessSentiment(item.title + ' ' + item.summary),
              summary: item.summary,
              url: item.url,
              author: item.author_name,
              isReal: true
            }));
            this.saveCache('hotList', hotList);
            return hotList;
          }
        } catch (searchErr) {
          console.warn('[ZhihuAPI] Search also failed:', searchErr.message);
        }
      }
    }
    return MockData.getHotList(limit);
  }

  // 搜索内容（优先真实 API，失败回退 Mock）
  async search(query, count = 10) {
    if (!this.config.useMock && this.config.accessSecret) {
      try {
        const result = await this.searchZhihu(query, count);
        if (result.items && result.items.length > 0) {
          return result.items.map(item => ({
            type: 'search',
            data: {
              title: item.title,
              summary: item.summary,
              url: item.url,
              author: item.author_name,
              voteUp: item.vote_up_count,
              commentCount: item.comment_count
            }
          }));
        }
      } catch (err) {
        console.warn('[ZhihuAPI] Real API failed, falling back to mock:', err.message);
      }
    }
    return MockData.search(query);
  }

  // 获取小说列表（Mock）
  async getNovels(category = null) {
    return MockData.getNovels(category);
  }

  // 获取小说详情（Mock）
  async getNovel(novelId) {
    return MockData.getNovel(novelId);
  }

  // 获取章节（Mock）
  async getChapter(novelId, chapterId) {
    return MockData.getChapter(novelId, chapterId);
  }

  // 获取课程列表（Mock）
  async getCourses(category = null) {
    return MockData.getCourses(category);
  }

  // 获取推荐小说（Mock）
  async getRecommendedNovels(emotion = 'neutral') {
    return MockData.getRecommendedNovels(emotion);
  }

  // 猜测分类
  guessCategory(title) {
    const categories = {
      '科技': ['AI', '人工智能', '编程', '代码', '技术', '互联网', '算法'],
      '社会': ['社会', '法律', '新闻', '事件', '政策'],
      '职场': ['工作', '职场', '面试', '薪资', '跳槽', '裁员'],
      '生活': ['生活', '日常', '美食', '旅行', '健康'],
      '文化': ['文学', '历史', '艺术', '电影', '音乐'],
      '搞笑': ['搞笑', '段子', '笑话', '有趣']
    };

    for (const [cat, keywords] of Object.entries(categories)) {
      if (keywords.some(k => title.includes(k))) return cat;
    }
    return '综合';
  }

  // 猜测情绪
  guessSentiment(text) {
    const sentiments = {
      warm: ['温暖', '感动', '善良', '帮助', '关爱', '幸福', '美好'],
      controversial: ['如何看待', '争议', '反驳', '批评', '质疑'],
      funny: ['搞笑', '段子', '笑话', '哈哈', '有趣', '离谱'],
      serious: ['深度', '分析', '研究', '专业', '数据'],
      sad: ['难过', '悲伤', '失去', '痛苦', '遗憾'],
      love: ['爱情', '喜欢', '心动', '表白', '甜蜜']
    };

    for (const [type, keywords] of Object.entries(sentiments)) {
      if (keywords.some(k => text.includes(k))) return type;
    }
    return 'neutral';
  }
}

export const zhihuAPI = new ZhihuAPI();

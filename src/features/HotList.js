import { zhihuAPI } from '../api/ZhihuAPI.js';
import { analyzeSentiment, getEmotionFromSentiment } from '../api/SentimentAnalyzer.js';

export class HotList {
  constructor(chatService, onEmotionChange) {
    this.chatService = chatService;
    this.onEmotionChange = onEmotionChange;
  }

  // 获取热榜并生成播报
  async broadcast() {
    // 先设置等待状态
    this.onEmotionChange('waiting');

    // 检查是否配置了知乎 API
    const zhihuConfig = zhihuAPI.getConfig();
    const isConfigured = !!zhihuConfig.accessSecret;

    // 获取热榜数据（自动使用真实 API 或 Mock）
    const hotList = await zhihuAPI.getHotList(10);

    // 判断是否使用了真实数据
    const isRealData = hotList.length > 0 && hotList[0].isReal;

    // 分析整体情绪
    const overallSentiment = this._analyzeOverallSentiment(hotList);
    const emotion = getEmotionFromSentiment(overallSentiment.type);

    // 生成 HTML 播报（包含配置提示）
    const html = this._generateHTML(hotList, overallSentiment, isRealData, isConfigured);

    return {
      html: html,
      emotion: emotion,
      data: hotList,
      isRealData: isRealData
    };
  }

  // 分析热榜整体情绪
  _analyzeOverallSentiment(hotList) {
    const sentimentCounts = {};
    hotList.forEach(item => {
      const sentiment = item.sentiment || 'neutral';
      sentimentCounts[sentiment] = (sentimentCounts[sentiment] || 0) + 1;
    });

    let maxType = 'neutral';
    let maxCount = 0;
    for (const [type, count] of Object.entries(sentimentCounts)) {
      if (count > maxCount) {
        maxType = type;
        maxCount = count;
      }
    }

    return { type: maxType, count: maxCount };
  }

  // 生成播报文本
  _generateBroadcast(hotList, overallSentiment, isRealData = false) {
    const lines = [];

    // 开场白
    const openings = {
      warm: '嗷！今天的知乎热榜好温暖呀～看山给你念念～',
      controversial: '嗷...今天的热榜有点热闹呢，有些话题挺有争议的，看山帮你看看～',
      funny: '嗷嗷！今天的热榜好多搞笑的内容，看山已经笑出声了！给你看看～',
      serious: '嗷，今天的热榜有些严肃话题呢，看山帮你梳理一下～',
      neutral: '嗷！今天的知乎热榜来啦，看山帮你看看有什么有趣的～'
    };
    lines.push(openings[overallSentiment.type] || openings.neutral);

    if (isRealData) {
      lines.push('（数据来自知乎实时搜索）');
    }

    lines.push('');

    // Top 5 热榜
    const top5 = hotList.slice(0, 5);
    top5.forEach((item, index) => {
      const sentimentEmoji = {
        warm: '🥰',
        controversial: '🤔',
        funny: '😂',
        serious: '🧐',
        neutral: '📌'
      };
      const emoji = sentimentEmoji[item.sentiment] || sentimentEmoji.neutral;
      lines.push(`${emoji} ${index + 1}. ${item.title}`);

      // 根据情绪生成点评
      const comment = this._generateComment(item);
      if (comment) {
        lines.push(`   看山说：${comment}`);
      }
    });

    lines.push('');
    lines.push('还想知道更多吗？可以点击热榜上的链接查看详情嗷～');

    return lines.join('\n');
  }

  // 生成 HTML 格式播报（带链接）
  _generateHTML(hotList, overallSentiment, isRealData = false, isConfigured = true) {
    const openings = {
      warm: '嗷！今天的知乎热榜好温暖呀～看山给你念念～',
      controversial: '嗷...今天的热榜有点热闹呢，有些话题挺有争议的，看山帮你看看～',
      funny: '嗷嗷！今天的热榜好多搞笑的内容，看山已经笑出声了！给你看看～',
      serious: '嗷，今天的热榜有些严肃话题呢，看山帮你梳理一下～',
      neutral: '嗷！今天的知乎热榜来啦，看山帮你看看有什么有趣的～'
    };

    const sentimentEmoji = {
      warm: '🥰',
      controversial: '🤔',
      funny: '😂',
      serious: '🧐',
      neutral: '📌'
    };

    let html = `<div class="hotlist-container">`;
    html += `<div class="hotlist-header">${openings[overallSentiment.type] || openings.neutral}</div>`;

    if (isRealData) {
      html += `<div class="hotlist-source">📡 数据来自知乎热榜</div>`;
    } else if (!isConfigured) {
      html += `<div class="hotlist-source hotlist-mock-tip">📋 当前为示例数据，配置 API 可查看真实热榜</div>`;
    }

    html += `<div class="hotlist-items">`;

    const top5 = hotList.slice(0, 5);
    top5.forEach((item, index) => {
      const emoji = sentimentEmoji[item.sentiment] || sentimentEmoji.neutral;
      const comment = this._generateComment(item);
      const heat = item.heat ? this._formatHeat(item.heat) : '';
      const url = item.url || `https://www.zhihu.com/search?q=${encodeURIComponent(item.title)}`;
      const timeText = item.created_text || '';

      html += `<div class="hotlist-item">`;
      html += `<div class="hotlist-item-header">`;
      html += `<span class="hotlist-rank">${index + 1}</span>`;
      html += `<span class="hotlist-emoji">${emoji}</span>`;
      html += `<a class="hotlist-title" href="${url}" target="_blank">${this._escapeHTML(item.title)}</a>`;
      html += `</div>`;

      if (comment) {
        html += `<div class="hotlist-comment">看山说：${this._escapeHTML(comment)}</div>`;
      }

      html += `<div class="hotlist-meta">`;
      if (heat) {
        html += `<span>🔥 ${heat}</span>`;
      }
      if (timeText) {
        html += `<span>🕐 ${this._escapeHTML(timeText)}</span>`;
      }
      html += `</div>`;

      html += `</div>`;
    });

    html += `</div>`;
    html += `<div class="hotlist-footer">点击标题可在浏览器中查看详细内容嗷～</div>`;
    
    // 未配置时显示配置提示
    if (!isConfigured) {
      html += `<div class="hotlist-api-hint">💡 配置知乎 API 可解锁实时热榜数据 · <a href="#" class="hotlist-api-link" onclick="event.preventDefault(); setTimeout(() => { const btn = document.querySelector('.chat-settings-btn'); if(btn) btn.click(); }, 100);">立即配置</a></div>`;
    }
    
    html += `</div>`;

    return html;
  }

  // HTML 转义
  _escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // 格式化热度
  _formatHeat(heat) {
    if (heat >= 10000) {
      return (heat / 10000).toFixed(1) + '万';
    }
    return heat.toString();
  }

  // 生成单条热榜的点评
  _generateComment(item) {
    const comments = {
      warm: [
        '这个好暖心呀～',
        '看山看到这个也觉得好幸福～',
        '世界还是好人多呢！'
      ],
      controversial: [
        '这个话题有点敏感呢，看山觉得两边都有道理...',
        '评论区已经吵起来了，看山先不表态哈哈',
        '这个需要理性看待嗷～'
      ],
      funny: [
        '哈哈哈哈这个太搞笑了！',
        '看山笑得毛都炸了！',
        '评论区更精彩，建议去围观哈哈'
      ],
      serious: [
        '这个话题很值得深思呢...',
        '看山觉得这个问题很重要',
        '建议认真看看高赞回答'
      ],
      neutral: [
        '这个挺有意思的～',
        '看山觉得可以了解一下',
        '知乎上讨论得很热烈呢'
      ]
    };

    const options = comments[item.sentiment] || comments.neutral;
    return options[Math.floor(Math.random() * options.length)];
  }

  // 格式化热榜为卡片数据
  formatAsCards(hotList) {
    return hotList.map((item, index) => ({
      rank: index + 1,
      title: item.title,
      heat: this._formatHeat(item.heat),
      category: item.category,
      sentiment: item.sentiment,
      summary: item.summary
    }));
  }

  // 格式化热度数字
  _formatHeat(heat) {
    if (heat >= 10000) {
      return (heat / 10000).toFixed(1) + '万';
    }
    return heat.toString();
  }
}

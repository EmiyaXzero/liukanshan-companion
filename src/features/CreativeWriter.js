import { zhihuAPI } from '../api/ZhihuAPI.js';

export class CreativeWriter {
  constructor(chatService, onEmotionChange) {
    this.chatService = chatService;
    this.onEmotionChange = onEmotionChange;
    this.currentGenre = null;
    this.currentOutline = null;
  }

  // 获取创作题材列表
  getGenres() {
    return [
      { id: 'suspense', name: '悬疑推理', emoji: '🔍', description: '烧脑解谜，反转不断' },
      { id: 'romance', name: '言情', emoji: '💕', description: '甜蜜爱情，心动瞬间' },
      { id: 'scifi', name: '科幻', emoji: '🚀', description: '未来世界，科技畅想' },
      { id: 'fantasy', name: '奇幻', emoji: '✨', description: '魔法世界，冒险旅程' },
      { id: 'history', name: '历史', emoji: '📜', description: '穿越时空，重温经典' },
      { id: 'urban', name: '都市', emoji: '🏙️', description: '现代都市，人间百态' }
    ];
  }

  // 开始创作
  async startCreative(genreId, keywords = []) {
    const genres = this.getGenres();
    const genre = genres.find(g => g.id === genreId);
    if (!genre) {
      return { text: '嗷...看山不知道这个题材呢，换一个试试？', emotion: 'neutral' };
    }

    this.currentGenre = genre;

    // 从盐选小说中找同类型参考
    const referenceNovels = await zhihuAPI.getNovels(genre.name);
    const reference = referenceNovels.length > 0 ? referenceNovels[0] : null;

    // 生成大纲
    const outline = this._generateOutline(genre, keywords, reference);
    this.currentOutline = outline;

    return {
      text: this._formatOutline(outline),
      emotion: 'thinking',
      outline: outline
    };
  }

  // 扩写故事片段
  async expandStory(outlineIndex = 0) {
    if (!this.currentOutline) {
      return { text: '嗷，看山还没帮你构思大纲呢～先选个题材吧？', emotion: 'neutral' };
    }

    const section = this.currentOutline.sections[outlineIndex];
    if (!section) {
      return { text: '嗷...这个章节不存在呢，换个试试？', emotion: 'neutral' };
    }

    // 生成扩写内容
    const expanded = this._expandSection(section);

    return {
      text: expanded,
      emotion: 'happy',
      section: section
    };
  }

  // 生成大纲
  _generateOutline(genre, keywords, reference) {
    const outlines = {
      suspense: {
        title: '迷雾之城',
        premise: '一座看似平静的小城，接连发生离奇失踪案。一位退休刑警发现，所有失踪者的共同点是——他们都曾收到一封匿名信。',
        sections: [
          { title: '第一章 诡异的信', summary: '退休刑警老张收到一封匿名信，上面只有一句话：「下一个就是你。」' },
          { title: '第二章 失踪者档案', summary: '老张调查发现，过去三年有七人失踪，都收到过同样的信。' },
          { title: '第三章 暗流涌动', summary: '老张发现失踪者都曾是同一家公司的员工，而这家公司十年前就倒闭了。' }
        ]
      },
      romance: {
        title: '旧时光里的你',
        premise: '一封迟到十年的情书，让两个曾经错过的高中同学重新相遇。他们发现，有些感情，时间越久越醇厚。',
        sections: [
          { title: '第一章 十年前的信', summary: '林小雨在整理旧物时，发现了一封从未寄出的情书。' },
          { title: '第二章 重逢', summary: '同学聚会上，林小雨再次见到了那个让她心动的人。' },
          { title: '第三章 心意', summary: '经过一番波折，两人终于坦诚了心意。' }
        ]
      },
      scifi: {
        title: '最后的守望者',
        premise: '2147年，地球即将被黑洞吞噬。最后的守望者必须在72小时内找到拯救人类的方法。',
        sections: [
          { title: '第一章 倒计时', summary: '警报响起，距离黑洞吞噬地球还有72小时。' },
          { title: '第二章 方舟计划', summary: '守望者发现了一个被遗忘的实验——用引力波扭曲时空。' },
          { title: '第三章 最后的希望', summary: '守望者必须做出选择：牺牲自己拯救人类，还是和大家一起等待末日。' }
        ]
      },
      fantasy: {
        title: '星尘之剑',
        premise: '在一个魔法与剑的世界，一个普通的铁匠学徒发现自己能听到星星的声音，而这声音正在指引他走向一个古老的预言。',
        sections: [
          { title: '第一章 星语者', summary: '铁匠学徒艾伦在锻造时听到了来自星空的低语。' },
          { title: '第二章 古老的预言', summary: '艾伦发现自己的能力与一个失落千年的预言有关。' },
          { title: '第三章 启程', summary: '艾伦决定踏上寻找真相的旅程。' }
        ]
      },
      history: {
        title: '长安夜未央',
        premise: '大唐盛世，一个普通的书生意外卷入一场宫廷阴谋。他必须用智慧和勇气，在权力的漩涡中生存下来。',
        sections: [
          { title: '第一章 入京', summary: '书生李远赴京赶考，却在长安城外目睹了一场暗杀。' },
          { title: '第二章 风云变幻', summary: '李远发现自己目睹的暗杀与太子之位的争夺有关。' },
          { title: '第三章 棋局', summary: '李远被迫卷入这场棋局，每一步都关乎生死。' }
        ]
      },
      urban: {
        title: '深夜食堂',
        premise: '城市角落的一家深夜食堂，每天凌晨两点开门。来这里的人，都带着自己的故事。',
        sections: [
          { title: '第一章 第一位客人', summary: '深夜食堂的第一位客人是一个加班到凌晨的程序员。' },
          { title: '第二章 失恋的姑娘', summary: '一个刚失恋的姑娘来到食堂，点了一碗最辣的面。' },
          { title: '第三章 老板的秘密', summary: '深夜食堂的老板，也有自己的故事。' }
        ]
      }
    };

    const outline = outlines[genre.id] || outlines.suspense;

    // 如果有关键词，尝试融入
    if (keywords.length > 0) {
      outline.keywords = keywords;
      outline.title = outline.title + '（' + keywords.join('·') + '篇）';
    }

    return outline;
  }

  // 格式化大纲
  _formatOutline(outline) {
    const lines = [
      '嗷！看山帮你构思了一个故事大纲～',
      '',
      `📖 《${outline.title}》`,
      '',
      '💡 前提设定：',
      outline.premise,
      '',
      '📋 章节大纲：'
    ];

    outline.sections.forEach((section, index) => {
      lines.push(`${index + 1}. ${section.title}`);
      lines.push(`   ${section.summary}`);
    });

    lines.push('');
    lines.push('想看哪个章节的扩写？告诉看山序号就好～');

    return lines.join('\n');
  }

  // 扩写章节
  _expandSection(section) {
    // 这里可以调用 LLM 来扩写，但为了简化，我们返回一个模拟的扩写
    const lines = [
      `📖 ${section.title}`,
      '',
      section.summary,
      '',
      '---',
      '🦊 看山的创作笔记：',
      '嗷！这个章节的氛围很重要呢～看山觉得可以这样写：',
      '',
      '「那天的天气...',
      '街道上...',
      '主角的心情...」',
      '',
      '要不要看山帮你继续扩写？告诉看山你想加什么元素～'
    ];

    return lines.join('\n');
  }
}

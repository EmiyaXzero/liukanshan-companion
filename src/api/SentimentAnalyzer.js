// 情绪关键词库
const SENTIMENT_KEYWORDS = {
  warm: {
    keywords: ['温暖', '感动', '善良', '帮助', '关爱', '公益', '志愿者', '感谢', '幸福', '美好', '治愈', '温馨', '爱心', '鼓励'],
    weight: 1
  },
  controversial: {
    keywords: ['如何看待', '怎么评价', '争议', '反驳', '批评', '质疑', '反对', '支持', '对立', '矛盾', '冲突', '吵架', '骂战'],
    weight: 1.2
  },
  funny: {
    keywords: ['搞笑', '段子', '笑话', '哈哈', '笑死', '沙雕', '有趣', '逗', '幽默', '整活', '离谱', '抽象', '乐'],
    weight: 1
  },
  serious: {
    keywords: ['深度', '分析', '研究', '学术', '专业', '严谨', '数据', '报告', '论文', '调查', '真相', '事实'],
    weight: 0.8
  },
  sad: {
    keywords: ['难过', '悲伤', '失去', '离别', '痛苦', '遗憾', '怀念', '思念', '孤独', '寂寞', '心酸', '无奈', '崩溃'],
    weight: 1
  },
  love: {
    keywords: ['爱情', '喜欢', '心动', '表白', '在一起', '恋爱', '甜蜜', '浪漫', '约会', '暗恋', '初恋', '情侣'],
    weight: 1
  }
};

// 分析文本情绪
export function analyzeSentiment(text) {
  if (!text) return { type: 'neutral', score: 0 };

  const scores = {};

  for (const [type, config] of Object.entries(SENTIMENT_KEYWORDS)) {
    let score = 0;
    for (const keyword of config.keywords) {
      if (text.includes(keyword)) {
        score += config.weight;
      }
    }
    if (score > 0) {
      scores[type] = score;
    }
  }

  // 找到最高分的情绪
  let maxType = 'neutral';
  let maxScore = 0;
  for (const [type, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxType = type;
      maxScore = score;
    }
  }

  return { type: maxType, score: maxScore };
}

// 情绪 → 刘看山表情映射
export const SENTIMENT_TO_EMOTION = {
  warm: 'happy',
  controversial: 'thinking',
  funny: 'surprise',
  serious: 'neutral',
  sad: 'sad',
  love: 'love',
  neutral: 'neutral'
};

// 获取情绪对应的刘看山表情
export function getEmotionFromSentiment(sentimentType) {
  return SENTIMENT_TO_EMOTION[sentimentType] || 'neutral';
}

// 情绪 → 语气描述
export const SENTIMENT_TONE = {
  warm: '温暖亲切',
  controversial: '谨慎客观',
  funny: '活泼俏皮',
  serious: '沉稳专业',
  sad: '温柔体贴',
  love: '甜蜜害羞',
  neutral: '平和自然'
};

// 获取情绪对应的语气
export function getToneFromSentiment(sentimentType) {
  return SENTIMENT_TONE[sentimentType] || '平和自然';
}

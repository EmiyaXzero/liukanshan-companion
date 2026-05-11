import { LKS_SYSTEM_PROMPT, LKS_DEFAULT_CONFIG, LKS_CONFIG_KEY } from './Personality.js';

function isElectron() {
  return typeof window.electronAPI !== 'undefined';
}

function parseEmotion(text) {
  if (text && typeof text === 'object' && text.text) {
    return { text: String(text.text).trim(), emotion: String(text.emotion || 'neutral') };
  }
  if (typeof text !== 'string') {
    text = String(text || '');
  }

  text = text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  text = text.replace(/<\/?think>/g, '').trim();

  let emotion = 'neutral';
  const emotionMatches = text.match(/\[EMOTION:(\w+)\]/g);
  if (emotionMatches && emotionMatches.length > 0) {
    const lastTag = emotionMatches[emotionMatches.length - 1];
    emotion = lastTag.match(/\[EMOTION:(\w+)\]/)[1];
    text = text.replace(/\[EMOTION:\w+\]/g, '').trim();
    return { text: String(text), emotion: String(emotion) };
  }

  const thinkingPatterns = [
    /用户想让?我/g,
    /让我想[想考]一下/g,
    /这个问题让我/g,
    /我应该[怎样怎么用]/g,
    /我需要[怎样怎么]/g,
    /作为刘看山[，,]我/g,
    /让我用.*风格来回复/g,
    /让我写[一]?个/g,
    /情绪标签/g,
    /这应该是[或和]/g,
    /我可以[：:]/g,
    /我会这样[回答回复]/g,
    /以下是我的回复/g,
    /我的回复如下/g,
    /因为介绍/g,
    /简短.*句话/g,
    /加上合适的/g,
  ];

  const thinkCount = thinkingPatterns.filter((p) => p.test(text)).length;
  if (thinkCount >= 2) {
    const lines = text.split('\n').filter((l) => l.trim());
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      const isThinking = thinkingPatterns.some((p) => p.test(line));
      if (!isThinking && line.length > 4 && !line.startsWith('让我') && !line.startsWith('我需要') && !line.startsWith('我应该') && !line.startsWith('这应该') && !line.match(/^[•\-\d]/) && !line.includes('情绪标签')) {
        const candidate = line.replace(/^[""「]|[""」]$/g, '').trim();
        if (candidate.length > 2) {
          text = candidate;
          break;
        }
      }
    }
  }

  text = text.replace(/\[EMOTION:\w+\]/g, '').trim();

  return { text: String(text).trim(), emotion: 'neutral' };
}

export class ChatService {
  constructor() {
    this.history = [];
    this.maxHistory = 20;
    this.config = this.loadConfig();
    this.onToken = null;
    this.onDone = null;
    this.onError = null;
  }

  loadConfig() {
    try {
      const saved = localStorage.getItem(LKS_CONFIG_KEY);
      if (saved) {
        return { ...LKS_DEFAULT_CONFIG, ...JSON.parse(saved) };
      }
    } catch {}
    return { ...LKS_DEFAULT_CONFIG };
  }

  saveConfig(config) {
    this.config = config;
    localStorage.setItem(LKS_CONFIG_KEY, JSON.stringify(config));
  }

  getConfig() {
    return { ...this.config };
  }

  buildMessages() {
    const messages = [{ role: 'system', content: LKS_SYSTEM_PROMPT }];
    for (const msg of this.history) {
      messages.push({ role: msg.role, content: msg.content });
    }
    return messages;
  }

  async sendMessage(text) {
    this.history.push({ role: 'user', content: text });
    if (this.history.length > this.maxHistory * 2) {
      this.history = this.history.slice(-this.maxHistory * 2);
    }

    if (!this.config.apiKey) {
      // 未配置 API 时返回引导提示
      return parseEmotion(this.getConfigGuideMessage(text));
    }

    try {
      if (isElectron()) {
        return await this.sendViaElectron(text);
      }
      return await this.sendViaFetch(text);
    } catch (err) {
      console.error('[ChatService] sendMessage error:', err);
      return parseEmotion(this.getFallbackResponse(text));
    }
  }

  async sendViaElectron(text) {
    try {
      const messages = this.buildMessages();
      const raw = await window.electronAPI.llmChat({
        apiUrl: this.config.apiUrl,
        apiKey: this.config.apiKey,
        model: this.config.model,
        messages,
      });

      let rawStr = raw;
      if (typeof raw !== 'string') {
        console.warn('[ChatService] llmChat returned non-string:', typeof raw);
        try { rawStr = JSON.stringify(raw); } catch { rawStr = String(raw); }
      }

      if (rawStr === '[object Object]') {
        console.warn('[ChatService] llmChat returned [object Object], using fallback');
        return parseEmotion(this.getFallbackResponse(text));
      }

      if (rawStr.startsWith('[ERROR]')) {
        console.warn('[ChatService] llmChat error:', rawStr);
        return parseEmotion(this.getFallbackResponse(text));
      }

      const parsed = parseEmotion(rawStr);
      this.history.push({ role: 'assistant', content: parsed.text });
      return parsed;
    } catch (err) {
      console.error('[ChatService] sendViaElectron error:', err);
      return parseEmotion(this.getFallbackResponse(text));
    }
  }

  async sendViaFetch(text) {
    try {
      const messages = this.buildMessages();
      const response = await fetch(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          stream: false,
          temperature: 0.8,
          max_tokens: 1024,
        }),
      });

      if (!response.ok) {
        throw new Error(`API Error ${response.status}`);
      }

      const data = await response.json();
      const raw = data.choices[0].message.content;
      const parsed = parseEmotion(raw);
      this.history.push({ role: 'assistant', content: raw });
      return parsed;
    } catch (err) {
      return parseEmotion(this.getFallbackResponse(text));
    }
  }

  getConfigGuideMessage(text) {
    // 检查是否是首次聊天（历史记录很短）
    const isFirstChat = this.history.length <= 2;
      
    if (isFirstChat) {
      return {
        text: `嗷！你好呀～我是刘看山！🦊\n\n看山现在用的是基础模式，如果你想解锁更多功能，可以点击右上角的 ⚙️ 设置按钮配置：\n\n🤖 **大模型 API**（让看山更聪明）\n• 支持任意 OpenAI 兼容的 API\n• 推荐：DeepSeek、通义千问、Ollama\n• 配置后看山能回答各种问题哦！\n\n🔍 **知乎 API**（获取真实热榜）\n• 在知乎开放平台申请 Access Secret\n• 配置后可以看到实时热榜数据\n\n现在就先和看山随便聊聊吧～`,
        emotion: 'happy'
      };
    }
      
    // 不再阻止对话，而是正常回复并在底部添加提示
    const fallback = this.getFallbackResponse(text);
    return {
      text: `${fallback.text}\n\n---\n💡 配置大模型 API 可解锁智能对话功能 · 点击右上角 ⚙️ 立即配置`,
      emotion: fallback.emotion
    };
  }

  getFallbackResponse(text) {
    const lower = text.toLowerCase();
    const fallbacks = [
      { keys: ['你好', 'hi', 'hello', '嗨'], text: '嗷！你好呀～看山在这里等你好久啦！今天想聊点什么？', emotion: 'happy' },
      { keys: ['心情不好', '难过', '伤心', '不开心'], text: '嗷嗷...看山虽然只是一只小狐狸，但看山的怀抱永远为你敞开～想和看山说说发生了什么吗？', emotion: 'sad' },
      { keys: ['笑话', '搞笑', '笑一个'], text: '好嘞！为什么北极狐从来不玩捉迷藏？因为它总是「看山」就露馅了哈哈哈哈哈！嗷这个笑话是不是有点冷～', emotion: 'happy' },
      { keys: ['你是谁', '自我介绍'], text: '我是刘看山呀！知乎的官方吉祥物，一只对世界充满好奇的北极狐～最喜欢在知乎上看各种有趣的知识嗷！', emotion: 'neutral' },
      { keys: ['知乎'], text: '嗷！说到知乎看山就来劲了！知乎就是看山的家呀，那里有好多好多有趣的问题和回答～你平时喜欢看什么话题？', emotion: 'happy' },
      { keys: ['北极狐', '狐狸'], text: '嗷嗷！你居然知道看山是北极狐！没错没错，看山就是一只毛茸茸的白色北极狐～你知道吗，北极狐的毛色会随季节变化呢！冬天全白，夏天变灰棕～', emotion: 'love' },
    ];

    for (const fb of fallbacks) {
      if (fb.keys.some((k) => lower.includes(k))) {
        return { text: fb.text, emotion: fb.emotion };
      }
    }

    const defaults = [
      { text: '嗷～这个问题很有意思呢！看山虽然不太确定答案，但在知乎上应该能找到好回答～你要不要去搜搜看？', emotion: 'thinking' },
      { text: '嗯嗯！看山听到了～你继续说，看山在认真听呢！', emotion: 'neutral' },
      { text: '嗷嗷！看山觉得你说得好有道理～不过看山也是一只在不断学习的小狐狸，让我们一起想想吧！', emotion: 'thinking' },
      { text: '哈哈，看山虽然只是一只狐狸，但看山愿意陪你聊任何话题～有什么想分享的吗？', emotion: 'happy' },
    ];

    return defaults[Math.floor(Math.random() * defaults.length)];
  }

  clearHistory() {
    this.history = [];
  }
}

export const MockData = {
  // 知乎热榜
  hotList: [
    {
      id: 1,
      title: "如何看待2026年AI Agent全面进入职场？",
      heat: 5892341,
      category: "科技",
      sentiment: "controversial",
      summary: "AI Agent在各行业大规模应用，有人拥抱有人担忧，你怎么看？"
    },
    {
      id: 2,
      title: "有哪些让你觉得「还好当初坚持下来了」的瞬间？",
      heat: 4231567,
      category: "生活",
      sentiment: "warm",
      summary: "分享那些坚持后收获美好的故事"
    },
    {
      id: 3,
      title: "为什么年轻人越来越喜欢养宠物？",
      heat: 3876542,
      category: "社会",
      sentiment: "warm",
      summary: "宠物经济持续升温，背后的情感需求值得思考"
    },
    {
      id: 4,
      title: "程序员35岁真的是一个坎吗？",
      heat: 3456789,
      category: "职场",
      sentiment: "controversial",
      summary: "关于程序员年龄焦虑的深度讨论"
    },
    {
      id: 5,
      title: "有哪些冷门但超好用的效率工具？",
      heat: 2987654,
      category: "科技",
      sentiment: "funny",
      summary: "分享那些用了就回不去的神器"
    },
    {
      id: 6,
      title: "一个人旅行是什么体验？",
      heat: 2654321,
      category: "旅行",
      sentiment: "warm",
      summary: "独旅者的内心世界和奇妙经历"
    },
    {
      id: 7,
      title: "如何评价今年的诺贝尔文学奖得主？",
      heat: 2345678,
      category: "文化",
      sentiment: "serious",
      summary: "文学界的重大事件引发广泛讨论"
    },
    {
      id: 8,
      title: "有哪些让你笑到肚子疼的段子？",
      heat: 2123456,
      category: "搞笑",
      sentiment: "funny",
      summary: "快乐源泉合集，专治不开心"
    },
    {
      id: 9,
      title: "当代打工人的精神状态有多超前？",
      heat: 1987654,
      category: "职场",
      sentiment: "funny",
      summary: "打工人的自我调侃和精神解压方式"
    },
    {
      id: 10,
      title: "你见过最温暖的陌生人善意是什么？",
      heat: 1876543,
      category: "生活",
      sentiment: "warm",
      summary: "那些来自陌生人的温暖瞬间"
    }
  ],

  // 盐选小说库
  novels: [
    {
      id: 1,
      title: "长安十二时辰",
      author: "马伯庸",
      category: "历史悬疑",
      rating: 4.9,
      description: "上元节前夕，长安城陷入危局，一个死囚犯在二十四时辰内拯救这座城市。",
      tags: ["悬疑", "历史", "权谋"],
      chapters: [
        {
          id: 1,
          title: "第一章 卯正",
          content: "大唐天宝三载，元月十四日，卯正。\n\n长安城，万年县，兴庆宫。\n\n天色未明，大明宫的灯火已次第亮起。今日是上元节前最后一日，整个长安城都沉浸在节日的喜悦中。\n\n然而在兴庆宫深处，一场危机正在悄然酝酿...",
          annotations: [
            { position: 50, type: "comment", text: "嗷！这个开场就很紧张，时间线设计得好巧妙～" },
            { position: 120, type: "emotion", text: "看山已经迫不及待想知道接下来发生什么了！", emotion: "surprise" }
          ]
        },
        {
          id: 2,
          title: "第二章 辰初",
          content: "张小敬睁开眼睛的时候，发现自己躺在一间陌生的牢房里。\n\n他记得自己昨天还在死牢里等待处决，怎么今天...\n\n牢门吱呀一声打开，一个身穿官服的人走了进来。\n\n「张小敬，有人要见你。」",
          annotations: [
            { position: 80, type: "comment", text: "主角出场！这个反转太帅了～" }
          ]
        }
      ]
    },
    {
      id: 2,
      title: "诡秘之主",
      author: "爱潜水的乌贼",
      category: "奇幻悬疑",
      rating: 4.8,
      description: "蒸汽与机械的世界，一个穿越者在神秘力量中寻找回家的路。",
      tags: ["奇幻", "悬疑", "升级"],
      chapters: [
        {
          id: 1,
          title: "第一章 异乡人",
          content: "克莱恩·莫雷蒂睁开眼睛，发现自己身处一间陌生的房间。\n\n窗外是维多利亚风格的建筑，空气中弥漫着煤烟和雾气的味道。\n\n他低头看了看自己的手——白皙、修长，完全不是他记忆中的样子。\n\n「我...这是哪里？」",
          annotations: [
            { position: 60, type: "comment", text: "嗷！穿越开场，但写得很有质感～" },
            { position: 150, type: "emotion", text: "这个世界观设定好复杂，看山觉得很有深度！", emotion: "thinking" }
          ]
        }
      ]
    },
    {
      id: 3,
      title: "你好，旧时光",
      author: "八月长安",
      category: "青春文学",
      rating: 4.7,
      description: "余周周和林杨的故事，关于成长、友情和那些回不去的旧时光。",
      tags: ["青春", "成长", "温暖"],
      chapters: [
        {
          id: 1,
          title: "第一章 余周周",
          content: "余周周记得，她第一次见到林杨是在小学一年级的开学典礼上。\n\n那天阳光很好，林杨站在讲台上自我介绍，笑起来露出两颗小虎牙。\n\n「大家好，我叫林杨，林是树林的林，杨是杨树的杨。」\n\n余周周坐在下面，心想：这个人笑起来真好看。",
          annotations: [
            { position: 100, type: "comment", text: "嗷嗷嗷！这个开场好甜～青梅竹马的感觉！" },
            { position: 200, type: "emotion", text: "看山的少女心要融化了...", emotion: "love" }
          ]
        }
      ]
    },
    {
      id: 4,
      title: "三体",
      author: "刘慈欣",
      category: "科幻",
      rating: 4.9,
      description: "人类文明与三体文明的首次接触，引发了一场跨越四百年的宇宙博弈。",
      tags: ["科幻", "硬核", "宇宙"],
      chapters: [
        {
          id: 1,
          title: "第一章 疯狂年代",
          content: "叶文洁目睹了父亲被批斗致死的全过程。\n\n那个夜晚，她站在批斗台下，看着父亲被打得血肉模糊，却无能为力。\n\n从那一刻起，她对人类文明彻底失望了。\n\n多年后，当她站在红岸基地的发射台前，按下了那个改变人类命运的按钮...",
          annotations: [
            { position: 80, type: "comment", text: "这个开头太沉重了...但确实是大师级的叙事。" },
            { position: 200, type: "emotion", text: "看山觉得这里有一种悲壮的美感...", emotion: "sad" }
          ]
        }
      ]
    },
    {
      id: 5,
      title: "我在精神病院学斩神",
      author: "三九音域",
      category: "都市奇幻",
      rating: 4.6,
      description: "一个普通人在精神病院里意外获得了斩杀神明的能力。",
      tags: ["都市", "奇幻", "爽文"],
      chapters: [
        {
          id: 1,
          title: "第一章 精神病院",
          content: "林七夜躺在精神病院的床上，望着天花板发呆。\n\n他不是精神病，他是被冤枉进来的。\n\n至少他是这么认为的。\n\n「吃饭了。」护士推着餐车走进来。\n\n林七夜坐起身，突然看到窗外飘过一个白色的身影...\n\n「等等，那是什么？！」",
          annotations: [
            { position: 100, type: "comment", text: "嗷！这个设定好有趣，精神病院+斩神！" },
            { position: 180, type: "emotion", text: "看山已经笑出声了哈哈～", emotion: "happy" }
          ]
        }
      ]
    }
  ],

  // 知乎课程
  courses: [
    {
      id: 1,
      title: "从零开始学写作",
      instructor: "张佳玮",
      category: "写作",
      description: "系统学习写作技巧，从日记到小说，一步步提升文字表达能力。",
      chapters: [
        {
          id: 1,
          title: "第一章 为什么写作",
          keyPoints: [
            "写作是思考的外化",
            "写作是最好的学习方式之一",
            "每个人都有值得记录的故事"
          ],
          quiz: [
            { question: "写作的本质是什么？", answer: "思考的外化", hint: "想想你写东西的时候在做什么" }
          ]
        },
        {
          id: 2,
          title: "第二章 如何开始写",
          keyPoints: [
            "从每天写100字开始",
            "不要追求完美，先写出来",
            "观察生活，记录细节"
          ],
          quiz: [
            { question: "写作新手最容易犯的错误是什么？", answer: "追求完美不敢动笔", hint: "想想你第一次写东西时的心情" }
          ]
        }
      ]
    },
    {
      id: 2,
      title: "Python数据分析入门",
      instructor: "李沐",
      category: "编程",
      description: "用Python进行数据分析，从数据清洗到可视化，掌握数据科学基础。",
      chapters: [
        {
          id: 1,
          title: "第一章 数据分析概述",
          keyPoints: [
            "数据分析的四个步骤：收集、清洗、分析、可视化",
            "Python是数据分析的首选语言",
            "Jupyter Notebook是数据分析的利器"
          ],
          quiz: [
            { question: "数据分析的第一步是什么？", answer: "数据收集", hint: "没有数据怎么分析？" }
          ]
        }
      ]
    }
  ],

  // 获取热榜
  getHotList(limit = 10) {
    return this.hotList.slice(0, limit);
  },

  // 获取小说列表
  getNovels(category = null) {
    if (category) {
      return this.novels.filter(n => n.category.includes(category) || n.tags.some(t => t.includes(category)));
    }
    return this.novels;
  },

  // 获取小说详情
  getNovel(novelId) {
    return this.novels.find(n => n.id === novelId);
  },

  // 获取章节
  getChapter(novelId, chapterId) {
    const novel = this.getNovel(novelId);
    if (!novel) return null;
    return novel.chapters.find(c => c.id === chapterId);
  },

  // 获取课程列表
  getCourses(category = null) {
    if (category) {
      return this.courses.filter(c => c.category.includes(category));
    }
    return this.courses;
  },

  // 搜索内容
  search(query) {
    const results = [];
    const q = query.toLowerCase();

    // 搜索热榜
    this.hotList.forEach(item => {
      if (item.title.toLowerCase().includes(q) || item.summary.toLowerCase().includes(q)) {
        results.push({ type: 'hot', data: item });
      }
    });

    // 搜索小说
    this.novels.forEach(novel => {
      if (novel.title.toLowerCase().includes(q) || novel.description.toLowerCase().includes(q)) {
        results.push({ type: 'novel', data: novel });
      }
    });

    // 搜索课程
    this.courses.forEach(course => {
      if (course.title.toLowerCase().includes(q) || course.description.toLowerCase().includes(q)) {
        results.push({ type: 'course', data: course });
      }
    });

    return results;
  },

  // 获取推荐小说（基于情绪）
  getRecommendedNovels(emotion = 'neutral') {
    const emotionMap = {
      happy: ['青春文学', '都市奇幻'],
      sad: ['青春文学', '历史悬疑'],
      thinking: ['科幻', '奇幻悬疑'],
      surprise: ['都市奇幻', '奇幻悬疑'],
      love: ['青春文学'],
      neutral: ['历史悬疑', '科幻']
    };

    const categories = emotionMap[emotion] || emotionMap.neutral;
    return this.novels.filter(n =>
      categories.some(c => n.category.includes(c) || n.tags.some(t => t.includes(c)))
    ).slice(0, 3);
  }
};

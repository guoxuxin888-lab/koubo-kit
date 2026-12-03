// 由 npm run film -- build auto-oss 生成，不要手改；改 projects/auto-oss/sheet.json
import type {Sheet} from '../../engine/types';
import type {Line} from '../../kit';

export const SHEET: Sheet = {
 "slug": "auto-oss",
 "title": "vibe-studio开源介绍（自动片表测试）",
 "account": "",
 "theme": "dark",
 "voice": {
  "src": "projects/auto-oss/voice.wav",
  "gain": 0.5
 },
 "music": {
  "src": "projects/auto-oss/music.wav",
  "volume": [
   [
    0,
    0.13
   ],
   [
    111.417,
    0.13
   ],
   [
    112.617,
    0
   ]
  ]
 },
 "end": 112.617,
 "scenes": [
  {
   "from": 0,
   "type": "wall",
   "images": [
    "projects/auto-oss/assets/001-01-dark-gold.small.mp4",
    "projects/auto-oss/assets/002-02-candlelight.small.mp4",
    "projects/auto-oss/assets/003-03-red-stage.small.mp4",
    "projects/auto-oss/assets/004-04-spotlight.small.mp4",
    "projects/auto-oss/assets/005-05-plaster.small.mp4",
    "projects/auto-oss/assets/006-06-line-figure.small.mp4",
    "projects/auto-oss/assets/007-07-ornate.small.mp4",
    "projects/auto-oss/assets/008-08-neon-graph.small.mp4",
    "projects/auto-oss/assets/009-09-big-number.small.mp4",
    "projects/auto-oss/assets/010-10-blueprint.small.mp4",
    "projects/auto-oss/assets/011-11-cinnabar.small.mp4",
    "projects/auto-oss/assets/012-12-vase-mural.small.mp4",
    "projects/auto-oss/assets/013-13-shadow-puppet.small.mp4",
    "projects/auto-oss/assets/014-14-layered-silhouette.small.mp4",
    "projects/auto-oss/assets/015-15-flat-infographic.small.mp4",
    "projects/auto-oss/assets/016-15b-geo-narrative.small.mp4",
    "projects/auto-oss/assets/017-16-flat-people.small.mp4",
    "projects/auto-oss/assets/018-17-nature.small.mp4",
    "projects/auto-oss/assets/019-18-oil-painting.small.mp4",
    "projects/auto-oss/assets/020-19-glowing-orbs.small.mp4",
    "projects/auto-oss/assets/021-20-chat-contrast.small.mp4",
    "projects/auto-oss/assets/022-21-cold-particles.small.mp4",
    "projects/auto-oss/assets/023-22-pixel-curve.small.mp4"
   ],
   "count": {
    "at": 0.135,
    "value": 23,
    "unit": "段",
    "label": "画面"
   }
  },
  {
   "from": 1.907,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "画师",
     "neg": true
    },
    {
     "at": 0.967,
     "zh": "剪辑",
     "neg": true
    },
    {
     "at": 1.933,
     "zh": "歌曲",
     "neg": true
    },
    {
     "at": 4.493,
     "zh": "代码",
     "accent": true
    }
   ]
  },
  {
   "from": 8.378,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "门槛",
     "accent": true
    }
   ]
  },
  {
   "from": 12.04,
   "type": "proof",
   "media": "projects/auto-oss/assets/case-codex-half-year-p11.mp4",
   "title": {
    "at": 0,
    "zh": "我把这套东西直接开源"
   },
   "source": "vibe-oss"
  },
  {
   "from": 15.818,
   "type": "versus",
   "left": {
    "at": 0,
    "kicker": "以前",
    "zh": "你做一个2分钟的\n知识动画"
   },
   "right": {
    "at": 6.622,
    "kicker": "现在",
    "zh": "两分钟直接就干到了",
    "sub": {
     "at": 8.435,
     "zh": "6000到1万了"
    }
   }
  },
  {
   "from": 25.589,
   "type": "numbers",
   "items": [
    {
     "at": 0,
     "prefix": "至少 ",
     "value": 2,
     "unit": "个星期",
     "label": "排期"
    }
   ]
  },
  {
   "from": 28.484,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "钻木取火",
     "accent": true
    }
   ]
  },
  {
   "from": 32.057,
   "type": "proof",
   "media": "projects/auto-oss/assets/007-07-ornate.mp4",
   "title": {
    "at": 0,
    "zh": "我这个三国演义第三集1分40秒"
   },
   "source": "vibe 画风示意片"
  },
  {
   "from": 37.552,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "出片",
     "accent": true
    }
   ]
  },
  {
   "from": 40.052,
   "type": "numbers",
   "items": [
    {
     "at": 0,
     "value": 160,
     "unit": "块钱",
     "label": "我包月的会员是"
    },
    {
     "at": 2.5,
     "value": 10,
     "unit": "块钱左右",
     "label": "算下来一条视频不要到"
    }
   ]
  },
  {
   "from": 45.752,
   "type": "versus",
   "left": {
    "at": 0,
    "kicker": "以前",
    "zh": "可能是要去到一万"
   },
   "right": {
    "at": 2.562,
    "kicker": "现在",
    "zh": "十几块钱",
    "sub": {
     "at": 3.96,
     "zh": "以前你做3到4个星期"
    }
   }
  },
  {
   "from": 52.452,
   "type": "numbers",
   "items": [
    {
     "at": 0,
     "value": 2,
     "unit": "个星期",
     "label": "现在"
    }
   ]
  },
  {
   "from": 54.81,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "里面",
     "accent": true
    }
   ]
  },
  {
   "from": 56.652,
   "type": "reel",
   "title": {
    "at": 0,
    "zh": "22种的画风"
   },
   "items": [
    {
     "at": 2.07,
     "media": "projects/auto-oss/assets/001-01-dark-gold.mp4",
     "zh": "暗金物证"
    },
    {
     "at": 3.252,
     "media": "projects/auto-oss/assets/003-03-red-stage.mp4",
     "zh": "红黑舞台"
    },
    {
     "at": 4.452,
     "media": "projects/auto-oss/assets/013-13-shadow-puppet.mp4",
     "zh": "皮影剪纸"
    },
    {
     "at": 5.762,
     "media": "projects/auto-oss/assets/012-12-vase-mural.mp4",
     "zh": "古希腊陶罐"
    },
    {
     "at": 7.063,
     "media": "projects/auto-oss/assets/010-10-blueprint.mp4",
     "zh": "建筑蓝图"
    },
    {
     "at": 8.192,
     "media": "projects/auto-oss/assets/008-08-neon-graph.mp4",
     "zh": "霓虹线图"
    }
   ],
   "source": "画风图鉴示意片"
  },
  {
   "from": 67.101,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "心理学"
    },
    {
     "at": 2.63,
     "zh": "示意片"
    },
    {
     "at": 4.783,
     "zh": "开做",
     "accent": true
    }
   ]
  },
  {
   "from": 73.344,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "原创"
    },
    {
     "at": 1.842,
     "zh": "找歌",
     "neg": true
    },
    {
     "at": 2.66,
     "zh": "版权",
     "neg": true
    }
   ]
  },
  {
   "from": 77.884,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "技能"
    },
    {
     "at": 1.56,
     "zh": "写稿"
    },
    {
     "at": 2.72,
     "zh": "做片",
     "accent": true
    }
   ]
  },
  {
   "from": 81.952,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "开源"
    },
    {
     "at": 2.566,
     "zh": "AI",
     "accent": true
    }
   ]
  },
  {
   "from": 86.004,
   "type": "proof",
   "media": "projects/auto-oss/assets/case-codex-half-year-p05.mp4",
   "title": {
    "at": 0,
    "zh": "让它自己读自己装"
   },
   "source": "vibe-oss"
  },
  {
   "from": 89.856,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "装好",
     "accent": true
    }
   ]
  },
  {
   "from": 92.084,
   "type": "numbers",
   "items": [
    {
     "at": 0,
     "value": 15,
     "unit": "秒",
     "label": "它先给你出一个"
    }
   ]
  },
  {
   "from": 95.054,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "风格"
    },
    {
     "at": 1.194,
     "zh": "全篇"
    },
    {
     "at": 3.323,
     "zh": "时代",
     "accent": true
    }
   ]
  },
  {
   "from": 100.582,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "改变"
    },
    {
     "at": 1.346,
     "zh": "打火机"
    },
    {
     "at": 3.462,
     "zh": "火柴",
     "neg": true
    }
   ]
  },
  {
   "from": 105.856,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "视频"
    },
    {
     "at": 2.228,
     "zh": "AI"
    },
    {
     "at": 3.162,
     "zh": "自己装",
     "accent": true
    }
   ]
  },
  {
   "from": 110.878,
   "type": "icon",
   "items": [
    {
     "at": 0,
     "zh": "试一下",
     "accent": true
    }
   ]
  }
 ]
};

export const LINES: Line[] = [{"from":0.135,"to":1.907,"text":"你现在看到的这23段画面"},{"from":1.907,"to":2.874,"text":"没有一个画师"},{"from":2.874,"to":3.84,"text":"没有一个剪辑"},{"from":3.84,"to":4.566,"text":"也没有人"},{"from":4.566,"to":6.4,"text":"买任何的版权的歌曲"},{"from":6.4,"to":8.378,"text":"全都是AI写代码做出来的"},{"from":8.378,"to":9.736,"text":"做视频的门槛"},{"from":9.736,"to":12.04,"text":"真的被拉到了 最低了"},{"from":12.04,"to":14.075,"text":"我把这套东西直接开源"},{"from":14.075,"to":15.818,"text":"你免费拿去用"},{"from":15.818,"to":18.165,"text":"以前你做一个2分钟的知识动画"},{"from":18.165,"to":19.467,"text":"你找动画公司"},{"from":19.467,"to":22.44,"text":"起码一分钟要3到8千块钱"},{"from":22.44,"to":24.253,"text":"两分钟直接就干到了"},{"from":24.253,"to":25.589,"text":"6000到1万了"},{"from":25.589,"to":28.484,"text":"排期至少要两个星期起步"},{"from":28.484,"to":29.156,"text":"说白了"},{"from":29.156,"to":32.057,"text":"那就是钻木取火 现在呢"},{"from":32.057,"to":35.308,"text":"我这个三国演义第三集1分40秒"},{"from":35.308,"to":37.552,"text":"稿子和配音定了之后呢"},{"from":37.552,"to":40.052,"text":"两个小时十分钟直接出片了"},{"from":40.052,"to":42.552,"text":"我包月的会员是160块钱"},{"from":42.552,"to":45.752,"text":"算下来一条视频不要到10块钱左右"},{"from":45.752,"to":48.314,"text":"以前可能是要去到一万"},{"from":48.314,"to":49.712,"text":"现在十几块钱"},{"from":49.712,"to":52.452,"text":"以前你做3到4个星期"},{"from":52.452,"to":54.81,"text":"现在两个星期直接搞定了"},{"from":54.81,"to":56.652,"text":"我们再来看一下里面有什么呢"},{"from":56.652,"to":59.904,"text":"22种的画风 暗金物证"},{"from":59.904,"to":61.104,"text":"红黑舞台"},{"from":61.104,"to":63.715,"text":"皮影剪纸 古希腊陶罐"},{"from":63.715,"to":64.844,"text":"建筑蓝图"},{"from":64.844,"to":67.101,"text":"霓虹线图 讲历史 讲哲学"},{"from":67.101,"to":68.004,"text":"讲心理学"},{"from":68.004,"to":69.731,"text":"总有一款可以对得上"},{"from":69.731,"to":71.884,"text":"每一种都有现成的示意片"},{"from":71.884,"to":73.344,"text":"挑一种就能开做"},{"from":73.344,"to":75.186,"text":"音乐音效都是原创的"},{"from":75.186,"to":76.004,"text":"不用找歌"},{"from":76.004,"to":77.884,"text":"也不用怕版权问题"},{"from":77.884,"to":79.444,"text":"还有两个AI技能"},{"from":79.444,"to":80.604,"text":"一个可以帮你写稿"},{"from":80.604,"to":81.952,"text":"一个可以帮你做片"},{"from":81.952,"to":82.795,"text":"怎么用呢"},{"from":82.795,"to":84.518,"text":"一句话把结尾开源的"},{"from":84.518,"to":86.004,"text":"地址发给你的AI"},{"from":86.004,"to":87.664,"text":"让它自己读自己装"},{"from":87.664,"to":89.856,"text":"我的Codex、WorkBuddy都能装"},{"from":89.856,"to":92.084,"text":"装好了跟它说你想要讲什么"},{"from":92.084,"to":95.054,"text":"它先给你出一个15秒的样片给你看"},{"from":95.054,"to":96.248,"text":"你确定了风格"},{"from":96.248,"to":98.377,"text":"它再给你出整个的全篇"},{"from":98.377,"to":100.582,"text":"现在进入了一个新的时代"},{"from":100.582,"to":101.928,"text":"改变是最痛苦的"},{"from":101.928,"to":104.044,"text":"但是你用上了打火机之后"},{"from":104.044,"to":105.856,"text":"你再也不会去用火柴了"},{"from":105.856,"to":106.279,"text":"打火机"},{"from":106.279,"to":108.084,"text":"我就放在了视频的结尾"},{"from":108.084,"to":109.018,"text":"直接把链接给到AI"},{"from":109.018,"to":110.878,"text":"让它自己装就能用了"},{"from":110.878,"to":112.617,"text":"你赶紧去试一下"}];

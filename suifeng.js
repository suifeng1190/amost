/* ── suifeng · 站内技能识别 Agent ────────────────────────────────
   suifeng 是这个站点自己的 Agent：
   1) 识别：读你上传的代码，判断语言、用途、依赖、风险，生成标准 SKILL.md；
   2) 对话：在技能库里检索、解释沙盒机制、给出创建建议；
   3) 接入：可以把对话转给外部模型（OpenAI 兼容接口）或记录插件式接入。

   全部在浏览器本地完成，不发送代码到任何服务器。
   ------------------------------------------------------------------ */

/* ── 语言与模板 ───────────────────────────────────────────── */

export const LANGUAGES = [
  {id: 'python', label: 'Python', ext: 'py', runtime: 'CPython 3.11', hint: '脚本、爬虫、图像、数据处理'},
  {id: 'javascript', label: 'JavaScript', ext: 'js', runtime: 'Node 20 / 浏览器', hint: '网页交互、Node 工具'},
  {id: 'typescript', label: 'TypeScript', ext: 'ts', runtime: 'Node 20 + tsx', hint: '类型安全的工具与组件'},
  {id: 'cpp', label: 'C++', ext: 'cpp', runtime: 'g++ 13 / C++20', hint: '性能密集、图形计算'},
  {id: 'csharp', label: 'C#', ext: 'cs', runtime: '.NET 8', hint: '桌面、Unity、Windows 工具'},
  {id: 'java', label: 'Java', ext: 'java', runtime: 'JDK 21', hint: '服务端、跨平台工具'},
  {id: 'go', label: 'Go', ext: 'go', runtime: 'Go 1.22', hint: 'CLI、并发服务'},
  {id: 'rust', label: 'Rust', ext: 'rs', runtime: 'Rust 1.79', hint: '系统工具、WASM'},
  {id: 'html', label: 'HTML / CSS', ext: 'html', runtime: '浏览器', hint: '静态页面、视觉实验'},
  {id: 'shell', label: 'Shell', ext: 'sh', runtime: 'bash', hint: '自动化、批处理'},
  {id: 'sql', label: 'SQL', ext: 'sql', runtime: 'SQLite', hint: '查询、报表'},
  {id: 'json', label: 'JSON / YAML', ext: 'json', runtime: '声明式配置', hint: '配置、数据结构'}
];

export const STARTERS = {
  python: `"""把重复的事情交给脚本。"""

def run(payload: dict) -> dict:
    text = payload.get("text", "")
    return {"ok": True, "length": len(text)}


if __name__ == "__main__":
    print(run({"text": "hello orbit"}))
`,
  javascript: `// 一个小而完整的技能入口
export function run(input) {
  const text = String(input?.text ?? '');
  return {ok: true, length: text.length};
}
`,
  typescript: `type Input = {text?: string};
type Output = {ok: boolean; length: number};

export function run(input: Input): Output {
  const text = String(input.text ?? '');
  return {ok: true, length: text.length};
}
`,
  cpp: `#include <iostream>
#include <string>

int main() {
    std::string text = "hello orbit";
    std::cout << text.size() << std::endl;
    return 0;
}
`,
  csharp: `using System;

class Program {
    static void Main() {
        var text = "hello orbit";
        Console.WriteLine(text.Length);
    }
}
`,
  java: `public class Skill {
    public static void main(String[] args) {
        String text = "hello orbit";
        System.out.println(text.length());
    }
}
`,
  go: `package main

import "fmt"

func main() {
    text := "hello orbit"
    fmt.Println(len(text))
}
`,
  rust: `fn main() {
    let text = "hello orbit";
    println!("{}", text.len());
}
`,
  html: `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>Skill</title>
<style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f4f3f0;font-family:system-ui}</style>
</head>
<body><h1>Hello orbit</h1></body>
</html>
`,
  shell: `#!/usr/bin/env bash
set -euo pipefail

echo "hello orbit"
`,
  sql: `SELECT name, COUNT(*) AS total
FROM skills
GROUP BY name
ORDER BY total DESC
LIMIT 20;
`,
  json: `{
  "name": "my-skill",
  "version": "0.1.0",
  "entry": "index.js"
}
`
};

/* ── 代码识别 ─────────────────────────────────────────────── */

const LANG_SIGNS = {
  python: [/^\s*def\s+\w+\s*\(/m, /^\s*(import|from)\s+[\w.]+/m, /^\s*class\s+\w+.*:/m, /"""|'''/],
  javascript: [/^\s*(export\s+)?(async\s+)?function\s+\w+/m, /=>/, /\b(const|let)\s+[\[{]?\w/, /\brequire\(/, /\bimport\s+.*from\s+['"]/, /<[A-Z]\w*[\s/>]/, /\bconsole\.(log|error)\(/],
  typescript: [/\binterface\s+\w+\s*\{/, /\btype\s+\w+\s*=/, /:\s*(string|number|boolean)\b/],
  cpp: [/#include\s*</, /std::/, /\bint\s+main\s*\(/, /->\s*\w+\(/],
  csharp: [/\busing\s+System\b/, /\bnamespace\s+\w+/, /\bpublic\s+class\s+\w+/, /Console\.Write/],
  java: [/\bpublic\s+class\s+\w+/, /\bpublic\s+static\s+void\s+main/, /System\.out\.print/],
  go: [/\bpackage\s+main\b/, /\bfunc\s+\w+\s*\(/, /fmt\.Print/, /\bgo\s+func\b/],
  rust: [/\bfn\s+\w+\s*\(/, /\blet\s+mut\b/, /println!\(/, /\buse\s+std::/],
  html: [/<!doctype\s+html/i, /<html[\s>]/i, /<body[\s>]/i, /<style[\s>]/i, /<link[\s>]/i],
  shell: [/^#!/, /\becho\s+/, /\bfi\b|\bdone\b/],
  sql: [/\bSELECT\b[\s\S]*\bFROM\b/i, /\bCREATE\s+TABLE\b/i, /\bINSERT\s+INTO\b/i],
  json: [/^\s*[{[][\s\S]*[}\]]\s*$/]
};

const CATEGORY_RULES = [
  {id: '09', name: '网站文字动画（React Bits）', test: /react|jsx|tsx|framer-?motion|motion\.div|className=/i},
  {id: '01', name: '综合视频制作', test: /ffmpeg|moviepy|videoclip|视频|剪辑|mixkit|timeline|keyframe|render_video/i},
  {id: '02', name: 'Logo与文字动效', test: /logo|typography|text-?anim|letterspacing|gsap|kinetic/i},
  {id: '03', name: '三维与地图动画', test: /three|webgl|shader|glsl|geo|mapbox|globe|3d/i},
  {id: '04', name: '图像与视觉特效', test: /pillow|opencv|cv2|滤镜|图像|image|pixel|blur|canvas/i},
  {id: '05', name: '场景与图表组件', test: /chart|echarts|d3|plot|图表|graph|dashboard/i},
  {id: '06', name: '字幕与剪辑工具', test: /subtitle|caption|srt|ass\b|字幕|whisper/i},
  {id: '07', name: '开发预览与动画规范', test: /\b(vite|webpack|lint|preview|dev-?server|cli|debug|test)\b/i},
    {id: '10', name: '网站交互动效（React Bits）', test: /scroll|drag|cursor|hover|parallax|intersectionobserver/i},
  {id: '11', name: '网站界面组件（React Bits）', test: /button|card|modal|tabs|accordion|nav|component/i},
  {id: '12', name: '网站微交互（React Bits）', test: /click|ripple|magnetic|toggle|micro/i},
  {id: '13', name: '网站背景（React Bits）', test: /background|particle|starfield|aurora|gradient|noise/i},
  {id: '14', name: '网页交互与组件', test: /dom|queryselector|addeventlistener|html|css/i}
];

const CAPABILITIES = [
  {id: 'net', label: '网络请求', test: /requests\.|urllib|httpx|axios|fetch\(|http\.get|curl\s/i, level: 'medium'},
  {id: 'fs-read', label: '读取本地文件', test: /readFile|open\([^)]*['"]r|fs\.read|Path\(/i, level: 'low'},
  {id: 'fs-write', label: '写入本地文件', test: /writeFile|open\([^)]*['"]w|\.save\(|fs\.write/i, level: 'low'},
  {id: 'shell', label: '执行系统命令', test: /subprocess|os\.system|child_process|exec\(|spawn\(|Runtime\.getRuntime/i, level: 'high'},
  {id: 'ui', label: '桌面界面', test: /tkinter|pyqt|PySide|electron|winforms|wpf/i, level: 'low'},
  {id: 'gpu', label: 'GPU / 模型推理', test: /torch|cuda|tensorflow|onnx|diffusers/i, level: 'medium'},
  {id: 'secret', label: '涉及密钥', test: /api[_-]?key|secret|token|password/i, level: 'high'}
];

function scoreLanguage(code, hint) {
  if (hint && LANGUAGES.some(l => l.id === hint)) return hint;
  let best = {id: 'python', score: 0};
  for (const [id, patterns] of Object.entries(LANG_SIGNS)) {
    let score = 0;
    for (const p of patterns) if (p.test(code)) score += 1;
    // TypeScript 与 JavaScript 同时命中时，类型语法优先
    if (id === 'javascript' && LANG_SIGNS.typescript.some(p => p.test(code))) score -= 1.5;
    if (score > best.score) best = {id, score};
  }
  return best.score > 0 ? best.id : 'python';
}

function firstMeaningfulLine(code) {
  const lines = code.split(/\r?\n/).slice(0, 24);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const doc = trimmed.match(/^(?:#|\/\/|\/\*|\*|"""|''')\s*(.+?)(?:\*\/|"""|''')?$/);
    if (doc && doc[1] && !/^!|^<?php|^include|^using/i.test(doc[1])) return doc[1].trim();
  }
  return '';
}

function detectCategory(code) {
  for (const rule of CATEGORY_RULES) {
    if (rule.test.test(code)) return rule;
  }
  return {id: '07', name: '开发预览与动画规范'};
}

function detectCapabilities(code) {
  return CAPABILITIES.filter(c => c.test.test(code)).map(({id, label, level}) => ({id, label, level}));
}

function collectTags(code, language) {
  const tags = new Set([language]);
  const imports = code.match(/(?:^|\n)\s*(?:import|from|using|require|#include)\s+([^\n;]+)/g) || [];
  for (const raw of imports.slice(0, 8)) {
    const name = raw.replace(/^\s*(import|from|using|require|#include)\s+/, '').split(/[\s,;.{]/)[1] ||
      raw.replace(/^\s*(import|from|using|require|#include)\s+/, '').split(/[\s,;.{]/)[0];
    if (name && /^[a-zA-Z][\w.-]{1,20}$/.test(name)) tags.add(name.toLowerCase());
  }
  const words = code.toLowerCase().match(/\b(video|audio|image|canvas|three|react|chart|cli|api|pdf|zip|ffmpeg|shader|map|font|color)\b/g) || [];
  for (const w of words.slice(0, 6)) tags.add(w);
  return [...tags].slice(0, 7);
}

export function analyzeCode({name = '', language = '', code = '', description = ''}) {
  const source = String(code || '');
  const lang = LANGUAGES.find(l => l.id === scoreLanguage(source, language)) || LANGUAGES[0];
  const category = detectCategory(source);
  const capabilities = detectCapabilities(source);
  const tags = collectTags(source, lang.label);
  const docLine = firstMeaningfulLine(source);
  const summary = (description || docLine || `${lang.label} 写的自定义技能，运行于 ${lang.runtime}。`).trim().slice(0, 160);
  const base = (name || 'my-skill')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  /* 纯中文名字无法作为调用名，退化成可读的 ASCII 短标识 */
  const slug = base || `skill-${Date.now().toString(36).slice(-5)}`;

  const risks = capabilities
    .filter(c => c.level === 'high')
    .map(c => `${c.label}：运行前请确认代码来源可信`);
  if (/eval\(|Function\(|exec\(/i.test(source)) risks.push('动态执行代码：存在被注入的风险');

  const signals = [];
  if (source) signals.push(`识别到 ${source.split(/\r?\n/).length} 行 ${lang.label}`);
  const patterns = LANG_SIGNS[lang.id] || [];
  const hits = patterns.filter(p => p.test(source)).length;
  if (hits) signals.push(`命中 ${hits}/${patterns.length} 个语言特征`);
  if (capabilities.length) signals.push(`能力：${capabilities.map(c => c.label).join('、')}`);
  if (category.id) signals.push(`归类到「${category.name}」`);

  const confidence = Math.min(0.97, 0.52 + hits * 0.08 + (description ? 0.06 : 0) + (capabilities.length * 0.03));

  const record = {
    name: name || 'my-skill',
    slug,
    language: lang.id,
    languageLabel: lang.label,
    ext: lang.ext,
    runtime: lang.runtime,
    categoryId: category.id,
    categoryName: category.name,
    summary,
    tags,
    capabilities,
    risks,
    signals,
    confidence: Number(confidence.toFixed(2)),
    lineCount: source ? source.split(/\r?\n/).length : 0,
    bytes: new Blob([source]).size,
    createdAt: Date.now()
  };
  record.manifest = buildSkillMd(record, source);
  return record;
}

export function buildSkillMd(record, code = '') {
  const lines = [
    '---',
    `name: ${record.slug}`,
    `description: ${record.summary.replace(/\s+/g, ' ')}`,
    `language: ${record.languageLabel}`,
    `runtime: ${record.runtime}`,
    `category: ${record.categoryName}`,
    `tags: ${record.tags.join(', ')}`,
    '---',
    '',
    `# ${record.name}`,
    '',
    record.summary,
    '',
    '## 运行环境',
    '',
    `- 语言：${record.languageLabel}`,
    `- 运行时：${record.runtime}`,
    `- 入口文件：main.${record.ext}`,
    '',
    '## 能力与依赖',
    '',
    ...(record.capabilities.length
      ? record.capabilities.map(c => `- ${c.label}（${c.level === 'high' ? '需谨慎' : '常规'}）`)
      : ['- 纯计算，无外部依赖']),
    '',
    '## 使用方式',
    '',
    '```' + 'bash',
    `node main.${record.ext}   # 或用对应运行时执行`,
    '```',
    '',
    '## 识别记录',
    '',
    `- 由 suifeng 识别，置信度 ${Math.round(record.confidence * 100)}%`,
    ...record.signals.map(s => `- ${s}`),
    ''
  ];
  if (record.risks.length) {
    lines.push('## 注意事项', '', ...record.risks.map(r => `- ${r}`), '');
  }
  if (code) {
    lines.push('## 源码预览', '', '```' + record.language, code.slice(0, 4000), '```', '');
  }
  return lines.join('\n');
}

/* ── 技能检索 ─────────────────────────────────────────────── */

export function searchSkills(catalog, query, limit = 6) {
  if (!catalog || !Array.isArray(catalog.skills)) return [];
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/[\s,，、]+/).filter(t => t.length > 1);
  const scored = [];
  for (const skill of catalog.skills) {
    const haystack = `${skill.name} ${skill.callName} ${skill.description} ${skill.category} ${(skill.tags || []).join(' ')}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (!term) continue;
      if (haystack.includes(term)) score += term.length > 3 ? 3 : 2;
      if (String(skill.name).toLowerCase().includes(term)) score += 3;
    }
    if (score > 0) scored.push({skill, score});
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map(x => x.skill);
}

/* ── 对话引擎 ─────────────────────────────────────────────── */

const INTENTS = [
  {
    id: 'greet',
    test: /^(hi|hello|hey|你好|在吗|嗨|哈喽)[\s!！。?？]*$/i,
    reply: () => '我在。我是 suifeng，这个站点自己的 Agent。\n\n我可以：\n· 在 262 个技能里帮你找东西\n· 读你上传的代码，判断语言和用途，生成 SKILL.md\n· 解释沙盒、账号、接入外部模型的机制\n\n想从哪一步开始？',
    chips: ['帮我找个技能', '怎么创建一个技能', '沙盒是什么']
  },
  {
    id: 'who',
    test: /你(是|叫)谁|who are you|介绍一下你自己|suifeng/i,
    reply: () => 'suifeng，随风的「随」——这个站点内置的识别 Agent。\n\n我不是云端大模型，默认在浏览器本地跑：读代码、归类技能、检索档案室，都不上传任何内容。你也可以在右侧「接入其他智能体」里，把对话转给 ChatGPT、Claude、DeepSeek 这些外部模型，我会负责把上下文递过去。',
    chips: ['怎么接入其他模型', '你能识别什么代码']
  },
  {
    id: 'sandbox',
    test: /沙盒|隔离|sandbox|数据.*(存|放)|隐私/i,
    reply: () => '每个账号一个沙盒，互不串门。\n\n· 站点源码和技能目录是只读的，谁都改不到\n· 你的收藏、最近查看、草稿、上传的技能包、Agent 设置，都写在 `tmy.sbx.v1.<沙盒编号>` 这个命名空间里\n· 同一个浏览器换账号登录，看到的是另一个沙盒，数据不互通\n· 技能包存在 IndexedDB，按 owner 归属\n\n因为纯静态站没有服务器，「隔离」是浏览器内的命名空间隔离。接上后端之后，这一层直接换成服务端租户隔离。',
    chips: ['怎么导出沙盒', '登录会过期吗']
  },
  {
    id: 'session',
    test: /登录.*(过期|失效|多久)|免登录|保持登录|有效期|自动登录/i,
    reply: () => '默认永久有效。\n\n登录状态写在 `localStorage`（不是关掉标签页就消失的 `sessionStorage`），同一个浏览器再打开会直接认出账号，跳过人机验证和验证码。只有手动点「退出登录」才会清除。\n\n换浏览器、换设备、开无痕窗口，等于换了一台机器，需要重新登录——因为账号目前只存在本机。',
    chips: ['沙盒是什么', '怎么退出登录']
  },
  {
    id: 'upload',
    test: /上传|提交|两份|识别.*(skill|技能)|代码.*(变成|转).*技能/i,
    reply: () => '在「创建」页提交时，会同时生成两份：\n\n1. **沙盒副本** —— 一个标准 ZIP，里面是 `SKILL.md` + 源码，直接进你的技能档案室，点开就能看、能下载、能再导入\n2. **识别副本** —— suifeng 读一遍代码，产出语言、运行时、分类、能力、风险、置信度，作为这个技能的索引元数据\n\n两份都只写进你自己的沙盒。别人看不到，也影响不到站点本身。',
    chips: ['去创建页看看', '怎么导入 ZIP']
  },
  {
    id: 'create',
    test: /创建|做一个|写一个|新建|开发.*技能|create/i,
    reply: () => '去「创建」页：\n\n· 选运行时（Python / C++ / C# / Java / Go / Rust / JS / TS / HTML / Shell / SQL）\n· 写代码，或从模板起步\n· 想用本地编辑器，可以导出工程包在 VS Code 里打开，写完再贴回来\n· 提交后自动生成两份（沙盒副本 + suifeng 识别副本）\n\n你要是先想清楚做什么，可以告诉我用途，我给你一个骨架。',
    chips: ['帮我起个骨架', '去创建页看看']
  },
  {
    id: 'connect',
    test: /接入|其他(智能体|模型|agent)|api|插件|模型|chatgpt|claude|deepseek|kimi|豆包|通义|文心|智谱|混元/i,
    reply: () => '右侧「接入其他智能体」支持两种方式：\n\n· **API**：填 endpoint / model / key，OpenAI 兼容协议的直接可用，对话会转给那个模型\n· **插件**：Cursor、Copilot、VS Code、Claude Code、Coze、Dify 这类，记录接入信息并给出配置片段\n\n密钥只存在你自己的沙盒里，不会上传到本站（本站也没有服务器可上传）。注意：浏览器直连第三方 API 可能被 CORS 拦，被拦时我会自动退回本地引擎回答。',
    chips: ['支持哪些模型', 'API 怎么填']
  },
  {
    id: 'skills',
    test: /技能库|有哪些|多少(个|种)|分类|目录|推荐|找一?个/i,
    reply: (ctx) => {
      const total = ctx.catalog?.total ?? '262';
      const cats = ctx.catalog?.categories?.length ?? 14;
      const names = (ctx.catalog?.categories || []).slice(0, 6).map(c => `· ${c.name}（${c.count}）`).join('\n');
      return `档案室里现在有 ${total} 个技能、${cats} 个分类：\n\n${names}\n……\n\n告诉我你想做什么，我直接给你挑几个，或者去「技能」页按分类翻。`;
    },
    chips: ['我想做视频', '我想做网页动效']
  },
  {
    id: 'import',
    test: /导入|zip|安装技能/i,
    reply: () => '技能页右上角「导入技能 ZIP」，规则很简单：\n\n· 一个 ZIP 里**有且只有一个** `SKILL.md`\n· `SKILL.md` 的 frontmatter 必须有 `name:`，只能包含字母、数字、`-`、`_`\n· 单个 ZIP 小于 50 MB\n\n导入后归到「我的新技能」，只存在你自己的沙盒里。',
    chips: ['怎么创建一个技能', '沙盒是什么']
  },
  {
    id: 'thanks',
    test: /谢谢|感谢|thx|thanks/i,
    reply: () => '不客气。有新代码要认，随时丢给我。',
    chips: ['帮我找个技能', '去创建页看看']
  }
];

function fallbackReply(message, ctx) {
  const hits = searchSkills(ctx.catalog, message, 4);
  if (hits.length) {
    const list = hits.map(s => `· ${s.name} —— ${s.category}`).join('\n');
    return {
      text: `按「${message}」在档案室里翻到这些：\n\n${list}\n\n要我把它们打包，还是打开某一个看用法？`,
      chips: ['打开技能库', '再找几个'],
      skills: hits.map(s => ({id: s.id, name: s.name, category: s.category}))
    };
  }
  return {
    text: `这句话超出了我本地规则的范围——我不想编一个假答案给你。\n\n我能确定处理的：技能检索、代码识别、SKILL.md 生成、沙盒与登录机制、外部模型接入。\n\n如果你想要真正的自由对话，去右侧接一个模型（DeepSeek、通义、Kimi 都行），把 key 填进你自己的沙盒，我就把话转给它。`,
    chips: ['怎么接入其他模型', '沙盒是什么', '帮我找个技能']
  };
}

export function chat(message, ctx = {}) {
  const text = String(message || '').trim();
  if (!text) return {text: '说点什么？', chips: []};
  for (const intent of INTENTS) {
    if (intent.test.test(text)) {
      const out = intent.reply(ctx);
      return typeof out === 'string' ? {text: out, chips: intent.chips || []} : out;
    }
  }
  const out = fallbackReply(text, ctx);
  return {text: out.text, chips: out.chips || [], skills: out.skills || []};
}

/* ── 外部智能体接入 ───────────────────────────────────────── */

export const CONNECTORS = [
  {id: 'openai', name: 'ChatGPT', vendor: 'OpenAI', mode: 'api', endpoint: 'https://api.openai.com/v1', model: 'gpt-4o-mini', compatible: true},
  {id: 'claude', name: 'Claude', vendor: 'Anthropic', mode: 'api', endpoint: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-20250514', compatible: false},
  {id: 'gemini', name: 'Gemini', vendor: 'Google', mode: 'api', endpoint: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-2.0-flash', compatible: false},
  {id: 'deepseek', name: 'DeepSeek', vendor: '深度求索', mode: 'api', endpoint: 'https://api.deepseek.com/v1', model: 'deepseek-chat', compatible: true},
  {id: 'qwen', name: '通义千问', vendor: '阿里云', mode: 'api', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', compatible: true},
  {id: 'ernie', name: '文心一言', vendor: '百度', mode: 'api', endpoint: 'https://qianfan.baidubce.com/v2', model: 'ernie-4.0-8k', compatible: true},
  {id: 'doubao', name: '豆包', vendor: '字节跳动', mode: 'api', endpoint: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-pro-32k', compatible: true},
  {id: 'kimi', name: 'Kimi', vendor: '月之暗面', mode: 'api', endpoint: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', compatible: true},
  {id: 'zhipu', name: '智谱 GLM', vendor: '智谱 AI', mode: 'api', endpoint: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash', compatible: true},
  {id: 'hunyuan', name: '腾讯混元', vendor: '腾讯', mode: 'api', endpoint: 'https://api.hunyuan.cloud.tencent.com/v1', model: 'hunyuan-turbo', compatible: true},
  {id: 'ollama', name: 'Ollama', vendor: '本地模型', mode: 'api', endpoint: 'http://127.0.0.1:11434/v1', model: 'qwen2.5', compatible: true},
  {id: 'cursor', name: 'Cursor', vendor: 'Anysphere', mode: 'plugin', compatible: false, plugin: 'VS Code 扩展 / 本地 IDE'},
  {id: 'copilot', name: 'GitHub Copilot', vendor: 'GitHub', mode: 'plugin', compatible: false, plugin: 'VS Code / JetBrains 扩展'},
  {id: 'vscode', name: 'VS Code', vendor: 'Microsoft', mode: 'plugin', compatible: false, plugin: 'code . / 扩展'},
  {id: 'claude-code', name: 'Claude Code', vendor: 'Anthropic', mode: 'plugin', compatible: false, plugin: 'CLI'},
  {id: 'coze', name: '扣子 Coze', vendor: '字节跳动', mode: 'plugin', compatible: false, plugin: 'Bot 插件'},
  {id: 'dify', name: 'Dify', vendor: '开源', mode: 'api', endpoint: 'https://api.dify.ai/v1', model: 'app', compatible: false}
];

export function connectorById(id) {
  return CONNECTORS.find(c => c.id === id) || null;
}

/* OpenAI 兼容接口调用；失败时抛出可读错误，由页面回退到本地引擎 */
export async function callRemote(connection, messages, {timeout = 45000} = {}) {
  if (!connection || !connection.endpoint) throw new Error('还没有配置可用的接口');
  if (!connection.compatible) throw new Error(`${connection.name} 不是 OpenAI 兼容协议，请在「插件」里按说明接入`);
  const url = connection.endpoint.replace(/\/+$/, '') + '/chat/completions';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(connection.key ? {Authorization: `Bearer ${connection.key}`} : {})
      },
      body: JSON.stringify({
        model: connection.model,
        messages,
        temperature: 0.6,
        max_tokens: 800
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`接口返回 ${response.status}${detail ? '：' + detail.slice(0, 120) : ''}`);
    }
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text;
    if (!content) throw new Error('接口返回里没有内容');
    return String(content);
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('接口响应超时');
    if (error instanceof TypeError) throw new Error('浏览器直连被拦截（CORS 或网络不可达）');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/* ── 技能包结构（供创建页打包） ───────────────────────────── */

export function packageEntries(record, code) {
  return {
    'SKILL.md': record.manifest,
    [`main.${record.ext}`]: code,
    'README.md': [
      `# ${record.name}`,
      '',
      record.summary,
      '',
      `- 语言：${record.languageLabel}（${record.runtime}）`,
      `- 分类：${record.categoryName}`,
      `- 识别：suifeng · 置信度 ${Math.round(record.confidence * 100)}%`,
      `- 生成时间：${new Date(record.createdAt).toLocaleString('zh-CN', {hour12: false})}`,
      '',
      '把整个文件夹放进技能库的 `skills/` 目录，或用「导入技能 ZIP」直接导入。',
      ''
    ].join('\n')
  };
}

export function vscodeScaffold(record, code) {
  const folder = record.slug;
  return {
    [`${folder}/main.${record.ext}`]: code,
    [`${folder}/SKILL.md`]: record.manifest,
    [`${folder}/.vscode/tasks.json`]: JSON.stringify({
      version: '2.0.0',
      tasks: [{
        label: `run ${record.slug}`,
        type: 'shell',
        command: record.language === 'python' ? `python main.${record.ext}`
          : record.language === 'javascript' ? `node main.${record.ext}`
          : record.language === 'typescript' ? `npx tsx main.${record.ext}`
          : record.language === 'html' ? `start main.${record.ext}`
          : `echo "为 ${record.languageLabel} 配置运行命令"`,
        problemMatcher: []
      }]
    }, null, 2),
    [`${folder}/.vscode/settings.json`]: JSON.stringify({
      'files.encoding': 'utf8',
      'editor.tabSize': 2
    }, null, 2)
  };
}

/* ── 直接写 SKILL.md 的模式 ───────────────────────────────── */

const FENCE_LANG = {
  py: 'python', python: 'python', js: 'javascript', javascript: 'javascript',
  ts: 'typescript', typescript: 'typescript', cpp: 'cpp', 'c++': 'cpp',
  cs: 'csharp', csharp: 'csharp', java: 'java', go: 'go', rust: 'rust',
  html: 'html', sh: 'shell', bash: 'shell', shell: 'shell', sql: 'sql', json: 'json'
};

export function skillMdTemplate(name = 'my-skill') {
  return `---
name: ${name}
description: 一句话说明这个技能解决什么问题。
tags: 自定义
---

# ${name}

## 什么时候用

- 场景一
- 场景二

## 怎么做

1. 第一步
2. 第二步

## 示例

\`\`\`python
print("hello orbit")
\`\`\`
`;
}

export function analyzeSkillMd(fallbackName, markdown) {
  const md = String(markdown || '');
  const nameMatch = md.match(/^name:[ \t]*["']?([^\r\n"']+)/m);
  const descMatch = md.match(/^description:[ \t]*["']?([^\r\n]+)/m);
  const fence = md.match(/```([a-zA-Z+#]*)\s*\n([\s\S]*?)```/);
  const code = fence ? fence[2] : '';
  const fenceLang = fence && fence[1] ? FENCE_LANG[fence[1].toLowerCase()] || '' : '';
  const rawName = (nameMatch ? nameMatch[1].trim() : '') || fallbackName || 'my-skill';

  const rec = analyzeCode({
    name: rawName,
    language: fenceLang,
    code: code || md,
    description: descMatch ? descMatch[1].trim() : ''
  });

  const slugBase = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 42);
  rec.mode = 'skillmd';
  rec.manifest = md;
  rec.name = rawName;
  rec.slug = slugBase || rec.slug;
  rec.code = code;
  rec.ext = code ? rec.ext : 'md';
  rec.languageLabel = code ? rec.languageLabel : 'Markdown';
  rec.runtime = code ? rec.runtime : '文档（无需运行）';
  rec.lineCount = md.split(/\r?\n/).length;
  rec.bytes = new Blob([md]).size;
  rec.tags = [...new Set(['skill.md', ...rec.tags])].slice(0, 7);
  return rec;
}

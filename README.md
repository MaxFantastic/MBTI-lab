# TYPE · MBTI — 轻量人格测评

极简 **Apple HIG × 瑞士网格** 风格的纯静态 MBTI 测评网页。28 道日常情境直觉题，约 3 分钟完成，支持自动深浅色、离线使用、iPhone 主屏幕 PWA 安装，以及一键生成 `1080 × 1440` 高清「人格档案卡片」PNG。

## 功能亮点

- **28 题轻量测评**：4 个维度各 7 题（正反向均衡、交替排布），7 级李克特量表，支持桌面键盘 `1`–`7` 选择、`←` 返回上一题。
- **断点续测 & 本地隐私**：作答进度和最近一次结果仅保存在浏览器 `localStorage`，不上传任何服务器。
- **一键生成人格档案卡片（PNG）**：支持「浅色画报 / 深色暗房」双版式与可选署名，输出 `1080 × 1440` 高清图片；iPhone 端支持系统分享菜单存储图像，也支持长按预览图直接存图。
- **纯静态分享链接**：结果自动编码在 URL Hash（如 `#r=ENTJ-74-68-81-62`），发给好友即可直接查看你的档案卡片并一键开启测试。
- **iPhone Safari & PWA 独立适配**：含 `manifest.webmanifest`、`sw.js` 离线缓存、全相对路径 `./`、安全区适配和自动深浅色。

## 项目结构

```text
mbti-lab/
├── index.html               # 语义化单页结构与 PWA 元信息
├── styles.css               # Apple HIG × 瑞士网格样式表（自动深浅色）
├── manifest.webmanifest     # PWA 安装清单（全相对路径）
├── sw.js                    # Service Worker 离线缓存
├── data/
│   ├── questions.js         # 28 道均衡中文题库
│   └── types.js             # 16 型人格完整档案与四气质配色
├── js/
│   ├── scoring.js           # 计分引擎、Hash 编解码与几何徽章 SVG
│   ├── card-generator.js    # 1080×1440 Canvas PNG 分享卡生成器
│   └── app.js               # 路由、本地存档、键盘快捷键与分享弹窗
└── icons/                   # SVG 与 180 / 192 / 512 PNG 应用图标
```

## 部署到 GitHub Pages

1. 在 GitHub 新建一个公开仓库（例如 `mbti-test`）。
2. 将本目录内的全部文件推送到仓库根目录（`main` 分支）。
3. 打开仓库 **Settings → Pages**：
   - **Source**：选择 `Deploy from a branch`
   - **Branch**：选择 `main` 与 `/ (root)`
   - 点击 **Save**
4. 等待约 1 分钟，访问 `https://<你的用户名>.github.io/<仓库名>/` 即可使用。

> 所有资源均采用相对路径 `./`，无论部署在个人主页根目录还是项目子路径都能正常运行。

## 在 iPhone 上添加到主屏幕

1. 用 iPhone **Safari** 打开已部署的 GitHub Pages 地址。
2. 点击底部 **分享** 按钮 → 选择 **添加到主屏幕** → 点击 **添加**。
3. 从主屏幕图标打开后即可全屏独立体验，支持离线打开与原生存储卡片图片。

## 本地预览

无需安装任何依赖，直接用任意静态服务器预览即可（直接双击 `index.html` 也能答题和看结果，但 Service Worker 离线缓存需通过 HTTP 访问）：

```bash
python -m http.server 8765
# 然后访问 http://localhost:8765
```

## 免责声明

本测评用于日常自我探索与轻松交流参考，不构成专业心理评估或医学诊断。

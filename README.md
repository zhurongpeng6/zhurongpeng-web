# 个人网站与互动作品集

## 目录结构

```text
网页/
├── public/                 网站全部上线内容（Vercel 直接发布此目录）
│   ├── index.html          网站首页入口
│   ├── works.html          作品卡带列表（含全部 6 个作品）
│   ├── profile.html        关于页
│   ├── life.html           生活页
│   ├── visual-lab.html     动态视觉实验室
│   ├── works/              独立 3D / 互动作品目录
│   │   ├── aurora-christmas.html   SLOT 06 · 快看圣诞树（粉极光冰湖微缩景观）
│   │   ├── christmas-tree/         SLOT 05 · 手势交互圣诞树
│   │   ├── rainy-convenience.html  SLOT 04 · 雨夜便利店街角
│   │   └── gargantua.html          SLOT 03 · GARGANTUA 黑洞
│   ├── projects/           子项目（如今日灵感盲盒）
│   ├── assets/             图片与封面缩略图资源
│   └── vendor/             本地离线库（Three.js 等）
├── docs/                   项目产品说明与迭代记录
├── archive/                历史归档（不参与线上发布，安全保留备查）
│   ├── sources/            单作品原始开发备份（手势圣诞树源码、雨夜便利店原稿）
│   ├── design-specs/       历史 StyleKit 视觉规范文件
│   └── qa/                 历史自动化校验脚本与截图
├── server.js               本地静态预览服务
├── package.json            项目配置
└── vercel.json             Vercel 部署配置
```

## 快速打开

- **直接本地双击打开**：打开 `public/index.html` 或 `public/works.html`（单文件作品如《快看圣诞树》《GARGANTUA 黑洞》《雨夜便利店街角》均已支持 `file://` 直接运行）。
- **本地启动服务（推荐，完整支持摄像头/API 路由）**：
  ```bash
  npm start
  ```
  启动后访问 `http://localhost:3000`。

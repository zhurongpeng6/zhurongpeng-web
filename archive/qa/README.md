# 本地验证记录

## 个人主页改版（2026-10-13）

- `profile-verify.cjs`：个人主页、实验室和盲盒的浏览器验证。
- `profile-results.json`：本次检查结果；`profile-*.png` 为页面截图。
- 覆盖 1440、1920、390、320 像素宽度，导航、可见键盘焦点、减少动态效果、转盘切换与拖动、盲盒分类抽取与收藏/完成记录持久化、项目返回入口及现有 HTML 页面链接。
- 默认从本地文件打开，可设置 `PREVIEW_URL=http://127.0.0.1:3001/` 测试预览服务。
- 以下记录为先前实验室版本的验证，不代表本次重新进行性能对比。历史脚本中的转盘首页应使用 `visual-lab.html`。

- `results.json`：三种宽度、20 条路由、交互、动画生命周期与性能原始结果。
- `extra-results.json`：触摸、盘外滚动、取消、捕获丢失与静态可见性结果。
- `home-1440.png`、`home-1920.png`、`home-390.png`：首页截图。
- `reduced-*.png`：减少动态效果模式截图。
- `baseline.zip` / `baseline/`：版本 `8d32a2b` 的只读测试副本，不是运行时资源。

测试命令：`node qa/verify.cjs` 与 `node qa/extra.cjs`。脚本当前引用这台电脑的预装 Playwright 路径，并使用本机 Chrome；迁移电脑时需修改 require 路径并安装浏览器。主测试需要 baseline/public 中的旧文件。测试打开 file:// 页面，不依赖运行服务器。

性能为同环境短时对比；rAF 频率与 60 Hz 动画更新频率不同。具体解释见根目录的优化说明。

## 纯白极简版本（2026-10-15）

- 当前验证脚本：`premium-verify.cjs`，依赖本地 3001 端口服务。
- 当前结果：`premium-results.json`。
- 页面截图：`premium-1920.png`、`premium-1440.png`、`premium-768.png`、`premium-390.png`、`premium-320.png`、`premium-scroll.png`。
- 资源生成脚本：`premium-capture.cjs`，输出公开项目实景图和三维装置后备图。
- 原 profile/effects 脚本和结果属于 v0.1；首页结构变化后不再用于当前版验收。

## 液态玻璃融合版（2026-11-16）

- 主页融入液态玻璃风格：纸面底色、悬浮玻璃胶囊底栏（Chromium 默认 SVG 边缘位移折射，其他浏览器磨砂降级）、作品区深海场景与清透玻璃按钮、着色玻璃短菜单、实色阅读卡片；110ms 按压 / 拖动伸展 / 420ms 回弹；尊重减少动态与减少透明度。
- 新增 `glass-verify.cjs`：折射默认开启与降级、按压回弹、拖动选中片跟手与释放跳转、菜单键盘操作、清透/磨砂同位置对比（`glass-refract.png` / `glass-frosted.png` / `glass-dark.png`）、移动端底栏点按。结果：`glass-results.json`。
- `premium-verify.cjs` 全量回归通过；其中导航选择器改为 `.glass-dock nav` 以适配双导航。
- 已知浏览器行为：Chromium 在“指针捕获 + 横向移动 + 背景滤镜合成层”组合下会取消指针流，故底栏手势不使用 setPointerCapture，并在鼠标/笔 pointerdown 时 preventDefault；触摸保留 pan-y 原生纵向滚动。

## 版式契约重排（2026-11-17）

- 按风格参考的版式契约重排主页，文字内容逐字保留：56px 展示标题 / 40px 区块标题 / 28px 卡题 / 20px 描述 / 16、14、12 正文与标签层级；1120 版心、88 区块间距、24 卡片内边距与圆角、28 菜单圆角；系统字体栈。
- 首屏改为左文右图两栏：右侧为带等高线细节的场景画布（三维装置改为指针视差，不再绑定长滚动）；玻璃只悬浮于首屏画布与深海作品区两个场景，底栏明暗随场景切换；学习与生活均为实色阅读卡。
- `premium-verify.cjs` 与 `glass-verify.cjs` 全量通过；滚动渲染断言改为指针视差断言，底栏明暗断言改为按场景几何计算的确定滚动位置。

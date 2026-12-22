# leteyu.github.io

欲（leteyu）的全新个人博客，原生 HTML / CSS / ES6 零构建实现，直接由 GitHub Pages 从 `master` 分支托管。

- 在线访问：https://leteyu.github.io/

## 技术特性

- **零构建纯静态博客**：完全舍弃旧版 Hexo + Bulma + jQuery 模板，文章数据集中在 `posts.js`，新增文章只需追加一条记录并推送即可。
- **单页阅读器与 Hash 路由**：支持 `#/post/<slug>` 独立文章链接、顶部阅读进度条、代码块、上下篇导航与一键复制链接。
- **现代交互与双主题**：Obsidian 深色 / 暖白浅色双主题切换、桌面端指针跟随径向光晕（`@media (hover: hover) and (pointer: fine)` 隔离）、零延迟 `⌘K` 全局搜索与命令面板。
- **移动端原生细节**：头像从 7.3 MB 压缩至 13 KB，适配 `viewport-fit=cover` 安全区、动态 `theme-color` 状态栏与防 iOS 输入框自动缩放。

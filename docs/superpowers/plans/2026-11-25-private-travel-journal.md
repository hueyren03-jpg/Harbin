# 私人旅行日记首版 Implementation Plan

> 已被用户纠正：文字日记首页取消，改回纯地图；照片功能和原库保留，入口移到地点模型旁。后续按《Phase 3 — 地图内的地点模型查看器》执行。

> **For agentic workers:** Use superpowers-executing-plans to implement and verify one slice at a time.

**Goal:** 安卓网页按行程地点存入照片并打卡，索菲亚教堂有可重播的雪夜 3D 场景。

**Architecture:** 日记成为首页，旧地图保留入口。照片在前端解码、缩放并保存到当前来源的 IndexedDB；用行程日期和地点 ID 分隔。雪夜场景按需载入 Three.js；无 WebGL 用同一场景的封面，减少动态时不驱动镜头。

**Tech Stack:** React、Vite、TypeScript、Three.js、IndexedDB、Playwright。

**Spec:** Vault 中《东北旅行地图网站_工作流计划》的当前目标和新优先顺序；本次对话按单设备默认继续。

## Constraints

- 安卓网页，不公开、不上云、不发出照片请求；仍需能打开原本的预览地址。
- 使用已有行程；视觉是风格化微缩场景，并非照片自动建模或精确复原。
- 不改变个人照片原件或确认未定行程。

## Slices

- [x] 日记首页 + 照片打卡：Android 模拟浏览器验证保存、刷新、地点隔离、删除、拒绝无效图。在 `src/journal` 实现存储和交互；保留旧地图及地点直达路径。
- [x] 雪夜重播：在同个浏览器验证播放按钮、静态回退及减少动态。用 `src/journal/sophia-scene.ts` 生成原创建筑部件、灯光和雪，完成可重播的镜头运动。
- [x] 核验手机和桌面截图、完整测试和构建；在原计划及 README 记录使用、存储边界及尚未实现项。

验证：19 项单元测试和 19 项 Chrome 浏览器测试通过；构建成品通过桌面和 320px 模拟安卓的普通 HTTP 预览，合成图片刷新后仍在，未观察到外部请求。未使用个人照片，未启动公网服务或访问安卓真机。

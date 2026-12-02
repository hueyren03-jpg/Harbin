# 白境 · 东北旅行地图

2026 年 12 月 3–13 日 · Phase 1 地图与行程播放验收 · 本地预览，未发布。

## 运行

**只看地图（Windows x64）：** 可以用 Vault 里的 `白境_双击即开_Windows-x64.zip`。全部解压后双击 `Open-WhiteAtlas-Portable.cmd`；运行环境已随包附上，不需要装 Node.js 或运行 npm。保持启动窗口开启；这个免安装包只包含预览成品，继续开发请使用源码包。

**Windows：**双击项目文件夹里的 `Open-WhiteAtlas.cmd`，会启动预览并打开浏览器。请保持启动窗口开启；关闭后本地地址会停止响应。

在 PowerShell 打开本项目目录，运行：

```powershell
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

打开 [全屏地图](http://127.0.0.1:5173/)。不用中国手机号、账号或 API Key；旧高德配置不再需要。

## 地图与面板

首页默认全屏并保留地名、地点标签、路线和地图来源。点「显示面板」展开行程索引、播放栏和底图选项；点「全屏」重新收起。不显示独立「旅途手记」，地图上也不显示照片上传入口；索菲亚教堂的小模型可以进入独立 3D 场景。

- **浅色 / 夜景**：MapLibre 显示 OpenFreeMap 的 OpenStreetMap 街道、地名与路网。参见 [OpenFreeMap 的 MapLibre 接入指南](https://openfreemap.org/quick_start/)。
- **卫星**：[EOxCloudless](https://cloudless.eox.at/) 的 Copernicus Sentinel-2 2025 拼图，不是近期天气、实时路况或街景。通过 [EOX WMTS](https://cloudless.eox.at/documentation/usage) 在浏览器请求当前可见瓦片，按 [CC BY-NC-SA 4.0 条款](https://cloudless.eox.at/license-non-commercial) 用于此本地非商业项目并显示署名。
- **离线**：不请求外部地图组件的瓦片，使用随项目附带的 Natural Earth 示意底图。也可直接打开 `http://127.0.0.1:5173/map?atlas=offline`；在线底图失败时会自动回退，已有路线、相机和播放照常。

播放栏的仪表盘按钮可切换「轻量模式」：保留地图和路线，用等距图形替代独立 3D 占位画布并简化转场。机场在两种模式下都用跑道、航站楼和塔台；暂未确定的机场仍标为待确认。电脑模拟不等于手机真机帧率。

## Phase 1 · 全程导览

普通首页左上角点播放图标即可播放 12/03–12/13，不会展开面板。1× 大约 6 分 11 秒。路线在人物、车辆或飞机经过后才亮起；航班保留金色虚线，结尾按日期分色。点「显示面板」可以暂停、改倍速、拖动进度、跳日或切换底图。12/11 自由行未填入未确定景点。

[浅色全程](http://127.0.0.1:5173/) · [夜景全程](http://127.0.0.1:5173/?atlas=dark) · [12/04 对照样段](http://127.0.0.1:5173/?demo=phase1) · [样段实录](docs/preview/phase1-harbin-pilot.webm)。

## 安卓 Chrome 网页预览

不需要 APK。电脑和安卓手机连同一个**自己信任的 Wi-Fi** 后：

1. 在电脑文件资源管理器里双击 `Open-WhiteAtlas-Phone.cmd`。它会构建网页；如果列出多个网卡，选手机所在的 Wi-Fi。
2. 阅读提示，键入 `y` 并回车。用手机 Chrome 打开窗口打印的完整 `http://…:4177/` 地址。手机不能直接使用电脑的 `127.0.0.1:5173`。
3. 保持窗口开启。预览 20 分钟后停止，也可按 Ctrl+C 提前关掉。临时入口只提供构建成品，不提供源码、Word/Vault 附件或开发服务器，不公开发布。启动期间同一网络中的设备可能访问行程；不要在公用或访客 Wi-Fi 启动。

若手机无法连接，可能是防火墙或访客网络的设备隔离。**不要关闭防火墙或开放公用网络访问。** 可走 [Chrome 的安卓 USB 端口转发](https://developer.chrome.com/docs/devtools/remote-debugging/local-server#case-2-set-up-port-forwarding-through-usb-for-your-android-device)：先用桌面启动器开网页；在电脑 Chrome 的 `chrome://inspect/#devices` 找到已授权调试的手机，在「Port forwarding」加入设备端口 `5173` → `localhost:5173`，再从手机 Chrome 打开 `http://localhost:5173/`。试完关闭 USB 调试。

真机验收时，确认地图文字可见，再展开面板试播、跳日和切换底图；真机帧率尚未验收。

## 索菲亚教堂 · 3D 打卡试点

1. 地图在 12/04 点选「索菲亚教堂」，再点小模型上的「进入」。也可[先聚焦索菲亚教堂](http://127.0.0.1:5173/place/sophia?atlas=offline&day=12.04)，再点小模型。
2. 从高处俯看雪夜教堂。拖动绕建筑旋转，电脑滚轮缩放，手机双指缩放；点路上的箭头前进或后退。点「正门」或「进入教堂」进入敞顶室内。点页面左上角「地图」回到原点位。
3. 点建筑上方的「打卡照片」，再选择照片。支持多选和追加，室内与室外分开；网站不设总张数上限。现支持 JPG、PNG 和 WebP（原图单张最大 20 MB）；只存压缩后的副本，原图请留在相簿。

照片只存在**当前浏览器和网站地址**，不上传、不跨设备同步。安卓照片要下次继续看到，请用同一浏览器打开同一地址；换电脑、换手机、清理站点数据或改用不同内网地址都不会带过去。当前手机入口是局域网预览；它并不是旅途中可从任意网络打开的已发布网址。两个模型约 22 MB 和 21 MB，各在进入对应场景时加载。

## 既有地点详情

- 点地图标记或当天列表中的地点：桌面在行程侧栏打开详情，手机在底部打开抽屉。有行程记录时显示日期、备注、到达方式与已知来源；没有确认的点位继续标注，不补写酒店或航班信息。
- 点日期进入当天视图，只显示当天路线和地点；「全程总览」或「自由探索」可回到全程地图。
- [打开索菲亚教堂在地图上的位置](http://127.0.0.1:5173/place/sophia?day=12.04)。先显示地图与既有地点详情；点小模型后才打开模型查看器。地址只在对应本地预览仍运行、设备可以访问时有效，不是公开链接。

## 驾车路线

- 已将 23/29 段驾车的 [OSRM](https://routing.openstreetmap.de/about.html) 规划几何储存在 `src/data/routes.osrm.json`。浏览器播放读取本地缓存，不向路由服务发起新请求。
- 另 6 段仍用虚线。「行程索引 → 路段核对」可筛选并点击高亮；有路网和点位已确认是两回事。
- 12/09 的城镇驾车以北景区游客集散中心为界，景区接驳与游览顺序是示意，没把山门、天池或瀑布作为普通驾车端点。核对依据：[管委会接驳说明](https://www.changbaishan.gov.cn/zwgk/zwdt/zbsyw/202601/t20260105_269390.html)、[运营方线路图](https://static.sse.com.cn/stock/disclosure/announcement/c/202401/603099_20240105_ZATX.pdf)、[OpenStreetMap 的集散中心点位](https://www.openstreetmap.org/way/1233993575)。
- 酒店、上海机场和部分活动点仍未确认，即使有道路几何也只是从临时点位出发的规划，不代表实际行程或冬季通行情况。
- 更新前可用 `npm.cmd run routes -- --dry-run` 查看缓存情况；`npm.cmd run routes` 在本地计算尚无有效缓存的段，按 [FOSSGIS 公共服务政策](https://routing.openstreetmap.de/about.html) 限速。勿用于公开站点或定时刷新。只处理不带待确认标记的点位可加 `--only-confirmed`；脚本不提交地点名称或订单信息。仅更新指定路段时可重复传入 `--leg=路段ID`。

## 行程与核对

- 顺序来自 `12.3-12 游玩方案.docx` 和 Obsidian 的《东北旅行地图网站_工作流计划》。12/11 不预设景点。
- 初始点位为 WGS84 手工示意，未作实地核对。离线示意底图来自 [Natural Earth](https://www.naturalearthdata.com/downloads/50m-physical-vectors/)；可用 `scripts/make-atlas.py` 重建。
- 其余地点保留原占位方块；仅索菲亚开放实景和本机打卡试点。云同步及视频导出未接入。

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run test:browser
```

浏览器测试用本机 Chrome，外部服务故障用模拟验证。如果浏览器没有 WebGL，底图回退到示意地图，3D 标记回退到等距矢量图。

# TOVA 空间智能产品网站

[在线访问 TOVA](https://jjzhang0.github.io/CTB_TOVA_WEBSITE/) · [查看部署记录](https://github.com/JJZHANG0/CTB_TOVA_WEBSITE/actions/workflows/pages.yml)

这是一个中英双语的 React、TypeScript 和 Three.js 网站。源代码、原始品牌素材、iOS 截图、普通话录音、本机预览工具和已构建的网页都在交付包中。解压后保留目录结构。

## 先看成品

从仓库克隆的源码不包含构建产物，请先按下方步骤安装依赖并运行 `npm run build`。使用含 `dist/` 的本地交付包时可以直接预览。

在 Mac 上双击 `双击预览 TOVA.command`。脚本用系统 Python 3 启动只监听本机的临时 HTTP 服务，浏览器会自动打开页面。保持终端窗口开启，用 Control + C 停止服务。其他系统安装 Python 3 后可以在项目目录运行 `python3 scripts/preview.py`。预览使用 `dist/` 中的构建结果，不依赖 npm。请通过 HTTP 打开站点，直接在文件管理器中打开 HTML 无法正确加载根路径资源。

## 本地开发

使用 Node.js 22.12+ 或 24 及 npm。进入包含 package.json 的目录后运行以下命令。

```sh
npm ci
npm run dev
```

开发服务器默认位于 http://127.0.0.1:3000/ 。修改源码会触发热更新。

```sh
npm run lint
npm run build
npm run preview
```

构建会先运行 TypeScript，再生成静态文件，为三个内页生成可直接访问的 HTML 入口、独立标题和说明。重新构建后，双击预览脚本或刷新已经打开的本机预览即可看到新版本。

## 四个页面

- 首页 `/` 展示车站、展馆、咖啡桌与街边站台。可滚动、点击底部场景名称，或在体验区内按左右键。Home 和 End 分别选择首尾场景。选择“体验空间智能”开始车站原声演示。点击“寻找咖啡杯”可依次高亮杯沿、杯身和把手。街边站台后继续滚动，画面收进手机，使用四个按钮查看真实界面。
- 核心功能 `/features` 包含可提问的轴测展厅、门框完整与遮挡的对照、三种相对运动、播报时机和应用录音播放器。距离和深度图用于说明原理，未在网页中调用传感器。
- 关于我们 `/about` 展示匿名访谈、技术方向、研发进展和使用边界。
- 获取体验 `/download` 提供原型状态、设备与佩戴说明、三步开始、常见问题、隐私与安全说明。

## 素材和可访问性

- `public/media/brand/`、`app/`、`voice/`、`scenes/` 和 `diagrams/` 以项目的《TOVA 官网设计》素材包为基础。App 画面为 iOS 模拟器截图，新增的步长设置截图取自本地原型，使用测试数据。手机模型只为截图添加机身、镜面和金属光影。
- 四个三维场景为程序化示意，不能当作现场扫描、精度测量或用户试验记录。中文使用六段项目内置音频，其中展馆距离为应用按原逻辑组合的示例。英文为翻译稿和浏览器语音合成，实际发声取决于设备的英文语音支持。空间记忆的沿途播报（中英文）为火山引擎豆包语音合成示例音频（Vv 音色），随站点内置，试听不直接请求第三方服务。网页不请求相机、麦克风或位置权限。
- 音频默认关闭，支持暂停、继续、停止和重播。切换场景、切换语言、离开页面会停止原音频。文字稿见首页 `/#spatial-text-version` 和功能页 `/features#voice`。
- 右上角的无障碍按钮可切换减少动态效果、高对比度和字体大小，也可跳到文字版。首次访问遵循系统偏好，手动设置和语言保存在当前浏览器中。键盘 Tab 可找到跳过入口。页面顶部显示阅读进度。
- `src/scene/` 包含空间表面采样、行人关节、GLSL 点云和光学扩散。桌面车站约 35.6 万个点，移动端约 18.2 万个点。其余场景在选择后按需生成。后台或离开视口时暂停，低帧率时下调分辨率。无 WebGL 2 时展示项目提供的 WebP，仍可切换场景、阅读和试听。
- 在开发者工具中可用 `window.__TOVA_STATS__` 查看正在渲染的点数、绘制调用和采样帧率。访问 `/?capture=1&t=0.05` 可固定镜头便于截图核对。

## 步数试算

在 [门口测距示例](https://jjzhang0.github.io/CTB_TOVA_WEBSITE/features/#steps) 中输入可选的年龄段、性别和身高，或直接填写实测步长。默认录音固定为每步 65 厘米，试算结果单独显示。估算参考 [Yishun Study 表 3 和表 4](https://doi.org/10.2147/CIA.S270407)。填写身高时按对应组的步长与身高之比估算，否则采用年龄段均值。未选性别时对两组取平均。步长取整后，用示例水平距离 260 厘米除以步长，四舍五入得到步数。网页不会保存或上传输入，收起试算或切换至遮挡状态即清空。

## GitHub Pages

向 `main` 推送后，GitHub Actions 会安装锁定依赖、运行 ESLint、执行生产构建并发布 `dist/`。也可以在仓库的 Actions 页面手动运行 `Publish TOVA to GitHub Pages`。Pages 的发布来源为 GitHub Actions。

构建步骤从 GitHub Pages 获取站点子路径。要在本机复现相同的子路径构建，可运行 `VITE_BASE_PATH=/CTB_TOVA_WEBSITE/ npm run build` 和 `VITE_BASE_PATH=/CTB_TOVA_WEBSITE/ npm run preview`，然后在预览服务器打开 `/CTB_TOVA_WEBSITE/`。本机双击脚本使用根路径版本，运行 `npm run build` 即可恢复。

## 其他静态部署与正式下载

将 `dist/` 内的文件和目录原样上传到静态网站域名的根目录，保留 `assets/`、`media/` 和三个路由目录。使用 HTTPS，正确提供 JavaScript、CSS、WebP、AVIF、SVG、PNG 和 MP3 文件类型，建议开启音频字节范围请求。静态服务器需支持目录首页或将页面路径回退到 `/index.html`。例如 Nginx 可配置 `try_files $uri $uri/ /index.html`。部署到其他子目录时，构建前将 `VITE_BASE_PATH` 设为对应的子路径。

当前不提供公开安装地址。获得实际 TestFlight 或 App Store 链接后，在 `src/config.ts` 中填写 `DOWNLOAD_URL`，核对设备支持、隐私说明和发布状态，再运行 `npm run build`。清空地址即可恢复仅演示状态。

TOVA 仍为辅助感知原型，不能替代盲杖、导盲犬或使用者的安全判断，不能独立导航、控制避障或判断是否可以过街。

<div align="center">

# GOD MODE · 上帝模式

张开手掌，点燃恒星。握紧拳头，让它坍缩成黑洞。

**[玩星环穿越](https://lxqausu.github.io/god-mode/#play)**　·　[自由观赏](https://lxqausu.github.io/god-mode/)　·　[最初五个场景的演示](https://lxqausu.github.io/god-mode/demo.mp4)　·　[本地运行](#本地运行)

[![GOD MODE 光环行星](preview.jpg)](https://lxqausu.github.io/god-mode/)

</div>

打开网页即可探索。戴上耳机，点击右上角的声音按钮，再进入全屏。没有摄像头也能用鼠标、触屏或键盘体验所有场景。

## 星环穿越

按 G 进入游戏，回车起飞。飞船自动前进，先试着只用方向键。用 ↑ ↓ ← → 或数字小键盘 8、2、4、6 对准金环，环变蓝后保持位置。小键盘无需切换 Num Lock，也可以用 WASD。触屏上拖动飞船。

三段航程共 27 个星环。连续穿环会增加得分，按住空格加速穿环能拿双倍分。蓝色闪电补充 29% 的加速能量并加 50 分。陨石和卫星残骸会横穿航道，虚线指向它们与飞船交会的位置。看到红色感叹号，提前移出标记范围。每次撞击扣一格护盾并中断连击，随后有 1.45 秒保护时间。按 P 暂停或继续，Esc 返回观赏模式。最高分保存在本机。进入游戏会关闭摄像头。

## 自由观赏

数字键 1–8 切换场景，T 自动巡游，S 保存无界面 PNG 截图，H 隐藏或显示界面。右上角的调节菜单可以改变时间流速和亮度。

### 用手控制宇宙

点击「开启摄像头」，等右上角出现预览。面朝光源，让手掌和脸完整入镜。首次使用需要下载识别模型和 WebAssembly 运行库。

| 动作 | 画面 | 快捷键 |
| --- | --- | --- |
| 张开手掌并移动 | 恒星跟随掌心 | 1 |
| 双手先靠近，再向两侧拉开 | 粒子向外爆发 | 2 |
| 单手握拳 | 黑洞与流动的吸积盘 | 3 |
| 双手像转动方向盘一样旋转 | 螺旋星系跟随转动 | 4 |
| 单独伸出食指并移动 | 绘制逐渐消散的星轨 | 5 |
| 伸出食指和中指 | 光环行星 | 6 |
| 双手比心，食指和拇指分别相接 | 星心律动 | 7 |
| 伸出食指和小指 | 时空跃迁 | 8 |
| 双手合十，保持双手可见 | 星体隐去，声音渐弱 | 空格 |
| 移动头部或靠近镜头 | 改变视差和观察距离 | 移动鼠标或滚轮 |

拖动画面旋转，滚轮或双指缩放，双击重置视角。星轨场景下按住拖动即可绘制。按左右方向键切换，按 `?` 打开操作指南。

**隐私**　摄像头默认关闭。视频帧只在浏览器本地处理，不上传、不保存，也不请求麦克风权限。点击「关闭摄像头」即可释放视频流。仓库里的演示由键鼠输入驱动，配乐单独合成。

## 渲染与交互

- Three.js 与 GLSL 在 GPU 上计算轨道和光照，桌面端使用 120,000 个粒子，触屏设备默认使用 65,000 个。低帧率时自动降低渲染分辨率。
- 黑洞的光带与粒子共用一对互逆的径向变换，拖动时保持对齐。吸积盘、星系与恒星表面采用程序化噪声生成。画面为艺术化模拟。
- MediaPipe Hand Landmarker 与 Face Detector 负责手部关键点和头部位置。双手旋转角度按半圈展开，减少检测顺序互换造成的跳动。
- Web Audio API 合成低频环境音与场景音效。无需后端或 API 密钥。

## 本地运行

使用 Node.js 24 和支持 WebGL 2 的现代浏览器。

```sh
npm ci
npm run dev
```

打开终端给出的 localhost 地址。摄像头需要 HTTPS 或 localhost。浏览器无法启动 WebGL 2 时，页面会自动改用 Canvas 2D 兼容模式。

运行 `npm run build` 后也可以直接双击 `dist/index.html`，离线使用键鼠和触控。启动脚本、样式、字体与图标都内嵌在 HTML 中。点击「在线手势版」会打开支持摄像头的 HTTPS 页面。

```sh
npm test          # 手势分类和双手状态切换
npm run build     # 生成 dist
npm run preview   # 预览生产构建
npm run smoke     # 需要本机安装 Chrome，使用模拟摄像头
```

推送到 `main` 后，[GitHub Actions](.github/workflows/pages.yml) 会运行测试、构建并发布到 GitHub Pages。若自行 fork，请将仓库 Settings → Pages 的发布来源设为 GitHub Actions。

## 第三方资源

[Three.js](https://github.com/mrdoob/three.js) 使用 MIT 许可。MediaPipe 运行库及 [手部模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) 和 [人脸模型](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) 来自 Google，随附 [Apache 2.0](public/Apache-2.0.txt)。标题使用 Noto Serif SC 的字形子集，随附 [SIL OFL 1.1](public/OFL.txt)。


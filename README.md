# 龙娘 · ChatGPT 推理滑块

给 ChatGPT 网页的推理滑块加上六种龙娘立绘。拖动晶石，刻度逐个点亮，光流跟着手走。拉到龙帝档，金色闪电会在滑轨上方持续跳动。

[**下载 Chrome 扩展**](https://github.com/loong0306/gpt-power-stepped-slider/releases/latest/download/longniang-chrome.zip) · [全部版本](https://github.com/loong0306/gpt-power-stepped-slider/releases) · [拖动演示 · 有声](https://github.com/loong0306/gpt-power-stepped-slider/releases/latest/download/slider.mp4) · [六档并排演示 · 有声](https://github.com/loong0306/gpt-power-stepped-slider/releases/latest/download/gallery.mp4)

<p align="center">
  <img src="docs/slider.gif" width="360" alt="晶石沿着滑轨从轻度拖到 Ultra，角色和光效随档位变化">
</p>

这是一个独立开发的非官方 Chrome 扩展，仅改变网页外观。选档、取消和保存仍由 ChatGPT 处理。预览使用本地模拟菜单，实际可用档位取决于账号和网页版本。

## 安装

1. 下载上方的 **longniang-chrome.zip**，解压到准备长期保留的目录。安装无需 Node.js。
2. 在 Chrome 125 或更新版本的地址栏输入 `chrome://extensions`，打开「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择直接包含 `manifest.json`、`levels.css` 和 `dragons.png` 的文件夹。
4. 刷新 [ChatGPT 网页](https://chatgpt.com/)，点击输入栏的模型按钮，展开推理滑块。按原来的方式拖动或用方向键选档。

**更新**时用新安装包覆盖原目录，在扩展管理页点击「龙娘」的重新加载按钮，再刷新网页。关闭或移除扩展后刷新网页即可恢复原来的外观。

## 六种形态

| 网页强度 | 称号 | 动态效果 |
| --- | --- | --- |
| 即时 / Instant、轻度 / Light / Low | 龙崽 | 星点从书页飞出，头顶星座闪烁 |
| 中 / Medium | 龙王 | 双彗星绕行，王冠和法杖泛蓝光 |
| 高 / High | 龙宗 | 紫晶碎片悬浮，星光环绕掌心晶石 |
| 极高 / Extra High / XHigh | 龙尊 | 紫色法阵旋转，剑柄掠过亮光 |
| Max | 龙圣 | 双翼泛金光，白羽飘落，金色电弧跳动 |
| Pro / Ultra | 龙帝 | 火弧沿龙身升起，火星与分叉闪电环绕晶石 |

![深色模式下六个档位的预览](docs/levels-dark.png)

[查看浅色模式](docs/levels-light.png) · [查看多个模型共用一条滑轨的示例](docs/mixed.png)

扩展按当前刻度对应的强度标签匹配角色。同一条滑轨可能跨越多个模型，例如前一格是一个模型的「高」，后一格是另一个模型的「轻度」。此时角色会从龙宗切回龙崽。离线测试覆盖了两到六个刻度的布局。

## 显示与隐私

- 只在 `https://chatgpt.com/*` 的顶层页面运行。扩展观察模型按钮和菜单的状态，读取强度标签、刻度及握柄位置。图集和脚本随包提供，无后台服务，不读取聊天正文，不向外发送数据。
- 立绘和光效不接管鼠标或键盘操作。菜单关闭时销毁画布，切到后台时暂停动画。系统或菜单启用「减少动态效果」时，晶石仍跟随握柄，光效保持静态。
- 菜单可用高度低于 315 px 时仅显示称号。其他刻度带锁或系统启用强制颜色时保留网页滑轨。当前档位被锁定、控件禁用、强度无法识别或切到模型列表时，保留网页原有界面。
- 扩展依赖网页的菜单结构。如果网页更新后不再显示龙娘，欢迎[提交问题](https://github.com/loong0306/gpt-power-stepped-slider/issues)，附上浏览器版本和可见档位。截图请遮住个人信息和聊天内容。

## 从源码构建

使用 Node.js 20 或更高版本。构建只用 Node.js 内置模块，打包还需要 `zip` 命令。

```sh
npm run build
npm run pack
```

可加载目录为 `dist/龙娘-浏览器插件/`，压缩包为 `dist/龙娘-浏览器插件.zip`。GitHub Release 中的安装包使用文件名 `longniang-chrome.zip`。GitHub 自动生成的 Source code 压缩包需要先构建。

[菜单识别](browser/picker.js)读取当前强度，[角色特效](browser/effects.js)和[滑轨特效](browser/rail.js)分别绘制动画。[打包脚本](scripts/package-browser.mjs)使用[档位表](assets/levels.mjs)和图集生成扩展文件。

### 测试和预览

浏览器测试需要 `unzip` 和 Playwright 的 Chromium。首次在项目根目录运行以下命令。

```sh
npm ci --ignore-scripts
npx playwright-core install chromium --no-shell
npm test
```

测试用独立的临时浏览器配置加载打包后的扩展，离线访问[模拟菜单](tests/browser/fixture.html)。测试覆盖双向拖动、单次提交、取消、键盘操作、混合模型、锁定、缩小窗口和减少动态效果，也会检查晶石与网页握柄的实际像素位置。无需登录 ChatGPT。

完成构建后，可以用以下命令在 `.build/` 下渲染 PNG 序列，按每秒 30 帧合成预览。

- `node scripts/browser-frames.mjs --slider` 渲染 8 秒拖动演示。
- `node scripts/browser-frames.mjs` 渲染 6 秒六档并排演示。

## 许可

源代码采用 [MIT 许可证](LICENSE)。[龙娘美术素材](ARTWORK.md)可免费使用、修改和分发，允许商用，无需署名或事先申请。

<div align="center">

# 龙娘 · ChatGPT 推理滑块

为 ChatGPT 网页版设计的非官方 Chrome 扩展。<br>
拖动滑块，晶石沿轨道移动，六种龙娘立绘与光效随推理强度切换。

[**下载 Chrome 扩展**](https://github.com/loong0306/gpt-power-stepped-slider/releases/latest/download/longniang-chrome.zip)

<img src="docs/slider.gif" width="324" alt="从轻度拖到 Ultra，滑轨依次亮起，龙娘从龙崽切换到龙帝">

</div>

## 安装与使用

需要 **Chrome 125 或更高版本**。使用发布包安装，无需 Node.js。

1. 下载 `longniang-chrome.zip`，解压到一个可以长期保留的文件夹。
2. 在 Chrome 地址栏打开 `chrome://extensions`，开启右上角的「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择解压后直接包含 `manifest.json` 的文件夹。
4. 刷新 [ChatGPT](https://chatgpt.com/)，点击输入栏的模型按钮，展开推理滑块。拖动晶石，或在滑块获得焦点后用方向键切换档位。

扩展只改变外观。选档、取消和保存仍由 ChatGPT 处理。可用模型和档位取决于你的账号与网页版本，扩展不会解锁额外档位。

- **更新**　将新版文件解压到原目录并覆盖旧文件，在 `chrome://extensions` 中重新加载「龙娘」，然后刷新 ChatGPT。
- **卸载**　在 `chrome://extensions` 中移除「龙娘」，然后刷新 ChatGPT。

## 六种形态

输入栏的模型按钮会同时显示角色和推理档位，例如「6.3 Astra 龙宗（High）」。轻度显示为「龙崽（Low）」，极高显示为「龙尊（XHigh）」。混合菜单中的 Instant 和 Pro 保留各自的名称。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/levels-dark.png">
  <img src="docs/levels-light.png" alt="六种形态的菜单预览。上排从左到右为龙崽、龙王、龙宗，下排为龙尊、龙圣、龙帝。">
</picture>

| 角色 | 常见推理强度标签 | 动态效果 |
| --- | --- | --- |
| 龙崽 | 即时 / Instant、轻度 / Low | 星点从书页飞出，头顶星座闪烁 |
| 龙王 | 中 / Medium | 双彗星绕行，王冠和法杖泛蓝光 |
| 龙宗 | 高 / High | 紫晶碎片悬浮，星光环绕掌心晶石 |
| 龙尊 | 极高 / XHigh | 紫色法阵旋转，剑柄掠过亮光 |
| 龙圣 | Max | 双翼泛金光，白羽飘落，金色电弧跳动 |
| 龙帝 | Pro / Ultra | 火弧沿龙身升起，分叉闪电环绕晶石 |

预览使用本地模拟菜单。扩展按**当前刻度的强度标签**匹配角色。当[多个模型共用一条滑轨](docs/mixed.png)时，向右拖动可能从一个模型的「高」切换到另一个模型的「轻度」，角色也会从龙宗切回龙崽。

## 权限与隐私

- 扩展仅在 `https://chatgpt.com/*` 的顶层页面运行，读取模型按钮和菜单中的强度标签、刻度状态与滑块位置。
- 脚本和图集随扩展一起安装。扩展没有后台服务，不读取聊天正文，也不向外发送数据。
- 立绘和光效不拦截鼠标或键盘操作。切到后台时动画暂停，关闭菜单时扩展释放画布。

## 常见问题

| 现象 | 原因与处理方式 |
| --- | --- |
| Chrome 提示找不到清单文件 | 确认下载的是 `longniang-chrome.zip`，并选择直接包含 `manifest.json` 的目录。GitHub 自动生成的源码包需要先构建。 |
| 只显示称号，没有立绘 | 菜单可用高度不足 315 px 时，扩展会隐藏立绘。试着放大浏览器窗口或降低网页缩放比例。 |
| 有立绘，但光效静止 | 系统或菜单启用「减少动态效果」时，光效保持静态，晶石仍跟随滑块移动。 |
| 显示原生滑轨 | 其他刻度带锁或系统启用强制颜色时，扩展会保留原生滑轨。 |
| 整个菜单保持原样 | 确认已展开推理滑块。切到模型列表、当前档位被锁定、控件被禁用或强度无法识别时，扩展会保留原界面。 |

扩展依赖 ChatGPT 的菜单结构。如果网页更新后出现异常，欢迎[提交 Issue](https://github.com/loong0306/gpt-power-stepped-slider/issues/new)。请注明 Chrome 和扩展版本、可见档位及复现步骤。附图前请遮住个人信息和聊天内容。

## 本地开发

在项目根目录使用 **Node.js 20 或更高版本**。构建只使用 Node.js 内置模块，无需先安装依赖。

| 命令 | 输出 |
| --- | --- |
| `npm run build` | 生成可直接加载的扩展目录 `dist/龙娘-浏览器插件/` |
| `npm run pack` | 构建并生成 `dist/龙娘-浏览器插件.zip`，需要系统提供 `zip` 命令 |

修改源码后，重新构建，在 Chrome 中重新加载扩展并刷新目标网页。

### 运行测试

测试需要 `zip`、`unzip` 和 Playwright 的 Chromium。首次运行时先安装依赖和浏览器。

```sh
npm ci --ignore-scripts
npx playwright-core install chromium --no-shell
npm test
```

`npm test` 会重新打包扩展，使用临时用户配置启动 Chromium 并加载解压后的扩展，并离线访问[模拟菜单](tests/browser/fixture.html)，无需登录 ChatGPT。[集成测试](tests/browser.integration.mjs)覆盖双向拖动、键盘操作、提交与取消、混合模型、锁定档位和减少动态效果，并检查晶石与原生滑块是否对齐。

<details>
<summary>源码导航与预览生成</summary>

- [菜单识别](browser/picker.js)负责读取推理强度、匹配角色并跟踪菜单状态。
- [界面样式](browser/picker.css)、[角色特效](browser/effects.js)和[滑轨特效](browser/rail.js)负责布局与动画。
- [打包脚本](scripts/package-browser.mjs)根据[档位配置](assets/levels.mjs)生成样式，并将[角色图集](assets/dragons.png)复制到扩展目录。

完成构建并安装测试依赖后，可运行以下命令生成预览帧。每次运行都会在 `.build/` 下创建独立目录，输出 PNG 序列，可按 30 fps 合成为视频。

```sh
node scripts/browser-frames.mjs --slider  # 拖动演示，8 秒
node scripts/browser-frames.mjs           # 六档并排演示，6 秒
```

</details>

## 许可

源代码采用 [MIT 许可证](LICENSE)。[龙娘美术素材](ARTWORK.md)可免费使用、修改和分发，允许商用，无需署名或事先申请。

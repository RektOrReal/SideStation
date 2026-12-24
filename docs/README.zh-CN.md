# Side Station

[English](../README.md) · [العربية](README.ar.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · 简体中文

**把手机或平板变成 Windows 电脑的控制面板。**

手机上不用安装任何东西。在浏览器里打开页面，输入 PIN 就能用。不需要账号，不用云服务，免费开源。

![在手机上运行的 Side Station](../images/demo.gif)

**[下载 SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip)** · **[在 X 上关注 @RektOrReal 获取新版本](https://x.com/intent/follow?screen_name=RektOrReal)**

我本来打算花 150 美元买一台 Elgato Stream Deck。后来我让 Claude 把我的手机变成控制面板，代码是 Claude 写的。

## 它能做什么

- 打开和关闭你的应用
- 在手机上调节每个应用的音量
- 控制音乐，按钮颜色会随专辑封面变化
- 将 Discord 麦克风静音
- 显示电脑的温度和负载（显示温度需要 NVIDIA 显卡）
- 显示 Claude Code 的请求，可以在手机上回复（可选，测试较少）

| 混音器 | 音乐 |
|---|---|
| ![混音器](../images/mixer.png) | ![音乐](../images/music.png) |

## 让你的 AI 来安装

你需要 Windows 10 或 11，以及一台连着家里 Wi-Fi 的手机或平板。电脑可以用 Wi-Fi，也可以用网线。下载文件里已经包含所需的一切。如果你已经装有 [Node.js](https://nodejs.org) 22 或更新版本，用[小体积版本](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation-small.zip)就够了。

把下面的内容粘贴到电脑上的 Claude Code、Codex 或其他 AI 编程应用里：

```text
请在这台电脑上安装 Side Station： https://github.com/RektOrReal/SideStation
先阅读 READ-ME-FIRST.md 和代码。
告诉我它做什么、会改动我电脑上的什么，以及有没有需要担心的地方。
在我同意之前不要安装任何东西。
```

### 或者自己安装

1. 下载 [SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip) 并解压。
2. 双击 `Install.cmd`。如果 Windows 提示已保护你的电脑，点击 **更多信息** ，再点击 **仍要运行** 。出现提示是因为安装程序没有签名。
3. Windows 请求权限时选择同意，这样家里 Wi-Fi 上的手机才能连接。
4. 按照打开的设置页面操作。

## 我用的 YouTube Music 应用

我用的是 [Pear Desktop](https://github.com/pear-devs/pear-desktop)，这是其他开发者制作的免费开源 YouTube Music 电脑应用。下载文件的名字仍然是 YouTube Music。它不是必需的，但能提供完整的控制：点赞、随机播放、循环和接下来播放的歌曲。

1. 从[它的 GitHub 页面](https://github.com/pear-devs/pear-desktop/releases/latest)下载。
2. 在应用里打开 **Plugins > API Server** 。
3. 打开 Side Station 的设置页面，选择 **YouTube Music** ，然后点击 Save。
4. 在手机上打开音乐页面。第一次打开时，电脑上会弹出窗口，询问是否允许 **deck-agent** 。点击 **Allow** （允许）。

Spotify、Chrome、Edge 和其他播放器可以使用基本控制。

## 改成你想要的样子

每个人用电脑的方式都不一样，你的 AI 可以添加你想要的按钮。例如：

- **日常**：打开网站、锁定电脑、截图
- **工作和学习**：一键打开需要的所有东西、专注计时器、下一张幻灯片
- **游戏**：打开游戏相关应用，关闭其他应用
- **直播**：切换 OBS 场景、开始直播、保存片段
- **平板**：铺满 iPad 或其他屏幕的布局

这些功能没有自带。我的一个朋友让他的 Claude 添加了 OBS 按钮，并把页面调整到适合他的 iPad，两样都成功了。[CUSTOMIZE.md](../CUSTOMIZE.md)（英文）里有可以直接复制的句子和你的 AI 需要的说明。

## 支持作者

Side Station 是免费的。如果你喜欢它：

- **[在 X 上关注 @RektOrReal](https://x.com/intent/follow?screen_name=RektOrReal)**。新版本会先在那里发布。
- **告诉我下一个该加什么按钮**。在 X 上回复，或者[提交 issue](https://github.com/RektOrReal/SideStation/issues)。
- **晒出你的面板**，并 @RektOrReal。
- **给这个页面点个星**，让更多人看到它。

## 使用须知

- **只能在家里的网络上使用**。手机或平板必须连接家里的 Wi-Fi。电脑可以连接同一个 Wi-Fi，也可以用网线接在同一台路由器上。使用移动数据或其他 Wi-Fi 时无法连接。
- 不要在公共或共享的 Wi-Fi 上使用。手机和电脑之间的连接没有加密。
- 配对后的手机可以打开和关闭你选择的应用、调节音量，以及触发你的 Discord 静音快捷键。
- 已在 Windows 上配合 iPhone 和 iPad 使用过。安卓手机没有测试过，电脑必须运行 Windows。
- 不提供任何保证。本项目与 OBS、Elgato、Discord、Google、Pear Desktop 以及这里提到的其他公司都没有关系。

[MIT 许可证](../LICENSE)：可以使用、修改和分享。

*本页由 AI 翻译。如有出入，以英文版为准。应用界面是英文的。*

# dsh-huawei-style

给 **DeepSeek Harness（DSH）** 的华为主题插件：把侧栏与空白会话首页换成华为品牌视觉，把应用/任务栏/托盘图标换成华为图标，并在输入框上方加入「战狼」卡通吉祥物与可随会话状态自动切换的天气动效。

> GitHub：<https://github.com/GDUT-Kyle/dsh-huawei-style> · 内网 GitLab 镜像：<http://192.168.3.26:6060/zhaojiajun/dsh-huawei-style>

---

## 给 Agent 的一句话安装（复制即用）

> 请帮我安装 DeepSeek Harness 的华为主题插件 `dsh-huawei-style`：先把 `https://github.com/GDUT-Kyle/dsh-huawei-style.git` clone 到本地目录并记住它的绝对路径，再用 `plugin_manager` 的 `install_bundle`（`target` 传该绝对路径）安装并启用，确认插件加载生效后告诉我结果。

Agent 会用到 `plugin_manager`；DSH 若提示授权，请给 **Full access** 或确认安装。安装完成后不需要再执行构建命令：仓库根目录已经包含可直接安装的 `package.json`、`index.js`、`client.js` 与资源文件。

### 手动安装 / 备用方式

```powershell
git clone https://github.com/GDUT-Kyle/dsh-huawei-style.git
```

内网环境也可使用 GitLab 镜像：`git clone http://192.168.3.26:6060/zhaojiajun/dsh-huawei-style.git`。

1. 在 DSH 中打开 **插件（Plugins）→ 添加插件 / Add plugin**，选择刚克隆的目录（例如 `~/dsh-huawei-style`）。
2. 启用插件，等待客户端热更新完成（首次切换时页面可能有几秒短暂空白）；若没有立即出现，重新打开 DSH。
3. 在 DSH 的插件配置里找到 **华为主题 · 天气效果**，可选 **自动 / 细雪 / 细雨 / 战狼 / 关闭**。

更新已安装的版本：在插件目录执行 `git pull`，然后重新加载插件或重启 DSH。卸载/停用后，Host 会按备份恢复原应用图标与托盘图标。

**环境要求**：DeepSeek Harness 桌面版，插件 `engines.dsh` 为 `^0.3.0-rc.3`。`plugin_manager` 安装插件需要 Full access 或当次审批；没有该工具时使用上面的 **Plugins → Add plugin**。

---

## 效果预览

### 自动切换天气（真实动图）

待机「细雪」→ 思考/等待/出错「细雨」→ 工作/指挥/完成「战狼」→ 睡眠「关闭」→ 醒来回到「细雪」：

![自动切换天气演示](docs/media/auto_switch_demo.gif)

分镜静态版：[auto_switch_storyboard.png](docs/media/auto_switch_storyboard.png) · 更小的动图：[auto_switch_demo.webp](docs/media/auto_switch_demo.webp)

> 上面是离线 fixture 真实运行当前 `client.js` 后逐帧录制的 GIF（132 帧采样，13.2 秒循环），不是静态示意图。插件在 DSH 中由 Canvas `requestAnimationFrame` 实时绘制；GIF/WebP 是演示与验收用的录屏预览。

### 战狼卡通吉祥物（八态动图）

参考「战狼」气质重新设计的原创 Q 版卡通战狼：寸头、古铜肤色、军绿色破洞无袖上衣、红围巾、军牌、黑色腕表、战术长裤与作战靴；不是像素画，也不是照片抠图。

![战狼吉祥物八种动作状态](docs/media/mascot_states.gif)

静态状态表：[mascot_states_sheet.png](docs/media/mascot_states_sheet.png) · 动图 WebP：[mascot_states.webp](docs/media/mascot_states.webp)

### 战狼天气动画（8 秒循环）

奔跑进场 → 举枪跃起 → 落地稳姿 → 两连发开火 → 收枪 → 稳稳举起五星红旗 → 冲刺离场：

| 浅色主题（GIF） | 深色主题（GIF） |
| --- | --- |
| ![浅色战狼动画](docs/media/warwolf_cycle_light.gif) | ![深色战狼动画](docs/media/warwolf_cycle_dark.gif) |

轻量 WebP：[浅色](docs/media/warwolf_cycle_light.webp) · [深色](docs/media/warwolf_cycle_dark.webp) · 六个关键姿态总览：[warwolf_poses.png](docs/media/warwolf_poses.png)

### 浅色 / 深色 / 空白会话 / 配置卡

| 战狼 · 浅色会话 | 战狼 · 深色会话 |
| --- | --- |
| ![浅色战狼](docs/media/warwolf_light.png) | ![深色战狼](docs/media/warwolf_dark.png) |
| 空白会话首屏（右侧举旗，不挡标题） | 自动模式配置卡（5 个选项） |
| ![空白会话旗帜](docs/media/warwolf_blank_hero.png) | ![自动模式配置卡](docs/media/config_auto.png) |

---

## 功能一览

| 模块 | 行为 |
| --- | --- |
| 华为品牌视觉 | 侧栏红色花瓣标 + `HUAWEI` 字标；空白会话 Hero 使用华为主标识；标语「构建万物互联的智能世界」与「遥遥领先」徽章。素材在侧栏和 Hero 中内嵌为数据 URI，在空白页通过 portal 绘制遮罩标题。 |
| 应用 / 任务栏 / 托盘图标 | Host 插件把 DSH 资源目录中的 `icon.png`、`tray.ico` 替换成华为图标（原文件先备份到 `<DSH_HOME 或 ~/.dsh>/dsh-huawei-style/backup/`），并通过 Win32 `WM_SETICON` 更新已打开窗口的小/大图标；卸载时按备份恢复。 |
| 战狼卡通吉祥物 | 原 32×32 像素花吉祥物整体替换为原创 Q 版战狼卡通，256×256 超采样 Canvas 2D 绘制；按会话状态驱动 8 套动作，桌面显示 104px、窄屏 72px，位于输入框右上方，点击穿透。 |
| 自动天气 | 默认 `auto`。吉祥物状态变化时同步给天气 store，自动选择细雪 / 细雨 / 战狼 / 关闭，切换时画布实时重建并播放动画。 |
| 手动模式 | 配置卡提供 **自动 / 细雪 / 细雨 / 战狼 / 关闭** 五个单选项；手动选项会固定当前天气，选择「自动」后恢复跟随会话状态。 |
| 细雪 / 细雨 | 从 [dsh-composer-weather](https://github.com/moonmoonCL/dsh-composer-weather) 的 MIT 引擎适配：输入框上方 160px 天空带 + 空白会话 Hero 镜像层，支持浅色/深色主题、点击穿透、不进入输入卡片内部。 |
| 战狼天气 | 低透明度火焰带 + 举旗/奔跑/跳跃/开火卡通战狼。常规会话只占用输入卡片上方 ≤56px 的浅条，空白 Hero ≤40px；不向输入框、文字或按钮区域绘制像素，滚离最新消息时自动隐藏。 |
| 动态效果设置 | 为了确保和上游参考一样「动起来」，天气与吉祥物都会忽略系统的「减少动态效果」偏好持续动画；在浏览器后台/最小化时由 `requestAnimationFrame` 自动节流暂停。 |

### 自动模式映射

| 会话状态（吉祥物状态） | 自动天气 | 画面 |
| --- | --- | --- |
| `idle` 待机 | `snow` 细雪 | 稀疏雪尘 + 卡片边缘霜雪 |
| `thinking` 思考中 | `rain` 细雨 | 稀疏细雨线 |
| `notification` 等待你的操作 | `rain` 细雨 | 等待提示期间的细雨 |
| `error` 遇到错误 | `rain` 细雨 | 错误提示期间的细雨 |
| `working` 工作中 | `warwolf` 战狼 | 火焰浅条 + 奔跑/开火战狼动画 |
| `conducting` 指挥子代理中 | `warwolf` 战狼 | 火焰浅条 + 战狼动画 |
| `happy` 完成 | `warwolf` 战狼 | 完成时刻的庆祝战狼动画 |
| `sleeping` 睡着了 | `off` 关闭 | 清空天气画布 |

手动选择任意 `snow/rain/warwolf/off` 时，优先级高于自动映射（例如手动固定 `warwolf` 后，即使会话进入睡眠也保持战狼）。天气偏好保存在 `localStorage['dsh.huaweiComposerWeather.v1']`；写入失败时该选择仍在当前页面生效，配置卡会提示未保存。

### 战狼吉祥物八态

| 状态 | 含义 | 动作设计 |
| --- | --- | --- |
| `idle` | 待机 | 站立呼吸、轻微摆动 |
| `thinking` | 思考中 | 托腮/思考气泡，细雨云团 |
| `working` | 工作中 | 举枪瞄准、枪口闪光，呼应战狼 |
| `conducting` | 指挥子代理中 | 高举五星红旗指挥 |
| `notification` | 等待你的操作 | 举步话机/提示灯，等待指令 |
| `error` | 遇到错误 | 眩晕/蹲坐泄气、冒烟小细节 |
| `happy` | 完成 | 举旗庆祝、彩带/星星 |
| `sleeping` | 睡着了 | 抱膝/枕着行囊打盹，Zzz |

战狼天气英雄是另一个原创卡通动作角色（与吉祥物共享寸头、红围巾、军牌、橄榄绿无袖上衣等元素），8 秒循环时间轴为：`0–1.35s` 奔跑进场 → `1.35–2.25s` 持枪跃起 → `2.25–2.55s` 落地稳姿 → `2.55–4.45s` 两连发开火（含枪口焰与抛壳）→ `4.45–4.72s` 收枪 → `4.72–6.55s` 举起并挥动五星红旗 → `6.55–7.55s` 冲刺离场 → 其余时间准备下一轮。关闭动画驱动时停留 `5.35s` 的举旗定帧。

---

## 安装后的效果与配置

- **侧栏**：出现红色花瓣徽标与 `HUAWEI` 字标。
- **空白会话**：Hero 出现华为品牌主标识、标语与徽章；天气天空带与主视觉分离。
- **输入框上方右侧**：显示战狼卡通吉祥物与天气画布；若当前聊天向上翻阅历史消息，战狼天气会隐藏，回到对话末尾后恢复。
- **插件配置卡**：在 DSH 插件设置中找到「华为主题 · 天气效果」，五个选项为 **自动 / 细雪 / 细雨 / 战狼 / 关闭**；自动模式占第一行整行，下面 2×2 排布手动模式，底部显示例如：

  `当前：自动 → 细雪 · 选择已保存在此浏览器。`

- **Host 行为**：仅在 DSH 的桌面应用资源目录可找到且目标仍是 DSH 原始图标/上次安装哈希时替换图标；备份与状态保存在 `dsh-huawei-style/backup/`，清理插件时优先恢复原图标。资源路由 `/dsh-huawei-style/assets/...` 只暴露白名单素材。

### 排错

| 现象 | 排查 |
| --- | --- |
| 安装后没有主题 / 吉祥物 / 天气 | 确认仓库根目录有已提交的 `client.js`；检查插件是否已启用并完成客户端 HMR/重启；查看插件日志是否有加载错误。 |
| 图标没变 | 应用图标替换依赖 DSH Desktop 资源路径；未识别的安装方式不会强行修改。完全退出并重新打开 DSH 后再看。 |
| 天气不动或只有吉祥物 | 检查插件配置是否处于「关闭」或手动模式；用手动「战狼」检查画布；浏览器标签页在后台时动画会暂停，回到前台恢复。 |
| 自动模式没变化 | 自动模式由会话状态驱动：待机→细雪，思考/等待/报错→细雨，工作/指挥/完成→战狼，睡眠→关闭。若之前手动选过固定模式，请重新选「自动」。 |
| 小屏幕 / 窄窗口布局 | 吉祥物在 ≤640px 时缩到 72px 并向右让出按钮区域；战狼火焰和英雄限制在浅条内，不进入卡片。 |

> 提示：如果真实 DSH 窗口里的模式一直停在细雪，很可能是本地偏好已被手动固定为 `snow`（手动选择优先于自动）。在配置卡点回「自动」即可；也可以清除 `localStorage` 中 `dsh.huaweiComposerWeather.v1`。

---

## 目录结构

```text
dsh-huawei-style/
├── package.json                    # 插件清单（可直接安装的 bundle 根目录）
├── index.js                        # Host 插件：图标替换、备份恢复、资源路由
├── client.js                       # 构建产物：提交的客户端单文件 bundle
├── cordis.patch.yml                # 插入 Host 条目 ui-skin-huawei-style
├── icon.png / assets/              # 华为图标、托盘 ico、Logo 资源
├── locale/{zh,en}.json             # 插件市场标题与描述（运行时语言在天气运行时中）
├── src/
│   ├── client-huawei.template.js   # 主题、吉祥物组件、注册槽位；打包后注入依赖
│   ├── mascot-art.js               # 原创战狼卡通吉祥物八态 Canvas 2D 绘制
│   ├── warwolf-art.js              # 浅条火焰 + 举旗卡通战狼天气动画
│   └── weather-runtime.js          # 由上游引擎生成的天气运行时（含自动模式）
├── scripts/
│   ├── build.mjs                   # 一键构建（bridge → client → fixture）
│   ├── build_weather_bridge.mjs    # 从 vendored 上游 client.js 生成 weather-runtime.js
│   ├── build_huawei_client.mjs     # 注入吉祥物/天气/图片，生成根目录 client.js
│   ├── make_weather_fixture.mjs    # 生成离线浏览器测试页
│   ├── run_fixture_test.mjs        # 无头浏览器运行 fixture 并汇总 PASS/FAIL
│   ├── build_mascot_preview.mjs    # 八态吉祥物预览页
│   ├── build_warwolf_preview.mjs   # 战狼六姿态浅/深色预览页
│   ├── capture_animation_frames.mjs# 录制吉祥物与战狼逐帧 PNG
│   ├── capture_auto_switch_demo.mjs# 录制自动切换完整流程（虚拟 rAF 时钟）
│   ├── make_animation_previews.py  # 组装吉祥物/战狼 GIF + WebP（Pillow）
│   ├── make_auto_switch_demo.py    # 组装自动切换 GIF/WebP + 2×2 分镜
│   └── build_zip.py                # 打包可安装运行面到 dist/*.zip
├── tests/
│   ├── weather_fixture.js          # 55 项离线 DOM/像素/自动切换检查
│   └── test_mascot_component.mjs   # 19 个吉祥物状态机场景
├── vendor/dsh-composer-weather/    # 上游 MIT 源码子集 + 离线 fixture 壳 + React
├── docs/media/                     # 本 README 引用的 GIF/WebP/PNG 预览
├── LICENSE-dsh-composer-weather.txt
└── README.md
```

源码与构建产物都提交在仓库中；`build/`、`dist/`、浏览器临时 profile、`node_modules/` 等已在 `.gitignore` 忽略。

---

## 工作原理

1. **Host 侧**（`index.js`）：在 `apply(ctx)` 中注册 `/dsh-huawei-style/assets` 路由；把华为 `icon.png` 与 `tray.ico` 替换进 DSH Desktop 资源目录并写入备份/状态；启动 Win32 图标更新 worker（先小图标后大图标），并在清理时恢复。
2. **Client bundle**（`client.js`）：由 `src/client-huawei.template.js` 加上 `src/mascot-art.js`、`src/warwolf-art.js` 与 `src/weather-runtime.js` 生成。
3. **DSH 槽位注册**：侧栏品牌、Hero 品牌、输入框 overlay、Hero frame 与插件配置页：

   | 槽位 / 能力 | id / 键 | 说明 |
   | --- | --- | --- |
   | `sidebar.brand.mark` / `sidebar.brand.name` / `conversation.hero.brand.mark` | priority `-1000` | 华为品牌替换 |
   | `conversation.input.overlay` | `huawei-pixel-mascot`（order `-10`） | 战狼吉祥物 |
   | `conversation.input.overlay` | `huawei-weather`（order `-9`） | 输入框上方天气画布 |
   | `conversation.hero.frame` | `huawei-weather-blank`（order `100`） | 空白会话 Hero 天气 HOC |
   | `plugins.bundle.config` | `dsh-huawei-style` | 五选一配置卡 |

4. **吉祥物状态机**：通过槽位注入的 `useSessionStatus`、`useSessions`、`useSession`、`useChat`、`sessionId` 推导 8 个状态；优先级大致为：错误瞬间 → 等待操作通知 → 完成瞬间 → 子代理运行（conducting）→ 当前运行（working / thinking）→ 睡眠。`useEffect` 同步 `huaweiWeather.setSessionState(displayState)` 与组件卸载清理。
5. **天气 store**：用户偏好（`auto/snow/rain/warwolf/off`，默认 `auto`）与当前自动状态（`idle/thinking/...`）共同解析出实际天气：手动时用手动模式，否则用自动映射表。偏好变化与状态变化都会通知所有天气画布重新初始化并开始渲染。
6. **Canvas 渲染**：输入框上方与 Hero 各自创建 160px 天空带的 `requestAnimationFrame` 引擎；战狼分支通过 `[data-conversation-content]` / `[data-conversation-scroll]` / `[data-chat-following-tail]` 判断用户是否停留在对话末尾：阅读历史时隐藏，回到末尾恢复；Hero 首屏不受此限。画布 `pointer-events: none` 且 `z-index: -1`，火焰裁剪在条带内，输入卡片设置 `isolation: isolate`。
7. **调试 hook**：`src/client-huawei.template.js` 的 `apply(ctx)` 不返回普通对象（Cordis 会把返回值当 effect 校验并报 `Invalid effect`），而是把运行时接口挂到 `plugin.weather`；fixture 通过该只读入口驱动状态，生产插件不会在全局暴露调试对象。

---

## 从源码构建与测试

### 环境要求

- **Node.js ≥ 22**（本项目用 v26.13.0 验证；录制脚本依赖全局 `WebSocket` 与 `fetch`）。
- **Chromium 内核浏览器**（Windows Edge / Chrome，macOS/Linux Chrome/Chromium）：仅运行 `test:fixture`、预览和录制需要；脚本按常见路径自动查找，也可设置环境变量 `DSH_HUAWEI_BROWSER=/path/to/chrome`（或 `DSH_HUAWEI_EDGE_PATH`）。
- **Python 3 + Pillow**：仅把逐帧截图组装成 GIF/WebP 时需要。
- 普通构建、状态机测试与打包不需要安装任何 npm 依赖，只需要 Node 内置模块。

### 常用命令

```bash
# 在仓库根目录
npm run build            # 重新生成 src/weather-runtime.js、client.js、tests/weather_fixture.html
npm test                 # 吉祥物状态机测试：19/19 通过
npm run test:fixture     # 无头浏览器跑离线 fixture：55 PASS / 0 FAIL

npm run preview          # 生成 build/mascot_preview.html 与 build/warwolf_preview.html
npm run pack             # 打包运行文件到 dist/dsh-huawei-style-1.0.0.zip
```

当前提交的 `client.js` 构建可复现为 **256,796 bytes，sha256 `D48713FA1AA31ECA45FD7C947E6B42CAD299EE0CAD702AA55D88FE3850115AA2`**；`src/weather-runtime.js` 为 **66,299 bytes**。

### 重新生成动图预览

```bash
# 1. 录制逐帧 PNG 到 build/anim_frames/（需要 Chromium 浏览器）
node scripts/capture_animation_frames.mjs      # 吉祥物 30 帧 + 战狼浅/深各 80 帧
node scripts/capture_auto_switch_demo.mjs      # 自动切换 132 帧（虚拟 rAF 时钟）

# 2. 用 Pillow 组装 GIF + WebP + 分镜
python scripts/make_animation_previews.py      # → build/previews/mascot_states.*、warwolf_cycle_*
python scripts/make_auto_switch_demo.py        # → build/previews/auto_switch_demo.*、auto_switch_storyboard.png
```

录制脚本要点：

- `capture_animation_frames.mjs` 把 `src/warwolf-art.js`、`src/mascot-art.js` 直接载入无头浏览器，以确定性时间点渲染吉祥物与战狼帧，并检查所有采样帧互不重复。
- `capture_auto_switch_demo.mjs` 在页面加载前注入虚拟 `requestAnimationFrame` 时钟，并模拟 `prefers-reduced-motion: no-preference`，避免无头浏览器默认的减少动态效果偏好让引擎只画静帧；它会依次驱动 `idle → thinking → working → sleeping → idle`，核实实际天气为 `snow → rain → warwolf → off → snow`。
- 录制时 `capture_auto_switch_demo.mjs` 会向离线 fixture 页面注入演示用 HUD/状态按钮，**不会**进入生产 `client.js`；`window.__weatherFixture` 也只在测试页中由 `tests/weather_fixture.js` 暴露。
- `docs/media/` 中已提交的 GIF/WebP/PNG 就是由此流程生成并精选的稳定版本；重新运行会写到被忽略的 `build/previews/`。

### 修改源码时的约定

- **修改天气/自动模式**：编辑 `scripts/build_weather_bridge.mjs` 中的替换片段，然后运行 `npm run build`；不要直接只改 `src/weather-runtime.js`，因为它会被 bridge 重新生成。
- **修改吉祥物 / 战狼 / 主题模板**：分别编辑 `src/mascot-art.js`、`src/warwolf-art.js`、`src/client-huawei.template.js`，再 `npm run build`。
- **升级 vendored 上游**：替换 `vendor/dsh-composer-weather/` 中对应文件，更新 `UPSTREAM.md`，运行 `npm run build` 与 `npm test` / `npm run test:fixture`；若上游锚点变化，需同步更新 `scripts/build_weather_bridge.mjs` 的 marker。
- **不要手改生成的 `client.js`**；它是交付与安装产物，所有源码改动都应落到 `src/`、`scripts/`，并重新构建。

---

## 验证记录与已知边界

- 离线 fixture（`tests/weather_fixture.js`）运行当前 `client.js`：**55 项检查全部 PASS**，覆盖槽位注册、浅/深色雪与雨、战狼浅/深色透明条带、Hero 空白会话、滚离历史隐藏、关闭清空、五选一配置、手动固定、8 状态自动映射，以及自动模式下的真实画布切换（`snow → rain → warwolf → off → snow`）。
- 吉祥物状态机测试：**19/19 场景通过**（idle/thinking/working/conducting/notification/error/happy/sleeping、定时瞬间、历史记录、会话切换等）。
- 动画采集：吉祥物 30/30 帧唯一且 8 个状态均至少有 2 个不同采样；战狼浅/深各 80/80 帧唯一；自动切换录制中各动画阶段唯一帧数为 17 / 17 / 68，睡眠阶段静止且画布清空，末段回到雪动画 15 个唯一帧。分镜/动图均经 Pillow 解码校验帧数与时长。
- 已在真实 DSH 窗口中确认插件客户端加载（主题、卡通吉祥物及图标/资源路由正常）；完整的 8 状态自动切换序列和全部动画以离线 fixture 与无头浏览器录制验证，**未在真实 DSH 窗口中对所有模式逐一录屏**。不同 DSH 版本的 DOM 结构、插件面板或图标资源路径可能变化，真实环境以对应版本为准。
- 真实 DSH 的天气偏好是持久的：如果此前手动选定过某个模式，画面不会自动切换；在配置卡选择「自动」即可恢复。测试中使用的离线 fixture 每次新建独立存储，不影响真实 DSH 偏好。
- 为满足“可以动起来”的要求，weather 引擎与吉祥物不吃系统的 `prefers-reduced-motion: reduce`（代码中固定走连续动画分支）；对动态画面敏感的环境可在配置卡选「关闭」停止天气（吉祥物仍会持续动作），或在浏览器/系统中整体关闭本插件。
- 战狼角色是基于用户提供的《战狼 2》参考照片重新绘制的原创卡通动作；角色与英雄动作全部用矢量/Canvas 代码动态绘制，**不是逐帧位图素材仓库**；`docs/media/` 的 GIF/WebP 是从实际 Canvas 动画导出的预览。

---

## 归属、许可与非官方声明

- **天气引擎**：派生自 [moonmoonCL/dsh-composer-weather](https://github.com/moonmoonCL/dsh-composer-weather) `v0.1.2`（commit `ce5b3dd1d9e00f29bc4ddfb3987ae643b5e51073`，MIT License，Copyright (c) 2026 dsh-composer-weather contributors）。上游许可全文见 [LICENSE-dsh-composer-weather.txt](LICENSE-dsh-composer-weather.txt) 与 [vendor/dsh-composer-weather/LICENSE](vendor/dsh-composer-weather/LICENSE)；离线 fixture 使用的 React/ReactDOM 许可证见 `vendor/dsh-composer-weather/test/vendor/`。本仓库在其之上加入了自动模式、华为主题适配、原创建模与动画。
- **非官方声明**：本项目是个人非官方主题与同人创作，与华为、吴京、《战狼》系列片方或 DeepSeek 均无隶属、合作或授权关系；相关名称、商标、人物形象与作品权利归各自权利人所有。请仅用于个人学习、研究与主题定制。
- 除上述上游 MIT 部分外，本仓库未另行声明开源许可证。

---

## 常见维护入口

- 安装 / 更新：本页顶部「给 Agent 的一句话安装」与「手动安装」。
- 重新构建：`npm run build`；若只重建离线测试页，`node scripts/make_weather_fixture.mjs`。
- 检查加载：DSH 插件列表应出现 `ui-skin-huawei-style`（模块名 `dsh-huawei-style`）；客户端侧栏、吉祥物、天气与配置卡均来自同一个 `client.js`。
- 图标恢复：停用或移除插件即可触发 Host 清理；备份位于 `<DSH_HOME 或 ~/.dsh>/dsh-huawei-style/backup/`。

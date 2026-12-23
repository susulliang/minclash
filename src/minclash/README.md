# Minclash 定制层

Minclash 相对上游 Clash Verge Rev 的改动全部收敛在本目录，上游文件只保留必要的接入点，方便跟随上游更新。

当前上游基线：**Clash Verge Rev v2.6.0**（`src-tauri` 的合并基线，展示在设置页）。
Mini Klash 自身版本：**1.1.0**（`package.json` / `src-tauri/tauri.conf.json` / `src-tauri/Cargo.toml`）。

## 目录

```
src/minclash/
├── pages/
│   └── mini-player.tsx      # /mini 迷你播放器（独立窗口）
├── components/
│   ├── mini-cat.tsx         # 两态内联 SVG 猫字形（已连接 / 未连接）
│   ├── mini-mode-switch.tsx # 水平模式滑杆（Rules / Global / Direct）
│   ├── mini-traffic.tsx     # 复用完整版 TrafficGraph + useTrafficData
│   ├── mini-button.tsx      # 完整 UI 右上角「回到迷你」
│   └── mini-settings-card.tsx # 设置页版本信息 + 回到迷你
├── hooks/use-primary-proxy.ts
├── services/window.ts       # 主窗口 / 迷你窗口切换
├── locales/*.json           # 自有文案，运行时合并进 i18next
├── styles/mini.scss         # 玻璃拟态样式（浅色彩色 / 深色黑白灰）
├── version.ts               # Mini Klash / Clash Verge 版本常量
└── i18n.ts                  # 文案注入（不改上游 shared.json）
```

后端定制在 `src-tauri/src/minclash/`（迷你窗口创建与窗口切换命令）。

## 上游接入点

| 文件 | 改动 |
| --- | --- |
| `src/main.tsx` | 引入并调用 `installMinclashI18n()` |
| `src/pages/_routers.tsx` | `/mini` 顶层路由；`/` 仍使用上游 `HomePage` |
| `src/pages/_layout.tsx` | `.the-bar` 渲染 `MinclashMiniButton` |
| `src/pages/settings.tsx` | 渲染 `MinclashSettingsCard`（版本信息 + 回到迷你） |
| `src-tauri/src/lib.rs` | `mod minclash;`；`mini` 窗口的关闭请求改为隐藏到托盘 |
| `src-tauri/src/ipc.rs` | 注册 2 个窗口切换命令 |
| `src-tauri/src/utils/resolve/mod.rs` | 启动只创建迷你窗口 |
| `src-tauri/src/utils/window_manager.rs` | 托盘唤起主窗口时关闭迷你窗口 |
| `src-tauri/src/utils/resolve/window.rs` | 新增 `build_new_window_at(route)` |
| `src-tauri/capabilities/*.json` | `windows` / `webviews` 增加 `mini` |
| `eslint.config.ts` | 允许 `src/minclash/services/window.ts` 直接 `invoke` 自定义命令（未进入生成的 bindings） |

完整 UI 的 `/` 首页保持上游 `src/pages/home.tsx` 原样，Minclash 定制只作用于迷你窗口；完整 UI 的 Settings 仍从迷你窗口进入。

## 拉取上游后重新叠加

```bash
node scripts/minclash-apply.mjs --check   # 检查缺哪些接入点
node scripts/minclash-apply.mjs           # 幂等应用
```

脚本按精确锚点替换；上游改动导致锚点失配时会列出文件并返回非 0，按上表手动补齐即可。

## 窗口模型

- 启动：`mini` 窗口（420×560，`/mini`），不创建主窗口。
- 迷你 → 完整 UI：`minclash_open_main_window(route)`，先复用/创建 `main`，再销毁 `mini`。
- 完整 UI → 迷你：`minclash_open_mini_window`，先复用/创建 `mini`，再销毁 `main`（真正释放 WebView 内存）。
- 迷你窗口的关闭按钮（自绘按钮与系统边框按钮）只隐藏窗口到托盘，应用继续运行；主窗口的关闭行为保持上游原样（隐藏到托盘）。
- 托盘唤起主窗口时自动关闭迷你窗口，避免两个窗口并存。
- 窗口标签固定为 `main` / `mini`，创建前先 `get_webview_window` 复用，不会叠加。

## 版本与发布

- Mini Klash 版本：`1.1.0`，同时写入 `package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml` 与 `Cargo.lock`。
- 设置页同时展示 Mini Klash 版本与上游 Clash Verge Rev 基线版本（`2.6.0`，见 `src/minclash/version.ts`）。
- 发布流水线：`.github/workflows/minclash-release.yml`，由 tag 触发，例如：

```bash
git tag MiniKlash-v.1.1.0
git push origin MiniKlash-v.1.1.0
```

tag 格式为 `MiniKlash-v.<X.Y.Z>[.<N>]`（`MiniKlash-v` 前缀，`v` 后带一个点），第 4 段序号表示预发布构建；
基线版本必须与 `package.json` 一致。该前缀不会被上游 `release.yml` 的 `v*.*.*` 过滤命中。

## 文案

自有文案放在 `locales/<lang>.json` 的 `miniclash` 命名空间，由 `i18n.ts` 在 `languageChanged` 时深合并进 i18next。上游 `src/locales/*/shared.json` 不需要改动。

## 验证

```bash
pnpm typecheck
pnpm lint
pnpm web:build
```

Rust 侧需要在本机执行 `cargo check`（本仓库沙箱无 Rust 工具链）。

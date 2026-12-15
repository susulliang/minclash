#!/usr/bin/env node
/**
 * Minclash 定制层应用脚本。
 *
 * 用法：
 *   node scripts/minclash-apply.mjs           # 应用缺失的接入点（幂等）
 *   node scripts/minclash-apply.mjs --check   # 只检查，不写入；有未应用项时退出码 1
 *
 * 拉取上游后执行一次即可把 src/minclash/ 重新接回上游文件。
 * 若上游改动导致某个锚点找不到，脚本会报出具体文件，手动调整后重跑。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')
const write = (file, content) => fs.writeFileSync(path.join(ROOT, file), content)

const patches = [
  // ---------------------------------------------------------------- 前端
  {
    name: 'main.tsx: 注入 Minclash i18n',
    file: 'src/main.tsx',
    find: "import { BaseErrorBoundary } from './components/base'\nimport { router } from './pages/_routers'",
    replace:
      "import { BaseErrorBoundary } from './components/base'\nimport { installMinclashI18n } from './minclash'\nimport { router } from './pages/_routers'",
  },
  {
    name: 'main.tsx: 启动时安装文案',
    file: 'src/main.tsx',
    find: 'const bootstrap = async () => {\n  const { initialThemeMode } = await preloadAppData()',
    replace:
      'const bootstrap = async () => {\n  installMinclashI18n()\n  const { initialThemeMode } = await preloadAppData()',
  },
  {
    name: '_routers.tsx: 引入 Minclash 页面',
    file: 'src/pages/_routers.tsx',
    find: "import Layout from './_layout'\nimport ConnectionsPage from './connections'\nimport HomePage from './home'",
    replace:
      "import { MinclashHome, MiniPlayer } from '@/minclash'\n\nimport Layout from './_layout'\nimport ConnectionsPage from './connections'",
  },
  {
    name: '_routers.tsx: 首页替换为精简首页',
    file: 'src/pages/_routers.tsx',
    find: '    Component: HomePage,',
    replace: '    Component: MinclashHome,',
  },
  {
    name: '_routers.tsx: 注册 /mini 顶层路由',
    file: 'src/pages/_routers.tsx',
    find: 'export const router = createBrowserRouter([\n  {\n    path: \'/\',\n    Component: Layout,',
    replace:
      "export const router = createBrowserRouter([\n  {\n    path: '/mini',\n    Component: MiniPlayer,\n  },\n  {\n    path: '/',\n    Component: Layout,",
  },
  {
    name: '_layout.tsx: 引入回到迷你按钮',
    file: 'src/pages/_layout.tsx',
    find: "import { useWindowDecorations } from '@/hooks/use-window'\nimport { useThemeMode } from '@/services/states'",
    replace:
      "import { useWindowDecorations } from '@/hooks/use-window'\nimport { MinclashMiniButton } from '@/minclash'\nimport { useThemeMode } from '@/services/states'",
  },
  {
    name: '_layout.tsx: 右上角渲染按钮',
    file: 'src/pages/_layout.tsx',
    find: '            <div className="the-bar"></div>',
    replace:
      '            <div className="the-bar">\n              <MinclashMiniButton />\n            </div>',
  },

  // ---------------------------------------------------------------- Rust
  {
    name: 'lib.rs: 注册 minclash 模块',
    file: 'src-tauri/src/lib.rs',
    find: 'mod enhance;\nmod feat;\nmod module;',
    replace: 'mod enhance;\nmod feat;\nmod minclash;\nmod module;',
  },
  {
    name: 'lib.rs: 注册窗口切换命令',
    file: 'src-tauri/src/lib.rs',
    find: '            cmd::get_unlock_items,\n            cmd::check_media_unlock,\n        ]',
    replace:
      '            cmd::get_unlock_items,\n            cmd::check_media_unlock,\n            // Minclash 迷你窗口 / 主窗口切换\n            minclash::window::minclash_open_main_window,\n            minclash::window::minclash_open_mini_window,\n        ]',
  },
  {
    name: 'resolve/mod.rs: 启动只开启迷你窗口',
    file: 'src-tauri/src/utils/resolve/mod.rs',
    find: '    WindowManager::create_window(!is_silent_start).await;',
    replace:
      '    // Minclash：启动只创建迷你窗口，完整 UI 主窗口在点击 Settings 时按需创建\n    crate::minclash::window::create_startup_window(!is_silent_start).await;',
  },
  {
    name: 'resolve/mod.rs: 移除未使用的 WindowManager 导入',
    file: 'src-tauri/src/utils/resolve/mod.rs',
    find: '    utils::{init, server, window_manager::WindowManager},',
    replace: '    utils::{init, server},',
  },
  {
    name: 'window_manager.rs: 唤起主窗口时关闭迷你窗口',
    file: 'src-tauri/src/utils/window_manager.rs',
    find: '        if !should_handle_window_operation() {\n            return WindowOperationResult::NoAction;\n        }\n\n        logging!(info, Type::Window, "开始智能显示主窗口");',
    replace:
      '        if !should_handle_window_operation() {\n            return WindowOperationResult::NoAction;\n        }\n\n        // Minclash：托盘/外部唤起主窗口时，关闭迷你窗口，避免同时存在两个窗口\n        crate::minclash::window::close_mini_window();\n\n        logging!(info, Type::Window, "开始智能显示主窗口");',
  },
  {
    name: 'resolve/window.rs: 支持指定启动路由',
    file: 'src-tauri/src/utils/resolve/window.rs',
    find: '/// 构建新的 WebView 窗口\npub async fn build_new_window() -> Result<WebviewWindow, String> {\n    let app_handle = handle::Handle::app_handle();\n\n    let config = Config::verge().await;\n    let latest = config.latest_arc();\n    let start_page = latest.start_page.as_deref().unwrap_or("/");',
    replace:
      '/// 构建新的 WebView 窗口\npub async fn build_new_window() -> Result<WebviewWindow, String> {\n    build_new_window_at(None).await\n}\n\n/// 构建新的 WebView 窗口，可指定启动路由（Minclash 从迷你窗口进入完整 UI 时使用）\npub async fn build_new_window_at(start_page_override: Option<&str>) -> Result<WebviewWindow, String> {\n    let app_handle = handle::Handle::app_handle();\n\n    let config = Config::verge().await;\n    let latest = config.latest_arc();\n    let configured_page = latest.start_page.as_deref().unwrap_or("/");\n    let start_page = start_page_override.unwrap_or(configured_page);',
  },

  // ------------------------------------------------------------ capabilities
  {
    name: 'capabilities/desktop.json: 允许 mini 窗口',
    file: 'src-tauri/capabilities/desktop.json',
    find: '  "webviews": ["main"],\n  "windows": ["main"],',
    replace: '  "webviews": ["main", "mini"],\n  "windows": ["main", "mini"],',
  },
  {
    name: 'capabilities/migrated.json: 允许 mini 窗口',
    file: 'src-tauri/capabilities/migrated.json',
    find: '  "windows": ["main"],',
    replace: '  "windows": ["main", "mini"],',
  },
  {
    name: 'capabilities/desktop-windows.json: 允许 mini 窗口',
    file: 'src-tauri/capabilities/desktop-windows.json',
    find: '  "windows": ["main"],',
    replace: '  "windows": ["main", "mini"],',
  },
]

let changed = 0
let missing = 0

for (const patch of patches) {
  const content = read(patch.file)
  if (content.includes(patch.replace)) {
    console.log(`✓ 已应用  ${patch.name}`)
    continue
  }

  if (!content.includes(patch.find)) {
    console.error(`✗ 找不到锚点  ${patch.name}  (${patch.file})`)
    missing += 1
    continue
  }

  if (checkOnly) {
    console.error(`! 待应用  ${patch.name}`)
    missing += 1
    continue
  }

  write(patch.file, content.replace(patch.find, patch.replace))
  console.log(`+ 已应用  ${patch.name}`)
  changed += 1
}

if (missing > 0) {
  console.error(
    `\n有 ${missing} 个接入点未应用：上游可能已改动，请按 src/minclash/README.md 手动处理。`,
  )
  process.exit(1)
}

console.log(
  changed > 0
    ? `\n完成：新增 ${changed} 处接入。`
    : '\n完成：所有接入点都已是最新状态。',
)

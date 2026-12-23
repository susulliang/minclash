#!/usr/bin/env node
/**
 * Minclash integration script.
 *
 * Usage:
 *   node scripts/minclash-apply.mjs           # apply missing integration points (idempotent)
 *   node scripts/minclash-apply.mjs --check   # check only, exit 1 when something is missing
 *
 * Run once after syncing upstream to re-attach src/minclash/ to upstream files.
 * When an anchor is missing, the script reports the file; adjust manually and rerun.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')
const write = (file, content) =>
  fs.writeFileSync(path.join(ROOT, file), content)

const patches = [
  // ---------------------------------------------------------------- frontend
  {
    name: 'main.tsx: install Minclash i18n',
    file: 'src/main.tsx',
    find: "import { BaseErrorBoundary } from './components/base'\nimport { router } from './pages/_routers'",
    replace:
      "import { BaseErrorBoundary } from './components/base'\nimport { installMinclashI18n } from './minclash'\nimport { router } from './pages/_routers'",
  },
  {
    name: 'main.tsx: call installMinclashI18n on bootstrap',
    file: 'src/main.tsx',
    find: 'const bootstrap = async () => {\n  const appDataPromise = preloadAppData()',
    replace:
      'const bootstrap = async () => {\n  installMinclashI18n()\n  const appDataPromise = preloadAppData()',
  },
  {
    name: '_routers.tsx: import MiniPlayer',
    file: 'src/pages/_routers.tsx',
    find: "import Layout from './_layout'\nimport { navItems } from './_navigation'",
    replace:
      "import { MiniPlayer } from '@/minclash'\n\nimport Layout from './_layout'\nimport { navItems } from './_navigation'",
  },
  {
    name: '_routers.tsx: register /mini route',
    file: 'src/pages/_routers.tsx',
    find: "export const router = createBrowserRouter([\n  {\n    path: '/',\n    Component: Layout,",
    replace:
      "export const router = createBrowserRouter([\n  {\n    path: '/mini',\n    Component: MiniPlayer,\n  },\n  {\n    path: '/',\n    Component: Layout,",
  },
  {
    name: '_layout.tsx: import MinclashMiniButton',
    file: 'src/pages/_layout.tsx',
    find: "import { useWindowDecorations } from '@/hooks/use-window'\nimport { useEventBus } from '@/services/bus'",
    replace:
      "import { useWindowDecorations } from '@/hooks/use-window'\nimport { MinclashMiniButton } from '@/minclash'\nimport { useEventBus } from '@/services/bus'",
  },
  {
    name: '_layout.tsx: render MinclashMiniButton in top bar',
    file: 'src/pages/_layout.tsx',
    find: '            <div className="the-bar"></div>',
    replace:
      '            <div className="the-bar">\n              <MinclashMiniButton />\n            </div>',
  },
  {
    name: 'settings.tsx: import MinclashSettingsCard',
    file: 'src/pages/settings.tsx',
    find: "import { SettingsSearch } from '@/components/setting/settings-search'\nimport { showNotice } from '@/services/notice-service'",
    replace:
      "import { SettingsSearch } from '@/components/setting/settings-search'\nimport { MinclashSettingsCard } from '@/minclash'\nimport { showNotice } from '@/services/notice-service'",
  },
  {
    name: 'settings.tsx: render MinclashSettingsCard',
    file: 'src/pages/settings.tsx',
    find: `            <Grid size={6}>
              <Box
                sx={{
                  borderRadius: 2,
                  marginBottom: 1.5,
                  backgroundColor: isDark ? '#282a36' : '#ffffff',
                }}
              >
                <SettingSystem onError={onError} />
              </Box>`,
    replace: `            <Grid size={6}>
              <Box
                sx={{
                  borderRadius: 2,
                  marginBottom: 1.5,
                  backgroundColor: isDark ? '#282a36' : '#ffffff',
                }}
              >
                <MinclashSettingsCard />
              </Box>
              <Box
                sx={{
                  borderRadius: 2,
                  marginBottom: 1.5,
                  backgroundColor: isDark ? '#282a36' : '#ffffff',
                }}
              >
                <SettingSystem onError={onError} />
              </Box>`,
  },

  // ------------------------------------------------------------------- Rust
  {
    name: 'eslint.config.ts: allow invoke in the Minclash window service',
    file: 'eslint.config.ts',
    find: `  {
    files: ['src/services/cmds.ts'],
    rules: ipcBoundaryRules({ allowCommands: true }),
  },`,
    replace: `  {
    files: ['src/services/cmds.ts'],
    rules: ipcBoundaryRules({ allowCommands: true }),
  },
  {
    // Minclash window switching commands are registered in ipc.rs but are not
    // part of the generated bindings, so this service module owns the invoke.
    files: ['src/minclash/services/window.ts'],
    rules: ipcBoundaryRules({ allowInvoke: true }),
  },`,
  },
  {
    name: 'lib.rs: register minclash module',
    file: 'src-tauri/src/lib.rs',
    find: 'mod enhance;\nmod feat;\npub mod ipc;\nmod process;',
    replace:
      'mod enhance;\nmod feat;\npub mod ipc;\nmod minclash;\nmod process;',
  },
  {
    name: 'lib.rs: hide the mini window instead of exiting on close',
    file: 'src-tauri/src/lib.rs',
    find: `            _ => {}
        },
        _ => {}
    });`,
    replace: `            _ => {}
        },
        // Minclash: 迷你窗口关闭时隐藏到托盘，而不是退出应用
        tauri::RunEvent::WindowEvent { label, event, .. }
            if label == crate::minclash::window::MINI_WINDOW_LABEL =>
        {
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                crate::minclash::window::handle_mini_window_close(&event);
            }
        }
        _ => {}
    });`,
  },
  {
    name: 'ipc.rs: register window switching commands',
    file: 'src-tauri/src/ipc.rs',
    find: '            cmd::check_media_unlock_item,\n        ])',
    replace:
      '            cmd::check_media_unlock_item,\n            // Minclash mini/main window switching\n            crate::minclash::window::minclash_open_main_window,\n            crate::minclash::window::minclash_open_mini_window,\n            crate::minclash::window::minclash_hide_mini_window,\n        ])',
  },
  {
    name: 'resolve/mod.rs: expose the window script helper to Minclash',
    file: 'src-tauri/src/utils/resolve/mod.rs',
    find: 'mod window_script;',
    replace: 'pub(crate) mod window_script;',
  },
  {
    name: 'resolve/mod.rs: start with the mini window',
    file: 'src-tauri/src/utils/resolve/mod.rs',
    find: '    WindowManager::create_window(!is_silent_start).await;',
    replace:
      '    // Minclash: only create the mini window at startup\n    crate::minclash::window::create_startup_window(!is_silent_start).await;',
  },
  {
    name: 'resolve/mod.rs: drop unused WindowManager import',
    file: 'src-tauri/src/utils/resolve/mod.rs',
    find: '    utils::{init, server, window_manager::WindowManager},',
    replace: '    utils::{init, server},',
  },
  {
    name: 'window_manager.rs: close mini window when showing main',
    file: 'src-tauri/src/utils/window_manager.rs',
    find: '        logging!(debug, Type::Window, "开始智能显示主窗口");',
    replace:
      '        // Minclash: close the mini window to avoid two windows at once\n        crate::minclash::window::close_mini_window();\n\n        logging!(debug, Type::Window, "开始智能显示主窗口");',
  },
  {
    name: 'resolve/window.rs: allow a custom start route',
    file: 'src-tauri/src/utils/resolve/window.rs',
    find: 'pub async fn build_new_window() -> Result<WebviewWindow, String> {\n    let app_handle = handle::Handle::app_handle();\n\n    let config = Config::verge().await;\n    let latest = config.latest_arc();\n    let start_page = latest.start_page.as_deref().unwrap_or("/");',
    replace:
      'pub async fn build_new_window() -> Result<WebviewWindow, String> {\n    build_new_window_at(None).await\n}\n\n/// Build a new WebView window with an optional start route (used by Minclash).\npub async fn build_new_window_at(start_page_override: Option<&str>) -> Result<WebviewWindow, String> {\n    let app_handle = handle::Handle::app_handle();\n\n    let config = Config::verge().await;\n    let latest = config.latest_arc();\n    let configured_page = latest.start_page.as_deref().unwrap_or("/");\n    let start_page = start_page_override.unwrap_or(configured_page);',
  },

  // ------------------------------------------------------------ capabilities
  {
    name: 'capabilities/desktop.json: allow mini window',
    file: 'src-tauri/capabilities/desktop.json',
    find: '  "webviews": ["main"],\n  "windows": ["main"],',
    replace: '  "webviews": ["main", "mini"],\n  "windows": ["main", "mini"],',
  },
  {
    name: 'capabilities/migrated.json: allow mini window',
    file: 'src-tauri/capabilities/migrated.json',
    find: '  "windows": ["main"],',
    replace: '  "windows": ["main", "mini"],',
  },
  {
    name: 'capabilities/desktop-windows.json: allow mini window',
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
    console.log(`✓ applied  ${patch.name}`)
    continue
  }

  if (!content.includes(patch.find)) {
    console.error(`✗ anchor missing  ${patch.name}  (${patch.file})`)
    missing += 1
    continue
  }

  if (checkOnly) {
    console.error(`! pending  ${patch.name}`)
    missing += 1
    continue
  }

  write(patch.file, content.replace(patch.find, patch.replace))
  console.log(`+ applied  ${patch.name}`)
  changed += 1
}

if (missing > 0) {
  console.error(
    `\n${missing} integration point(s) are not applied. See src/minclash/README.md.`,
  )
  process.exit(1)
}

console.log(
  changed > 0
    ? `\nDone: applied ${changed} integration point(s).`
    : '\nDone: all integration points are up to date.',
)

// Minclash commands are registered in src-tauri/src/ipc.rs but not part of the
// upstream generated bindings, so this service module invokes them directly.
import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

export const isTauriRuntime = () =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/**
 * 切换到完整 UI 主窗口：Rust 侧会复用已有 main 窗口，随后销毁迷你窗口。
 * 浏览器 / mock 环境下返回 false，由调用方自行降级。
 */
export const openFullUIWindow = async (route = '/') => {
  if (!isTauriRuntime()) return false
  try {
    await invoke('minclash_open_main_window', { route })
  } catch (error) {
    // 迷你窗口会在此命令执行期间被销毁，IPC 报错属正常现象
    console.warn('[Minclash] open main window:', error)
  }
  return true
}

/** 切换回迷你窗口：Rust 侧复用已有 mini 窗口，随后销毁 main 窗口 */
export const openMiniWindow = async () => {
  if (!isTauriRuntime()) return false
  try {
    await invoke('minclash_open_mini_window')
  } catch (error) {
    console.warn('[Minclash] open mini window:', error)
  }
  return true
}

/** 关闭当前窗口（迷你窗口右上角的关闭按钮） */
export const closeCurrentWindow = () => {
  if (!isTauriRuntime()) return
  void getCurrentWindow()
    .close()
    .catch((error) => console.warn('[Minclash] close window:', error))
}

//! Minclash 定制后端：迷你播放器独立窗口。
//!
//! 所有与上游不同的窗口行为都收敛在这里，上游只保留极少量接入点：
//! - `lib.rs`：注册模块与 2 个命令
//! - `utils/resolve/mod.rs`：启动时创建迷你窗口
//! - `utils/window_manager.rs`：托盘唤起主窗口时关闭迷你窗口

pub mod window;

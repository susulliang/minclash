import {
  BoltRounded,
  CheckRounded,
  ChevronRightRounded,
  CloseRounded,
  PowerSettingsNewRounded,
  RefreshRounded,
  SettingsRounded,
  UnfoldMoreRounded,
} from '@mui/icons-material'
import {
  CircularProgress,
  IconButton,
  Popover,
  ThemeProvider,
  Tooltip,
  createTheme,
} from '@mui/material'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { useProxyDelayState } from '@/hooks/use-proxy-delay-state'
import { useProxySelection } from '@/hooks/use-proxy-selection'
import { useSystemProxyState } from '@/hooks/use-system-proxy-state'
import { MiniCat } from '@/minclash/components/mini-cat'
import { MiniModeSwitch } from '@/minclash/components/mini-mode-switch'
import { MiniTraffic } from '@/minclash/components/mini-traffic'
import { usePrimaryProxy } from '@/minclash/hooks/use-primary-proxy'
import { useMiniT } from '@/minclash/i18n'
import {
  hideMiniWindow,
  isTauriRuntime,
  openFullUIWindow,
} from '@/minclash/services/window'
import '@/minclash/styles/mini.scss'
import { hideInitialOverlay } from '@/pages/_layout/utils/initial-loading-overlay'
import delayManager from '@/services/delay'
import { useThemeMode } from '@/services/states'
import type { ResolvedProxyMember } from '@/types/proxy-view'

const EMPTY_MEMBER: ResolvedProxyMember = {
  kind: 'unresolved',
  ref: { kind: 'unresolved', name: '', reason: 'missing' },
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const getDelayTone = (delay: number) => {
  if (delay < 0) return 'unknown'
  if (delay >= 1e6) return 'timeout'
  if (delay < 200) return 'fast'
  if (delay < 400) return 'ok'
  return 'slow'
}

const formatDelay = (delay: number, timeoutText: string) => {
  if (delay === -2) return '…'
  if (delay < 0) return '—'
  if (delay >= 1e6) return timeoutText
  return `${delay} ms`
}

const MiniPlayer = () => {
  const mt = useMiniT()
  const navigate = useNavigate()
  const mode = useThemeMode()
  const isDark = mode === 'dark'
  const miniTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: isDark ? 'dark' : 'light',
          // 深色主题为黑白单色，流量图也跟随 palette 使用灰阶
          primary: { main: isDark ? '#e6e6e8' : '#8b7cff' },
          secondary: { main: isDark ? '#9a9aa0' : '#ec6f9c' },
        },
      }),
    [isDark],
  )

  // 迷你窗口是独立页面，需要自己收起 index.html 的启动遮罩
  useEffect(() => {
    const timer = hideInitialOverlay()
    return () => {
      if (timer) window.clearTimeout(timer)
    }
  }, [])

  const {
    groupName,
    currentName,
    currentProxy,
    currentMember,
    nodes,
    hasSubscription,
  } = usePrimaryProxy()
  const { indicator, toggleSystemProxy } = useSystemProxyState()
  const { select } = useProxySelection()
  const { delayValue, onDelay } = useProxyDelayState(
    currentMember ?? EMPTY_MEMBER,
    groupName,
  )

  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const leavingRef = useRef(false)

  // 迷你窗口与完整 UI 主窗口之间切换；浏览器里降级为路由跳转
  const goFullUI = (route: string) => {
    if (leavingRef.current) return
    leavingRef.current = true
    setLeaving(true)
    const delay = prefersReducedMotion() ? 0 : 200
    window.setTimeout(() => {
      void openFullUIWindow(route).then((opened) => {
        if (!opened) navigate(route)
      })
    }, delay)
  }

  const handleConnect = async () => {
    if (busy || !hasSubscription) return
    setBusy(true)
    try {
      await Promise.all([
        toggleSystemProxy(!indicator),
        new Promise((resolve) => window.setTimeout(resolve, 420)),
      ])
    } catch (error) {
      console.error('[MiniPlayer] 切换连接状态失败:', error)
    } finally {
      setBusy(false)
    }
  }

  const handlePickNode = (name: string) => {
    setMenuAnchor(null)
    if (!groupName || name === currentName) return
    select(groupName, name, currentName ?? undefined)
  }

  const connected = indicator && Boolean(currentName)
  const status = !hasSubscription ? 'empty' : connected ? 'connected' : 'idle'
  const timeoutText = mt('shared.labels.timeout')
  const delayText = formatDelay(delayValue, timeoutText)
  const delayTone = getDelayTone(delayValue)
  const statusText = connected
    ? mt('miniclash.status.connected')
    : mt('miniclash.status.disconnected')
  const menuNodes = nodes.filter((node) => node.name !== 'DIRECT')

  return (
    <ThemeProvider theme={miniTheme}>
      <div
        className={`mini-page${leaving ? ' is-leaving' : ''}`}
        data-theme={isDark ? 'dark' : 'light'}
        data-status={status}
      >
        <div className="mini-orb mini-orb--a" aria-hidden />
        <div className="mini-orb mini-orb--b" aria-hidden />
        <div className="mini-orb mini-orb--c" aria-hidden />
        <div className="mini-grain" aria-hidden />
        <div className="mini-drag" data-tauri-drag-region="true" aria-hidden />

        <div className="mini-shell">
          <section className="mini-card">
            <span className="mini-card__sheen" aria-hidden />

            <header className="mini-head">
              <div className="mini-identity" data-tauri-drag-region="true">
                <span className="mini-cat" key={status}>
                  <MiniCat connected={connected} />
                </span>
                <div className="mini-identity__text">
                  <span className="mini-brand">Mini Klash</span>
                  <span className="mini-status">
                    <i className={`mini-dot mini-dot--${status}`} />
                    {statusText}
                  </span>
                </div>
              </div>

              <div className="mini-head__actions">
                {isTauriRuntime() && (
                  <Tooltip title={mt('shared.actions.close')} arrow>
                    <IconButton
                      className="mini-settings mini-close"
                      size="small"
                      onClick={() => void hideMiniWindow()}
                      aria-label={mt('shared.actions.close')}
                    >
                      <CloseRounded fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
                <Tooltip title={mt('miniclash.actions.openFullUI')} arrow>
                  <IconButton
                    className="mini-settings"
                    size="small"
                    onClick={() => goFullUI('/settings')}
                    aria-label={mt('miniclash.actions.openFullUI')}
                  >
                    <SettingsRounded fontSize="small" />
                  </IconButton>
                </Tooltip>
              </div>
            </header>

            {hasSubscription ? (
              <>
                <div className="mini-node">
                  <div className="mini-node__top">
                    <span className="mini-label">
                      {mt('miniclash.labels.currentNode')}
                    </span>
                    <span className="mini-tag">{groupName}</span>
                  </div>

                  <div
                    className="mini-node__name"
                    title={currentName ?? undefined}
                  >
                    {currentProxy?.name ?? (
                      <span className="mini-node__placeholder">
                        {mt('miniclash.labels.noNode')}
                      </span>
                    )}
                  </div>

                  <div className="mini-node__meta">
                    <span className="mini-tag mini-tag--ghost">
                      {currentProxy?.type ?? '—'}
                    </span>
                    <button
                      type="button"
                      className={`mini-latency mini-latency--${delayTone}`}
                      onClick={() => onDelay()}
                      title={mt('miniclash.actions.retryDelay')}
                    >
                      <i className="mini-latency__pulse" />
                      {delayText}
                      <RefreshRounded className="mini-latency__icon" />
                    </button>
                  </div>
                </div>

                <div className="mini-live">
                  <MiniModeSwitch />
                  <MiniTraffic />
                </div>

                <button
                  type="button"
                  className={`mini-connect ${connected ? 'is-on' : 'is-off'}`}
                  onClick={handleConnect}
                  disabled={busy}
                >
                  {busy ? (
                    <CircularProgress
                      size={18}
                      className="mini-connect__spinner"
                    />
                  ) : (
                    <PowerSettingsNewRounded className="mini-connect__icon" />
                  )}
                  <span>
                    {busy
                      ? mt('miniclash.status.pending')
                      : connected
                        ? mt('miniclash.actions.disconnect')
                        : mt('miniclash.actions.connect')}
                  </span>
                </button>

                <button
                  type="button"
                  className="mini-switch"
                  onClick={(event) => setMenuAnchor(event.currentTarget)}
                  aria-haspopup="listbox"
                >
                  <BoltRounded className="mini-switch__icon" />
                  <span className="mini-switch__label">
                    {mt('miniclash.actions.switchNode')}
                  </span>
                  <span className="mini-switch__value">
                    {currentName ?? '—'}
                  </span>
                  <UnfoldMoreRounded className="mini-switch__chevron" />
                </button>
              </>
            ) : (
              <div className="mini-empty">
                <span className="mini-empty__emoji">🫧</span>
                <div className="mini-empty__title">
                  {mt('miniclash.labels.noSubscription')}
                </div>
                <div className="mini-empty__hint">
                  {mt('miniclash.labels.noSubscriptionHint')}
                </div>
                <button
                  type="button"
                  className="mini-empty__action"
                  onClick={() => goFullUI('/profile')}
                >
                  {mt('miniclash.actions.addSubscription')}
                  <ChevronRightRounded fontSize="small" />
                </button>
              </div>
            )}

            <footer className="mini-foot">
              <span>{mt('miniclash.labels.footerHint')}</span>
              <button type="button" onClick={() => goFullUI('/')}>
                {mt('miniclash.actions.openFullUI')}
                <ChevronRightRounded fontSize="inherit" />
              </button>
            </footer>
          </section>
        </div>

        <Popover
          open={Boolean(menuAnchor)}
          anchorEl={menuAnchor}
          onClose={() => setMenuAnchor(null)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          slotProps={{
            paper: {
              className: isDark ? 'mini-menu mini-menu--dark' : 'mini-menu',
              elevation: 0,
            },
          }}
        >
          <div className="mini-menu__head">
            <span>{mt('miniclash.actions.switchNode')}</span>
            <span className="mini-menu__group">{groupName}</span>
          </div>
          <div className="mini-menu__list" role="listbox">
            {menuNodes.length === 0 && (
              <div className="mini-menu__empty">
                {mt('miniclash.labels.noNode')}
              </div>
            )}
            {menuNodes.map((node) => {
              const delay = delayManager.getDelayFix(node.member, groupName)
              const active = node.name === currentName
              return (
                <button
                  type="button"
                  key={node.name}
                  role="option"
                  aria-selected={active}
                  className={`mini-menu__item${active ? ' is-active' : ''}`}
                  onClick={() => handlePickNode(node.name)}
                >
                  <span
                    className={`mini-menu__dot mini-menu__dot--${getDelayTone(delay)}`}
                  />
                  <span className="mini-menu__name">{node.name}</span>
                  <span className="mini-menu__delay">
                    {formatDelay(delay, timeoutText)}
                  </span>
                  {active && <CheckRounded fontSize="inherit" />}
                </button>
              )
            })}
          </div>
        </Popover>
      </div>
    </ThemeProvider>
  )
}

export default MiniPlayer

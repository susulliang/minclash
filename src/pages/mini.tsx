import {
  BoltRounded,
  CheckRounded,
  ChevronRightRounded,
  PowerSettingsNewRounded,
  RefreshRounded,
  SettingsRounded,
  UnfoldMoreRounded,
} from '@mui/icons-material'
import {
  CircularProgress,
  IconButton,
  Popover,
  Tooltip,
  useTheme,
} from '@mui/material'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import '@/assets/styles/mini.scss'

import { usePrimaryProxy } from '@/hooks/use-primary-proxy'
import { useProxyDelayState } from '@/hooks/use-proxy-delay-state'
import { useProxySelection } from '@/hooks/use-proxy-selection'
import { useSystemProxyState } from '@/hooks/use-system-proxy-state'
import delayManager from '@/services/delay'

const EMPTY_PROXY: IProxyItem = {
  name: '',
  type: 'Empty',
  udp: false,
  xudp: false,
  tfo: false,
  mptcp: false,
  smux: false,
  history: [],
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
  const { t } = useTranslation()
  const navigate = useNavigate()
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const { mode, groupName, currentName, currentProxy, nodes, hasSubscription } =
    usePrimaryProxy()
  const { indicator, toggleSystemProxy } = useSystemProxyState()
  const { changeProxy } = useProxySelection()
  const { delayValue, onDelay } = useProxyDelayState(
    currentProxy ?? EMPTY_PROXY,
    groupName,
  )

  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const leavingRef = useRef(false)

  const goFullUI = (path: string) => {
    if (leavingRef.current) return
    leavingRef.current = true
    setLeaving(true)
    const delay = prefersReducedMotion() ? 0 : 220
    window.setTimeout(() => navigate(path), delay)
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
    changeProxy(groupName, name, currentName ?? undefined)
  }

  const connected = indicator && Boolean(currentName)
  const status = !hasSubscription ? 'empty' : connected ? 'connected' : 'idle'
  const cat = status === 'connected' ? '🐱' : status === 'empty' ? '🫧' : '😴'
  const timeoutText = t('shared.labels.timeout')
  const delayText = formatDelay(delayValue, timeoutText)
  const delayTone = getDelayTone(delayValue)
  const statusText = connected
    ? t('home.components.miniPlayer.connected')
    : t('home.components.miniPlayer.disconnected')
  const modeLabel = t(`home.components.clashMode.labels.${mode}` as const)
  const menuNodes = nodes.filter((node) => node.name !== 'DIRECT')

  return (
    <div
      className={`mini-page${leaving ? ' is-leaving' : ''}`}
      data-theme={isDark ? 'dark' : 'light'}
      data-status={status}
    >
      <div className="mini-orb mini-orb--a" aria-hidden />
      <div className="mini-orb mini-orb--b" aria-hidden />
      <div className="mini-orb mini-orb--c" aria-hidden />
      <div className="mini-grain" aria-hidden />

      <div className="mini-shell">
        <section className="mini-card">
          <span className="mini-card__sheen" aria-hidden />

          <header className="mini-head">
            <div className="mini-identity">
              <span className="mini-cat" key={status}>
                {cat}
              </span>
              <div className="mini-identity__text">
                <span className="mini-brand">Minclash</span>
                <span className="mini-status">
                  <i className={`mini-dot mini-dot--${status}`} />
                  {statusText}
                  <span className="mini-status__mode">{modeLabel}</span>
                </span>
              </div>
            </div>

            <Tooltip title={t('home.components.miniPlayer.openFullUI')} arrow>
              <IconButton
                className="mini-settings"
                size="small"
                onClick={() => goFullUI('/settings')}
                aria-label={t('home.components.miniPlayer.openFullUI')}
              >
                <SettingsRounded fontSize="small" />
              </IconButton>
            </Tooltip>
          </header>

          {hasSubscription ? (
            <>
              <div className="mini-node">
                <div className="mini-node__top">
                  <span className="mini-label">
                    {t('home.components.currentProxy.title')}
                  </span>
                  <span className="mini-tag">{groupName}</span>
                </div>

                <div className="mini-node__name" title={currentName ?? undefined}>
                  {currentProxy?.name ?? (
                    <span className="mini-node__placeholder">
                      {t('home.components.miniPlayer.noNode')}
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
                    title={t('home.components.currentProxy.actions.refreshDelay')}
                  >
                    <i className="mini-latency__pulse" />
                    {delayText}
                    <RefreshRounded className="mini-latency__icon" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={`mini-connect ${connected ? 'is-on' : 'is-off'}`}
                onClick={handleConnect}
                disabled={busy}
              >
                {busy ? (
                  <CircularProgress size={18} className="mini-connect__spinner" />
                ) : (
                  <PowerSettingsNewRounded className="mini-connect__icon" />
                )}
                <span>
                  {busy
                    ? t('home.components.miniPlayer.pending')
                    : connected
                      ? t('home.components.miniPlayer.disconnect')
                      : t('home.components.miniPlayer.connect')}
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
                  {t('home.components.miniPlayer.switchNode')}
                </span>
                <span className="mini-switch__value">{currentName ?? '—'}</span>
                <UnfoldMoreRounded className="mini-switch__chevron" />
              </button>
            </>
          ) : (
            <div className="mini-empty">
              <span className="mini-empty__emoji">🫧</span>
              <div className="mini-empty__title">
                {t('home.components.miniPlayer.noSubscription')}
              </div>
              <div className="mini-empty__hint">
                {t('home.components.miniPlayer.noSubscriptionHint')}
              </div>
              <button
                type="button"
                className="mini-empty__action"
                onClick={() => goFullUI('/profile')}
              >
                {t('home.components.miniPlayer.addSubscription')}
                <ChevronRightRounded fontSize="small" />
              </button>
            </div>
          )}

          <footer className="mini-foot">
            <span>{t('home.components.miniPlayer.footerHint')}</span>
            <button type="button" onClick={() => goFullUI('/')}>
              {t('home.components.miniPlayer.openFullUI')}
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
            className: 'mini-menu',
            elevation: 0,
          },
        }}
      >
        <div className="mini-menu__head">
          <span>{t('home.components.miniPlayer.switchNode')}</span>
          <span className="mini-menu__group">{groupName}</span>
        </div>
        <div className="mini-menu__list" role="listbox">
          {menuNodes.length === 0 && (
            <div className="mini-menu__empty">
              {t('home.components.miniPlayer.noNode')}
            </div>
          )}
          {menuNodes.map((node) => {
            const delay = delayManager.getDelayFix(node, groupName)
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
  )
}

export default MiniPlayer

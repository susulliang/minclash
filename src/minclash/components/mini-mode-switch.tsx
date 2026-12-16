import { useLockFn } from 'ahooks'
import { useTranslation } from 'react-i18next'
import { closeAllConnections } from 'tauri-plugin-mihomo-api'

import { useVerge } from '@/hooks/use-verge'
import {
  useAppRefreshers,
  useClashConfigData,
} from '@/providers/app-data-context'
import { patchClashMode } from '@/services/cmds'

const MODES = ['rule', 'global', 'direct'] as const
type ClashMode = (typeof MODES)[number]

const isClashMode = (mode?: string): mode is ClashMode =>
  !!mode && (MODES as readonly string[]).includes(mode)

/**
 * 迷你播放器里的水平模式滑杆。
 * 数据与行为和完整版的 ClashModeCard 保持一致：patchClashMode + refreshClashConfig。
 */
export const MiniModeSwitch = () => {
  const { t } = useTranslation()
  const { clashConfig } = useClashConfigData()
  const { refreshClashConfig } = useAppRefreshers()
  const { verge } = useVerge()

  const current = clashConfig?.mode?.toLowerCase()
  const activeMode = isClashMode(current) ? current : undefined
  const activeIndex = activeMode ? MODES.indexOf(activeMode) : 0

  const onChangeMode = useLockFn(async (mode: ClashMode) => {
    if (mode === activeMode) return
    if (verge?.auto_close_connection) {
      closeAllConnections()
    }

    try {
      await patchClashMode(mode)
      refreshClashConfig()
    } catch (error) {
      console.error('[Minclash] 切换代理模式失败:', error)
    }
  })

  return (
    <div
      className="mini-modes"
      role="tablist"
      aria-label={t('home.page.cards.proxyMode')}
    >
      <span
        className="mini-modes__thumb"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
        aria-hidden
      />
      {MODES.map((mode) => {
        const active = mode === activeMode
        return (
          <button
            key={mode}
            type="button"
            role="tab"
            aria-selected={active}
            className={`mini-modes__item${active ? ' is-active' : ''}`}
            onClick={() => onChangeMode(mode)}
          >
            {t(`home.components.clashMode.labels.${mode}` as const)}
          </button>
        )
      })}
    </div>
  )
}

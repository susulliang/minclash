import { AddRounded, PowerSettingsNewRounded } from '@mui/icons-material'
import { Box, Button, Typography, alpha } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { BasePage } from '@/components/base'
import { useProxyDelayState } from '@/hooks/use-proxy-delay-state'
import { useSystemProxyState } from '@/hooks/use-system-proxy-state'
import { usePrimaryProxy } from '@/minclash/hooks/use-primary-proxy'
import { useMiniT } from '@/minclash/i18n'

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

/**
 * Minclash 精简首页：只保留状态 / 当前节点 / 延迟与连接开关。
 */
const MinclashHome = () => {
  const { t } = useTranslation()
  const mt = useMiniT()
  const navigate = useNavigate()
  const { groupName, currentName, currentProxy, hasSubscription } =
    usePrimaryProxy()
  const { indicator, toggleSystemProxy } = useSystemProxyState()
  const { delayValue } = useProxyDelayState(
    currentProxy ?? EMPTY_PROXY,
    groupName,
  )

  const connected = indicator && Boolean(currentName)
  const delayText =
    delayValue > 0 && delayValue < 1e6 ? `${delayValue} ms` : '—'

  return (
    <BasePage title={t('home.page.title')} contentStyle={{ padding: 2 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          pt: { xs: 2, md: 6 },
          minHeight: '100%',
        }}
      >
        <Box
          sx={(theme) => {
            const isDark = theme.palette.mode === 'dark'
            return {
              width: 'min(560px, 100%)',
              p: { xs: 3, md: 4 },
              borderRadius: '28px',
              border: `1px solid ${
                isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)'
              }`,
              background: isDark
                ? 'linear-gradient(158deg, rgba(54,48,74,0.78), rgba(28,26,42,0.72))'
                : 'linear-gradient(158deg, rgba(255,255,255,0.9), rgba(255,255,255,0.55))',
              boxShadow: isDark
                ? '0 34px 70px -36px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.16)'
                : '0 34px 70px -40px rgba(92,55,128,0.45), inset 0 1px 0 rgba(255,255,255,0.95)',
              backdropFilter: 'blur(24px) saturate(160%)',
              WebkitBackdropFilter: 'blur(24px) saturate(160%)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                fontSize: 23,
                bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
              }}
            >
              {connected ? '🐱' : '😴'}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: '0.14em',
                  color: 'text.secondary',
                }}
              >
                MINCLASH
              </Typography>
              <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                {connected
                  ? mt('miniclash.status.connected')
                  : mt('miniclash.status.disconnected')}
              </Typography>
            </Box>
          </Box>

          <Box>
            <Typography
              sx={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'text.secondary',
                mb: 0.5,
              }}
            >
              {mt('miniclash.labels.currentNode')}
            </Typography>
            <Typography
              sx={{
                fontSize: { xs: 19, md: 23 },
                fontWeight: 780,
                letterSpacing: '-0.015em',
                wordBreak: 'break-all',
              }}
            >
              {hasSubscription
                ? (currentProxy?.name ?? mt('miniclash.home.noNode'))
                : mt('miniclash.labels.noSubscription')}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                mt: 1,
                fontSize: 12.5,
                color: 'text.secondary',
              }}
            >
              <span>{groupName}</span>
              <span>·</span>
              <span>
                {mt('miniclash.home.latency')} {delayText}
              </span>
            </Box>
          </Box>

          {hasSubscription ? (
            <Button
              variant="contained"
              fullWidth
              disableElevation
              startIcon={<PowerSettingsNewRounded />}
              onClick={() => void toggleSystemProxy(!indicator)}
              sx={{
                height: 50,
                borderRadius: '999px',
                fontWeight: 750,
                textTransform: 'none',
                background: connected
                  ? 'linear-gradient(135deg, #52cfad, #4bb8e8)'
                  : 'linear-gradient(135deg, #ff8fb4, #ffb98c)',
                boxShadow: connected
                  ? '0 16px 30px -16px rgba(48,178,190,0.7)'
                  : '0 16px 30px -16px rgba(255,124,162,0.72)',
                '&:hover': { filter: 'saturate(112%)' },
              }}
            >
              {connected
                ? mt('miniclash.actions.disconnect')
                : mt('miniclash.actions.connect')}
            </Button>
          ) : (
            <Button
              variant="contained"
              fullWidth
              disableElevation
              startIcon={<AddRounded />}
              onClick={() => navigate('/profile')}
              sx={{
                height: 50,
                borderRadius: '999px',
                fontWeight: 750,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #ff8fb4, #ffb98c)',
                boxShadow: '0 16px 30px -16px rgba(255,124,162,0.72)',
              }}
            >
              {mt('miniclash.home.addSubscription')}
            </Button>
          )}

          {!hasSubscription && (
            <Box
              sx={{
                borderRadius: '18px',
                border: '1.5px dashed',
                borderColor: 'divider',
                p: 2,
                textAlign: 'center',
                fontSize: 12.5,
                color: 'text.secondary',
              }}
            >
              {mt('miniclash.labels.noSubscriptionHint')}
            </Box>
          )}
        </Box>
      </Box>
    </BasePage>
  )
}

export default MinclashHome

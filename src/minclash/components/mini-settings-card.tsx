import { PictureInPictureAltRounded } from '@mui/icons-material'
import { Box, Button, Stack, Typography } from '@mui/material'
import { getVersion } from '@tauri-apps/api/app'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { useMiniT } from '../i18n'
import { openMiniWindow } from '../services/window'
import { APP_VERSION, CLASH_VERGE_VERSION } from '../version'

/**
 * 设置页的 Minclash 卡片：展示 Mini Klash 版本、上游 Clash Verge 基线版本，
 * 并提供回到迷你窗口的入口。
 */
export const MinclashSettingsCard = () => {
  const mt = useMiniT()
  const navigate = useNavigate()
  const [appVersion, setAppVersion] = useState(APP_VERSION)

  useEffect(() => {
    let active = true
    getVersion()
      .then((version) => {
        if (active && version) setAppVersion(version)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return (
    <Box sx={{ p: 2 }}>
      <Stack spacing={1.5}>
        <Box>
          <Typography sx={{ fontSize: 15, fontWeight: 700 }}>
            Mini Klash
          </Typography>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            Clash Verge Rev {CLASH_VERGE_VERSION} core
          </Typography>
        </Box>

        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          <Typography sx={{ fontSize: 13 }}>Mini Klash</Typography>
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
            v{appVersion}
          </Typography>
        </Stack>
        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          <Typography sx={{ fontSize: 13 }}>Clash Verge</Typography>
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
            v{CLASH_VERGE_VERSION}
          </Typography>
        </Stack>

        <Button
          fullWidth
          variant="contained"
          disableElevation
          startIcon={<PictureInPictureAltRounded />}
          onClick={() => {
            void openMiniWindow().then((opened) => {
              if (!opened) navigate('/mini')
            })
          }}
          sx={{ textTransform: 'none', fontWeight: 650 }}
        >
          {mt('miniclash.actions.openMiniPlayer')}
        </Button>
      </Stack>
    </Box>
  )
}

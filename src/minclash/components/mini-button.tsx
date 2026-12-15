import { PictureInPictureAltRounded } from '@mui/icons-material'
import { IconButton, Tooltip } from '@mui/material'
import { useNavigate } from 'react-router'

import { useMiniT } from '../i18n'
import { openMiniWindow } from '../services/window'

/**
 * 完整 UI 右上角的小按钮：销毁主窗口并回到迷你播放器窗口。
 */
export const MinclashMiniButton = () => {
  const mt = useMiniT()
  const navigate = useNavigate()

  return (
    <Tooltip title={mt('miniclash.actions.openMiniPlayer')} arrow>
      <IconButton
        size="small"
        color="inherit"
        aria-label={mt('miniclash.actions.openMiniPlayer')}
        onClick={() => {
          void openMiniWindow().then((opened) => {
            if (!opened) navigate('/mini')
          })
        }}
      >
        <PictureInPictureAltRounded fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}

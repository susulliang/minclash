import { PictureInPictureAltRounded } from '@mui/icons-material'
import { IconButton, Tooltip } from '@mui/material'
import { useNavigate } from 'react-router'

import { useMiniT } from '../i18n'
import { openMiniWindow } from '../services/window'

/**
 * 完整 UI 右上角的小按钮：销毁主窗口并回到迷你播放器窗口。
 *
 * 顶栏 `.the-bar` 是静态定位，会被绝对定位的 `.the-content` 覆盖，
 * 这里把按钮自身抬到内容层之上，否则点击会落到页面标题的拖拽区域上。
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
        sx={{ position: 'relative', zIndex: 3 }}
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

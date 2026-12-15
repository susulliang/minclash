const STORAGE_KEY = 'minclash.mini-player'

const getStorage = () => {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** 启动时是否直接进入迷你播放器（默认开启） */
export const isMiniPlayerEnabled = () => {
  const storage = getStorage()
  if (!storage) return true
  return storage.getItem(STORAGE_KEY) !== '0'
}

export const setMiniPlayerEnabled = (enabled: boolean) => {
  const storage = getStorage()
  if (!storage) return
  storage.setItem(STORAGE_KEY, enabled ? '1' : '0')
}

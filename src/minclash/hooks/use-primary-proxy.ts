import { useMemo } from 'react'

import {
  useAppRefreshers,
  useClashConfigData,
  useProxiesData,
} from '@/providers/app-data-context'

// 主要代理组的识别关键词，优先命中用户最常用的“节点选择 / 自动选择”
const PRIMARY_KEYWORDS = ['auto', 'select', 'proxy', '节点选择', '自动选择']

/**
 * 迷你播放器使用的轻量代理信息：只关心当前主组、当前节点与可切换节点。
 */
export const usePrimaryProxy = () => {
  const { proxies, isProxiesPending } = useProxiesData()
  const { clashConfig } = useClashConfigData()
  const { refreshProxy } = useAppRefreshers()

  const mode = clashConfig?.mode?.toLowerCase() || 'rule'

  return useMemo(() => {
    const groups: IProxyGroupItem[] = proxies?.groups ?? []
    const records: Record<string, IProxyItem> = proxies?.records ?? {}

    let group: IProxyGroupItem | undefined =
      groups.find((item: IProxyGroupItem) =>
        PRIMARY_KEYWORDS.some((keyword) =>
          item.name.toLowerCase().includes(keyword.toLowerCase()),
        ),
      ) ?? groups.find((item: IProxyGroupItem) => item.name !== 'GLOBAL')

    if (mode === 'global' && proxies?.global) {
      group = proxies.global as IProxyGroupItem
    }

    const currentName = group?.now
    const currentProxy = currentName ? (records[currentName] ?? null) : null
    const nodes: IProxyItem[] = (group?.all ?? []).filter(
      (node: IProxyItem) => !node.hidden,
    )

    return {
      mode,
      group: group ?? null,
      groupName: group?.name ?? 'GLOBAL',
      currentName: currentName ?? null,
      currentProxy,
      nodes,
      hasSubscription: groups.length > 0 || (proxies?.proxies?.length ?? 0) > 0,
      isPending: isProxiesPending,
      refreshProxy,
    }
  }, [proxies, mode, isProxiesPending, refreshProxy])
}

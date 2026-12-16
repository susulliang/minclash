import { useMemo } from 'react'

import {
  useAppRefreshers,
  useClashConfigData,
  useProxiesData,
} from '@/providers/app-data-context'
import {
  findCurrentGroupMember,
  isInteractableMember,
  memberDetails,
  resolveMember,
  type ProxyGroupView,
  type ProxyViewV1,
  type ResolvedProxyMember,
} from '@/types/proxy-view'

// Preferred primary group keywords, matching the usual "select / auto" groups.
const PRIMARY_KEYWORDS = ['auto', 'select', 'proxy', '节点选择', '自动选择']

export interface MiniProxyNode {
  name: string
  member: ResolvedProxyMember
}

/**
 * Lightweight proxy view for the mini player: primary group, current node and
 * the switchable member list, adapted to the upstream ProxyViewV1 data model.
 */
export const usePrimaryProxy = () => {
  const { proxyView, isProxyViewPending } = useProxiesData()
  const { clashConfig } = useClashConfigData()
  const { refreshProxy } = useAppRefreshers()

  const mode = clashConfig?.mode?.toLowerCase() || 'rule'

  return useMemo(() => {
    const view: ProxyViewV1 | undefined = proxyView
    let group: ProxyGroupView | undefined

    if (view) {
      group =
        view.groups.find((item) =>
          PRIMARY_KEYWORDS.some((keyword) =>
            item.name.toLowerCase().includes(keyword.toLowerCase()),
          ),
        ) ?? view.groups.find((item) => item.name !== 'GLOBAL')

      if (mode === 'global' && view.global) {
        group = view.global
      }
    }

    const current =
      view && group ? findCurrentGroupMember(view, group)?.member : undefined
    const currentProxy = current ? (memberDetails(current) ?? null) : null

    const nodes: MiniProxyNode[] = []
    if (view && group) {
      for (const ref of group.members) {
        const member = resolveMember(view, ref)
        if (!isInteractableMember(member) || member.ref.name === 'DIRECT') {
          continue
        }
        if ('hidden' in member && member.hidden) continue
        nodes.push({ name: member.ref.name, member })
      }
    }

    return {
      mode,
      group: group ?? null,
      groupName: group?.name ?? 'GLOBAL',
      currentName: current?.ref.name ?? group?.now ?? null,
      currentProxy,
      currentMember: current ?? null,
      nodes,
      hasSubscription: (view?.groups.length ?? 0) > 0,
      isPending: isProxyViewPending,
      refreshProxy,
    }
  }, [proxyView, mode, isProxyViewPending, refreshProxy])
}

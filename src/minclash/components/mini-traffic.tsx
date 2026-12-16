import { useEffect, useRef } from 'react'

import {
  TrafficGraph,
  type TrafficRef,
} from '@/components/layout/traffic-graph'
import { useTrafficData } from '@/hooks/use-traffic-data'
import parseTraffic from '@/utils/parse-traffic'

import { useMiniT } from '../i18n'

/**
 * 复用完整版侧边栏同一个 TrafficGraph 组件与 useTrafficData 数据源，
 * 只在外层做迷你尺寸的容器，不重复实现图表。
 */
export const MiniTraffic = () => {
  const mt = useMiniT()
  const trafficRef = useRef<TrafficRef>(null)
  const {
    response: { data: traffic },
  } = useTrafficData()

  useEffect(() => {
    trafficRef.current?.appendData({
      up: traffic?.up || 0,
      down: traffic?.down || 0,
      upTotal: traffic?.upTotal || 0,
      downTotal: traffic?.downTotal || 0,
    })
  }, [traffic])

  const [up, upUnit] = parseTraffic(traffic?.up || 0)
  const [down, downUnit] = parseTraffic(traffic?.down || 0)

  return (
    <div className="mini-traffic">
      <div className="mini-traffic__head">
        <span className="mini-label">{mt('miniclash.labels.traffic')}</span>
        <span className="mini-traffic__rates">
          <span className="is-up">
            ↑ {up}
            {upUnit}/s
          </span>
          <span className="is-down">
            ↓ {down}
            {downUnit}/s
          </span>
        </span>
      </div>
      <div
        className="mini-traffic__graph"
        onClick={() => trafficRef.current?.toggleStyle()}
      >
        <TrafficGraph ref={trafficRef} />
      </div>
    </div>
  )
}

interface MiniCatProps {
  /** 已连接：睁眼猫字形；未连接：打盹猫字形 */
  connected: boolean
}

const GLYPH_PROPS = {
  className: 'mini-cat__glyph',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

/**
 * 迷你播放器的两态猫字形。用内联 SVG 取代 emoji，避免依赖 emoji 字体，
 * 也能跟随黑白主题的 currentColor 与描边风格。
 */
export const MiniCat = ({ connected }: MiniCatProps) =>
  connected ? (
    <svg {...GLYPH_PROPS}>
      <path d="M4.6 10.2 4 4.9l4.1 2.5" />
      <path d="M19.4 10.2 20 4.9l-4.1 2.5" />
      <path d="M4.4 12.2c0-3.5 3.4-5.8 7.6-5.8s7.6 2.3 7.6 5.8c0 4.3-3.2 7.4-7.6 7.4s-7.6-3.1-7.6-7.4Z" />
      <path d="M9.2 11.4v1.1" />
      <path d="M14.8 11.4v1.1" />
      <path d="M12 14v1.1" />
      <path d="M9.7 16.5c.7.7 1.4 1 2.3 1s1.6-.3 2.3-1" />
      <path d="M4.6 13.6 2.5 13" />
      <path d="M4.8 15.9 2.7 16.4" />
      <path d="M19.4 13.6 21.5 13" />
      <path d="M19.2 15.9 21.3 16.4" />
    </svg>
  ) : (
    <svg {...GLYPH_PROPS}>
      <path d="M4.6 10.2 4 4.9l4.1 2.5" />
      <path d="M19.4 10.2 20 4.9l-4.1 2.5" />
      <path d="M4.4 12.2c0-3.5 3.4-5.8 7.6-5.8s7.6 2.3 7.6 5.8c0 4.3-3.2 7.4-7.6 7.4s-7.6-3.1-7.6-7.4Z" />
      <path d="M8.5 11.9c.5.6 1.1.6 1.6 0" />
      <path d="M13.9 11.9c.5.6 1.1.6 1.6 0" />
      <path d="M12 14.1v.9" />
      <path d="M10.4 16.6c.5.4 1 .6 1.6.6s1.1-.2 1.6-.6" />
      <path d="M17.8 4.2h2.1l-2.1 2.3h2.1" />
    </svg>
  )

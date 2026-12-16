import { createBrowserRouter, RouteObject } from 'react-router'

import { MiniPlayer } from '@/minclash'

import Layout from './_layout'
import { navItems } from './_navigation'

export const router = createBrowserRouter([
  {
    path: '/mini',
    Component: MiniPlayer,
  },
  {
    path: '/',
    Component: Layout,
    children: navItems.map(
      (item) =>
        ({
          path: item.path,
          Component: item.Component,
        }) as RouteObject,
    ),
  },
])

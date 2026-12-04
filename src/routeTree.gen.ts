/* eslint-disable */

// @ts-nocheck

// noinspection JSUnusedGlobalSymbols

import { Route as rootRouteImport } from './routes/__root'
import { Route as IndexRouteImport } from './routes/index'
import { Route as AboutRouteImport } from './routes/about'
import { Route as AdminRouteImport } from './routes/admin'
import { Route as BlogsRouteImport } from './routes/blogs'
import { Route as CalendarRouteImport } from './routes/calendar'
import { Route as DhikrRouteImport } from './routes/dhikr'
import { Route as DuasRouteImport } from './routes/duas'
import { Route as MasjidRouteImport } from './routes/masjid'
import { Route as MethodologyRouteImport } from './routes/methodology'
import { Route as PrayFirstRouteImport } from './routes/pray-first'
import { Route as QiblaRouteImport } from './routes/qibla'
import { Route as QuranRouteImport } from './routes/quran'
import { Route as TrackerRouteImport } from './routes/tracker'

const IndexRoute = IndexRouteImport.update({
  id: '/',
  path: '/',
  getParentRoute: () => rootRouteImport,
} as any)
const AboutRoute = AboutRouteImport.update({
  id: '/about',
  path: '/about',
  getParentRoute: () => rootRouteImport,
} as any)
const AdminRoute = AdminRouteImport.update({
  id: '/admin',
  path: '/admin',
  getParentRoute: () => rootRouteImport,
} as any)
const BlogsRoute = BlogsRouteImport.update({
  id: '/blogs',
  path: '/blogs',
  getParentRoute: () => rootRouteImport,
} as any)
const CalendarRoute = CalendarRouteImport.update({
  id: '/calendar',
  path: '/calendar',
  getParentRoute: () => rootRouteImport,
} as any)
const DhikrRoute = DhikrRouteImport.update({
  id: '/dhikr',
  path: '/dhikr',
  getParentRoute: () => rootRouteImport,
} as any)
const DuasRoute = DuasRouteImport.update({
  id: '/duas',
  path: '/duas',
  getParentRoute: () => rootRouteImport,
} as any)
const MasjidRoute = MasjidRouteImport.update({
  id: '/masjid',
  path: '/masjid',
  getParentRoute: () => rootRouteImport,
} as any)
const MethodologyRoute = MethodologyRouteImport.update({
  id: '/methodology',
  path: '/methodology',
  getParentRoute: () => rootRouteImport,
} as any)
const PrayFirstRoute = PrayFirstRouteImport.update({
  id: '/pray-first',
  path: '/pray-first',
  getParentRoute: () => rootRouteImport,
} as any)
const QiblaRoute = QiblaRouteImport.update({
  id: '/qibla',
  path: '/qibla',
  getParentRoute: () => rootRouteImport,
} as any)
const QuranRoute = QuranRouteImport.update({
  id: '/quran',
  path: '/quran',
  getParentRoute: () => rootRouteImport,
} as any)
const TrackerRoute = TrackerRouteImport.update({
  id: '/tracker',
  path: '/tracker',
  getParentRoute: () => rootRouteImport,
} as any)

export interface FileRoutesByFullPath {
  '/': typeof IndexRoute
  '/about': typeof AboutRoute
  '/admin': typeof AdminRoute
  '/blogs': typeof BlogsRoute
  '/calendar': typeof CalendarRoute
  '/dhikr': typeof DhikrRoute
  '/duas': typeof DuasRoute
  '/masjid': typeof MasjidRoute
  '/methodology': typeof MethodologyRoute
  '/pray-first': typeof PrayFirstRoute
  '/qibla': typeof QiblaRoute
  '/quran': typeof QuranRoute
  '/tracker': typeof TrackerRoute
}
export interface FileRoutesByTo {
  '/': typeof IndexRoute
  '/about': typeof AboutRoute
  '/admin': typeof AdminRoute
  '/blogs': typeof BlogsRoute
  '/calendar': typeof CalendarRoute
  '/dhikr': typeof DhikrRoute
  '/duas': typeof DuasRoute
  '/masjid': typeof MasjidRoute
  '/methodology': typeof MethodologyRoute
  '/pray-first': typeof PrayFirstRoute
  '/qibla': typeof QiblaRoute
  '/quran': typeof QuranRoute
  '/tracker': typeof TrackerRoute
}
export interface FileRoutesById {
  __root__: typeof rootRouteImport
  '/': typeof IndexRoute
  '/about': typeof AboutRoute
  '/admin': typeof AdminRoute
  '/blogs': typeof BlogsRoute
  '/calendar': typeof CalendarRoute
  '/dhikr': typeof DhikrRoute
  '/duas': typeof DuasRoute
  '/masjid': typeof MasjidRoute
  '/methodology': typeof MethodologyRoute
  '/pray-first': typeof PrayFirstRoute
  '/qibla': typeof QiblaRoute
  '/quran': typeof QuranRoute
  '/tracker': typeof TrackerRoute
}
export interface FileRouteTypes {
  fileRoutesByFullPath: FileRoutesByFullPath
  fullPaths:
    | '/'
    | '/about'
    | '/admin'
    | '/blogs'
    | '/calendar'
    | '/dhikr'
    | '/duas'
    | '/masjid'
    | '/methodology'
    | '/pray-first'
    | '/qibla'
    | '/quran'
    | '/tracker'
  fileRoutesByTo: FileRoutesByTo
  to:
    | '/'
    | '/about'
    | '/admin'
    | '/blogs'
    | '/calendar'
    | '/dhikr'
    | '/duas'
    | '/masjid'
    | '/methodology'
    | '/pray-first'
    | '/qibla'
    | '/quran'
    | '/tracker'
  id:
    | '__root__'
    | '/'
    | '/about'
    | '/admin'
    | '/blogs'
    | '/calendar'
    | '/dhikr'
    | '/duas'
    | '/masjid'
    | '/methodology'
    | '/pray-first'
    | '/qibla'
    | '/quran'
    | '/tracker'
  fileRoutesById: FileRoutesById
}
export interface RootRouteChildren {
  IndexRoute: typeof IndexRoute
  AboutRoute: typeof AboutRoute
  AdminRoute: typeof AdminRoute
  BlogsRoute: typeof BlogsRoute
  CalendarRoute: typeof CalendarRoute
  DhikrRoute: typeof DhikrRoute
  DuasRoute: typeof DuasRoute
  MasjidRoute: typeof MasjidRoute
  MethodologyRoute: typeof MethodologyRoute
  PrayFirstRoute: typeof PrayFirstRoute
  QiblaRoute: typeof QiblaRoute
  QuranRoute: typeof QuranRoute
  TrackerRoute: typeof TrackerRoute
}

declare module '@tanstack/react-router' {
  interface FileRoutesByPath {
    '/': {
      id: '/'
      path: '/'
      fullPath: '/'
      preLoaderRoute: typeof IndexRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/about': {
      id: '/about'
      path: '/about'
      fullPath: '/about'
      preLoaderRoute: typeof AboutRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/admin': {
      id: '/admin'
      path: '/admin'
      fullPath: '/admin'
      preLoaderRoute: typeof AdminRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/blogs': {
      id: '/blogs'
      path: '/blogs'
      fullPath: '/blogs'
      preLoaderRoute: typeof BlogsRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/calendar': {
      id: '/calendar'
      path: '/calendar'
      fullPath: '/calendar'
      preLoaderRoute: typeof CalendarRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/dhikr': {
      id: '/dhikr'
      path: '/dhikr'
      fullPath: '/dhikr'
      preLoaderRoute: typeof DhikrRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/duas': {
      id: '/duas'
      path: '/duas'
      fullPath: '/duas'
      preLoaderRoute: typeof DuasRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/masjid': {
      id: '/masjid'
      path: '/masjid'
      fullPath: '/masjid'
      preLoaderRoute: typeof MasjidRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/methodology': {
      id: '/methodology'
      path: '/methodology'
      fullPath: '/methodology'
      preLoaderRoute: typeof MethodologyRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/pray-first': {
      id: '/pray-first'
      path: '/pray-first'
      fullPath: '/pray-first'
      preLoaderRoute: typeof PrayFirstRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/qibla': {
      id: '/qibla'
      path: '/qibla'
      fullPath: '/qibla'
      preLoaderRoute: typeof QiblaRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/quran': {
      id: '/quran'
      path: '/quran'
      fullPath: '/quran'
      preLoaderRoute: typeof QuranRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/tracker': {
      id: '/tracker'
      path: '/tracker'
      fullPath: '/tracker'
      preLoaderRoute: typeof TrackerRouteImport
      parentRoute: typeof rootRouteImport
    }
  }
}

const rootRouteChildren: RootRouteChildren = {
  IndexRoute: IndexRoute,
  AboutRoute: AboutRoute,
  AdminRoute: AdminRoute,
  BlogsRoute: BlogsRoute,
  CalendarRoute: CalendarRoute,
  DhikrRoute: DhikrRoute,
  DuasRoute: DuasRoute,
  MasjidRoute: MasjidRoute,
  MethodologyRoute: MethodologyRoute,
  PrayFirstRoute: PrayFirstRoute,
  QiblaRoute: QiblaRoute,
  QuranRoute: QuranRoute,
  TrackerRoute: TrackerRoute,
}
export const routeTree = rootRouteImport
  ._addFileChildren(rootRouteChildren)
  ._addFileTypes<FileRouteTypes>()

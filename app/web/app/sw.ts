import type { PrecacheEntry, SerwistGlobalConfig } from "serwist"
import {
  CacheFirst,
  CacheableResponsePlugin,
  ExpirationPlugin,
  NetworkOnly,
  Serwist,
  StaleWhileRevalidate,
} from "serwist"

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
  }
}

declare const self: ServiceWorkerGlobalScope

const STATIC_CACHE = "trocai-static-v2"
const MEDIA_CACHE = "trocai-media-v2"
const KEPT_CACHES = [STATIC_CACHE, MEDIA_CACHE]

// Páginas nunca vão para o cache: o HTML renderizado no servidor carrega
// dados da sessão, e um aparelho compartilhado não pode mostrar isso offline.
const runtimeCaching = [
  {
    matcher: ({ request, url }: { request: Request; url: URL }) =>
      request.headers.has("authorization") || url.pathname.startsWith("/api/"),
    handler: new NetworkOnly(),
  },
  {
    matcher: ({ request }: { request: Request }) => request.mode === "navigate",
    handler: new NetworkOnly(),
  },
  {
    matcher: ({ url }: { url: URL }) =>
      url.pathname.startsWith("/_next/static/"),
    handler: new CacheFirst({
      cacheName: STATIC_CACHE,
      plugins: [
        new ExpirationPlugin({
          maxEntries: 128,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        }),
      ],
    }),
  },
  {
    matcher: ({ url }: { url: URL }) => url.pathname.startsWith("/media/"),
    handler: new StaleWhileRevalidate({
      cacheName: MEDIA_CACHE,
      plugins: [
        new CacheableResponsePlugin({ statuses: [200] }),
        new ExpirationPlugin({
          maxEntries: 80,
          maxAgeSeconds: 60 * 60 * 24 * 7,
        }),
      ],
    }),
  },
]

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  disableDevLogs: true,
  runtimeCaching,
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.destination === "document"
        },
      },
    ],
  },
})

// Remove caches de versões anteriores (inclusive o antigo trocai-pages-v1).
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) =>
                !KEPT_CACHES.includes(name) && !name.startsWith("serwist-")
            )
            .map((name) => caches.delete(name))
        )
      )
  )
})

serwist.addEventListeners()

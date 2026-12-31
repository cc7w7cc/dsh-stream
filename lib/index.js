/**
 * dsh-stream — host half.
 *
 * Serves the two things the right-sidebar stream tab needs from the Host:
 *
 *   GET  /dsh-stream/hls.js     → the vendored hls.js build, so HLS (`m3u8`)
 *                                 streams play without touching the network
 *                                 beyond the stream itself
 *   GET  /dsh-stream/links      → saved stream links and the last played URL
 *   POST /dsh-stream/links      → replace the saved links / last URL
 *
 * Streaming state lives in `<DSH_HOME>/stream.json`. Nothing here touches
 * the video bytes: the browser plays the URL directly, because proxying media
 * through the Host would double the traffic for no gain.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'stream'
export const inject = ['webServer']

const LOG = '[stream]'
const VENDOR = join(dirname(fileURLToPath(import.meta.url)), 'vendor', 'hls.light.min.js')
const MAX_LINKS = 40

function statePath() {
  return join(homedir(), '.dsh', 'stream.json')
}

/** One saved stream: the URL plus the label the tab shows. */
function cleanLink(value) {
  if (value === null || typeof value !== 'object') return undefined
  const url = typeof value.url === 'string' ? value.url.trim() : ''
  if (url.length === 0 || url.length > 2048) return undefined
  if (!/^(https?|rtsp|rtmp|file):\/\//i.test(url)) return undefined
  const title = typeof value.title === 'string' ? value.title.trim().slice(0, 80) : ''
  return { url, title }
}

function normalizeState(raw) {
  const links = []
  const seen = new Set()
  const source = raw !== null && typeof raw === 'object' && Array.isArray(raw.links) ? raw.links : []
  for (const entry of source) {
    const link = cleanLink(entry)
    if (link === undefined || seen.has(link.url)) continue
    seen.add(link.url)
    links.push(link)
    if (links.length >= MAX_LINKS) break
  }
  const lastUrl = raw !== null && typeof raw === 'object' && typeof raw.lastUrl === 'string' ? raw.lastUrl.trim() : ''
  return { links, lastUrl: lastUrl.length > 0 ? lastUrl : '' }
}

async function loadState() {
  try {
    return normalizeState(JSON.parse(await readFile(statePath(), 'utf8')))
  } catch (error) {
    if (error?.code !== 'ENOENT') console.error(LOG, 'read state failed:', error?.message ?? error)
    // 插件旧名 dsh-stream-tab 的存档还在原处时接着用，免得上次播放地址丢掉。
    try {
      const legacy = join(homedir(), '.dsh', 'stream-tab.json')
      return normalizeState(JSON.parse(await readFile(legacy, 'utf8')))
    } catch (e) { /* 没旧存档 */ }
    return { links: [], lastUrl: '' }
  }
}

async function saveState(state) {
  const path = statePath()
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 })
}

function requestRejection(ctx, req) {
  const connection = ctx.get('connection')
  if (connection !== undefined && typeof connection.requestRejection === 'function') {
    const rejection = connection.requestRejection(req)
    if (rejection !== undefined) return rejection
  }
  const fetchSite = req.headers['sec-fetch-site']
  if (typeof fetchSite === 'string' && fetchSite.toLowerCase() === 'cross-site') return 403
  const origin = req.headers.origin
  if (typeof origin !== 'string' || origin.length === 0) return undefined
  if (origin === 'null') return 403
  try {
    return new URL(origin).host === req.headers.host ? undefined : 403
  } catch {
    return 403
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

function readJsonBody(req, limit = 64 * 1024) {
  return new Promise((resolve) => {
    let raw = ''
    let over = false
    req.on('data', (chunk) => {
      if (over) return
      raw += chunk
      if (raw.length > limit) { over = true; raw = '' }
    })
    req.on('end', () => {
      if (over) return resolve(null)
      if (raw.length === 0) return resolve({})
      try { resolve(JSON.parse(raw)) } catch { resolve(null) }
    })
  })
}

export function apply(ctx) {
  let state = { links: [], lastUrl: '' }
  let ready = false
  const loaded = loadState().then((loadedState) => {
    state = loadedState
    ready = true
    return loadedState
  }).catch(() => {
    ready = true
  })

  ctx.inject(['webServer'], (host) => {
    // The vendored player: cached hard, it only changes when the plugin does.
    host.effect(() => host.webServer.register({
      kind: 'exact',
      path: '/dsh-stream/hls.js',
      handler: async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { allow: 'GET, HEAD' }); res.end(); return }
        try {
          const body = await readFile(VENDOR)
          res.writeHead(200, {
            'content-type': 'text/javascript; charset=utf-8',
            'cache-control': 'public, max-age=86400',
            'content-length': String(body.byteLength),
          })
          res.end(req.method === 'HEAD' ? undefined : body)
        } catch (error) {
          console.error(LOG, 'hls.js missing:', error?.message ?? error)
          res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' })
          res.end('hls.js is missing from the plugin build')
        }
      },
    }), 'stream: hls.js route')

    host.effect(() => host.webServer.register({
      kind: 'exact',
      path: '/dsh-stream/links',
      handler: async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'POST') { res.writeHead(405, { allow: 'GET, POST' }); res.end(); return }
        const rejection = requestRejection(ctx, req)
        if (rejection !== undefined) { sendJson(res, rejection === 401 ? 401 : 403, { ok: false, error: 'forbidden' }); return }
        await loaded
        if (req.method === 'GET') { sendJson(res, 200, { ok: true, state }); return }

        const body = await readJsonBody(req)
        if (body === null) { sendJson(res, 400, { ok: false, error: 'invalid JSON body' }); return }
        const next = normalizeState({
          links: Array.isArray(body.links) ? body.links : state.links,
          lastUrl: typeof body.lastUrl === 'string' ? body.lastUrl : state.lastUrl,
        })
        try {
          await saveState(next)
          state = next
          sendJson(res, 200, { ok: true, state })
        } catch (error) {
          console.error(LOG, 'write state failed:', error?.message ?? error)
          sendJson(res, 500, { ok: false, error: 'cannot save the link list' })
        }
      },
    }), 'stream: links route')

    host.effect(() => () => { console.log(LOG, 'routes disposed') })
  })

  console.log(LOG, `ready=${ready} links=${state.links.length}`)
}

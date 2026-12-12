// lib/apihub.js — ABDUL X TECH API dashboard + endpoints, served by the bot's own web server
'use strict'
const path = require('path')

// Bot ke apne /api routes (lib/railway-server.js) — inhe API hub ko nahi dena
const BOT_API = new Set(['pair', 'external-alert', 'health', 'branding', 'servers', 'forcejoin', 'banner', 'status', 'main-status', 'public-status'])
const HUB_PAGES = new Set(['/admin/api', '/admin/api-keys', '/admin/external', '/admin/yt-cookies'])
const HUB_ADMIN_API = /^\/admin\/api\/(auth|keys|external|yt-cookies)\//

let route = null
let loadError = ''

function load() {
  if (route || loadError) return
  try {
    const base = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, '..', 'data')
    if (!process.env.APIHUB_DATA_DIR) process.env.APIHUB_DATA_DIR = path.join(base, 'apihub')
    global.__hubVerifyPassword = (p) => require('./webadmin.js').checkPw(p)
    route = require('../apihub/server.js').route
    console.log('[APIHUB] API dashboard ready: /admin/api')
  } catch (e) {
    loadError = e.message
    console.log('[APIHUB] load fail:', e.message)
  }
}

function owns(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (HUB_PAGES.has(clean) || HUB_ADMIN_API.test(pathname)) return true
  if (pathname.startsWith('/faa/')) return true
  if (clean === '/api') return true
  if (!pathname.startsWith('/api/')) return false
  const first = pathname.split('/')[2]
  if (first === 'admin') return false
  return !BOT_API.has(clean.slice(5))
}

async function handle(req, res, urlObj) {
  const p = urlObj.pathname
  const lower = p.toLowerCase().replace(/\/+$/, '')
  const isGet = req.method === 'GET' || req.method === 'HEAD'
  const redirect = (to) => {
    res.writeHead(302, { Location: to + urlObj.search, 'Cache-Control': 'no-store' })
    res.end()
    return true
  }
  // /API, /Admin, /admin/API ... capital letters bhi chalen
  if (isGet && (lower === '/admin' || lower === '/admin/api') && p.replace(/\/+$/, '') !== lower) return redirect(lower)
  // Browser mein URL ke end par /api likhne se dashboard khule (bots ko JSON hi milta hai)
  if (isGet && lower === '/api' && String(req.headers.accept || '').includes('text/html')) return redirect('/admin/api')

  if (!owns(p)) return false
  load()
  if (!route) {
    res.writeHead(503, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: false, error: 'API hub load nahi hua: ' + loadError }))
    return true
  }
  try {
    await route(req, res)
  } catch (e) {
    console.log('[APIHUB]', e.message)
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ status: false, error: 'Internal server error' }))
    } else res.end()
  }
  return true
}

module.exports = { load, handle, owns }

// lib/nekofallback.js — kyzz API band ho to muft nekos.best se tasveer
'use strict'
async function fetchNekos(category = 'neko') {
  const headers = { 'User-Agent': 'AbdulMD-Bot (WhatsApp bot)' }
  const res = await fetch(`https://nekos.best/api/v2/${category}`, { headers, signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`nekos.best HTTP ${res.status}`)
  const url = (await res.json())?.results?.[0]?.url
  if (!url) throw new Error('nekos.best: tasveer nahi mili')
  const img = await fetch(url, { headers, signal: AbortSignal.timeout(20000) })
  if (!img.ok) throw new Error(`nekos.best image HTTP ${img.status}`)
  return Buffer.from(await img.arrayBuffer())
}

/** Pehle primary() try karo, nakaam ho to nekos.best */
async function withNekoFallback(primary, category) {
  try {
    const buf = Buffer.from(await primary())
    const isImage = buf.length > 1024 && !['{', '<'].includes(String.fromCharCode(buf[0]))
    if (isImage) return buf
    throw new Error('primary API ne tasveer nahi di')
  } catch (e) {
    console.log('[NEKO] primary fail:', e.message)
    return fetchNekos(category)
  }
}
module.exports = { fetchNekos, withNekoFallback }

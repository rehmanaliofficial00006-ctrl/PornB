// cr: Abdul MD
// Unified Ping, Runtime, Bot Status & Live Server Monitor (merged ping + runtime + runtime-x + info-runtime + waping)
'use strict'
const os = require('os')
const subbot = require('../../lib/subbot.js')
const pairverify = require('../../lib/pairverify.js')
const updater = require('../../lib/updater.js')
const { formatUptime } = require('../../lib/utils.js')

const mb = (n) => `${(n / 1024 / 1024).toFixed(0)} MB`
const grade = (ms) => (ms < 300 ? '🟢' : ms < 800 ? '🟡' : ms < 2000 ? '🟠' : '🔴')
const pktTime = (d) => d.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })

module.exports = {
  name: 'ping',
  command: ['ping', 'runtime', 'uptime', 'rt', 'alive', 'infobot', 'statusbot', 'sysinfo'],
  category: 'info',
  emoji: '⚡',
  plain: true,
  desc: 'Unified Bot Speed, Uptime, RAM, Live Multi-Server Slots & System Status dekhein',
  run: async ({ reply, config, msg, settings, plugins, sock, command }) => {
    // FAST PATH: sirf `.ping` -> foran sirf speed bhejo (koi WhatsApp round-trip / server lookup nahi).
    // Baqi aliases (runtime, uptime, alive, infobot, statusbot, sysinfo, rt) neeche wala full status dikhate hain.
    if (String(command || '').toLowerCase() === 'ping') {
      const rx = Number(msg?.__rxAt || 0)
      const ms = rx ? Math.max(1, Date.now() - rx) : 1
      return reply(`🏓 *Pong!* ${ms} ms ${grade(ms)}`)
    }

    // 1) Pipeline time: message arrived on this server -> ping handler started (real, ms precision).
    const rxAt = Number(msg?.__rxAt || 0)
    const t0 = process.hrtime.bigint()
    const pipelineMs = rxAt ? Math.max(0, Date.now() - rxAt) : null

    // 2) Real round-trip to WhatsApp servers (same IQ ping Baileys uses for keep-alive); best of 2 to cut jitter.
    //    NOTE: msg.messageTimestamp is whole seconds (rounded down), so "now - messageTimestamp" always shows a fake 0-999 ms extra.
    let waRtt = null
    if (sock && typeof sock.query === 'function') {
      const one = async () => {
        const s = process.hrtime.bigint()
        await Promise.race([
          sock.query({ tag: 'iq', attrs: { to: 's.whatsapp.net', type: 'get', xmlns: 'w:p' }, content: [{ tag: 'ping', attrs: {} }] }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('ping timeout')), 5000).unref?.())
        ])
        return Number(process.hrtime.bigint() - s) / 1e6
      }
      const results = []
      for (let i = 0; i < 2; i++) { try { results.push(await one()) } catch {} }
      if (results.length) waRtt = Math.min(...results)
    }
    const procMs = Number(process.hrtime.bigint() - t0) / 1e6
    const latency = waRtt !== null ? Math.round((pipelineMs ?? 0) + waRtt) : (pipelineMs !== null ? Math.round(pipelineMs) : null)
    const detail = [
      pipelineMs !== null ? `bot ${Math.round(pipelineMs)} ms` : null,
      waRtt !== null ? `WhatsApp ${Math.round(waRtt)} ms` : null
    ].filter(Boolean).join(' + ')

    const up = process.uptime()
    const started = new Date(Date.now() - up * 1000)
    const mem = process.memoryUsage()
    const srvs = subbot.getServerList()
    const usedSlots = srvs.reduce((a, s) => a + s.used, 0)
    const capSlots = subbot.getTotalCapacity()
    const openSrvs = srvs.filter((s) => s.enabled && s.max > 0 && !s.full).length
    const portal = pairverify.getPublicOrigin()

    const state = (global.__mainPairState || {}).status
    const main = state === 'connected' ? 'Online' : (state || 'starting')
    const sinceShort = started.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })
    const speedText = latency !== null ? `${latency} ms ${grade(latency)}` : `${procMs.toFixed(1)} ms ${grade(procMs)}`

    return reply([
      `⚡ *Ping*`,
      `Speed: ${speedText}`,
      ...(detail ? [`Details: ${detail}`] : []),
      `Uptime: ${formatUptime(up)} (since ${sinceShort})`,
      `Bot: ${main} | Servers: ${srvs.length} (${openSrvs} open)`,
      `Slots: ${usedSlots}/${capSlots}`,
      `Plugins: ${Array.isArray(plugins) ? plugins.length : 0} | Mode: ${settings?.mode || 'public'}`,
      `Memory: ${mb(mem.rss)}`,
      `Version: ${updater.header()} | Node ${process.version}`,
      ...(portal ? [`Site: ${portal}`] : [])
    ].join('\n'))
  }
}

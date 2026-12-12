// lib/style.js — bot ke har text reply ka ek hi style: small caps, 『 HEADING 』, ╭ ┇ ⬡ ╰ box
// Band karne ke liye: env BOT_STYLE=0  ya settings.js mein  global.botStyle = false
'use strict'

const CAPS = 'ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'
const RULE = '──────────────'
const OPEN = `╭${RULE}`
const CLOSE = `╰${RULE}`

const enabled = () => process.env.BOT_STYLE !== '0' && global.botStyle !== false

// Jo cheez copy/click/type karni hoti hai wo bilkul waisi hi rahe
const KEEP = new RegExp([
  '```[\\s\\S]*?```', '`[^`\\n]+`', 'https?:\\/\\/\\S+', 'www\\.\\S+', '\\b[\\w-]+\\.(?:com|net|org|io|app|me|id|pk|xyz)\\b\\S*',
  '[\\w.+-]+@[\\w-]+\\.\\w+', '@[\\w.]+', '(?<![\\p{L}\\d])[.!#\\/][A-Za-z][\\w-]*', '\\b\\w+_\\w+\\b',
  '\\b(?=[A-Za-z]*\\d)(?=\\d*[A-Za-z])[A-Za-z\\d]{8,}\\b', '\\b[A-Za-z\\d+\\/]{20,}={0,2}', '\\b[A-Z\\d]{4}-[A-Z\\d]{4}\\b'
].join('|'), 'gu')

const toCaps = (s) => s.replace(/[A-Za-z]/g, (c) => CAPS[c.toLowerCase().charCodeAt(0) - 97])

// sirf letters badlo (links, commands, codes chhor ke)
function smallCaps(text) {
  const s = String(text).replace(/[\u{1D400}-\u{1D7FF}]+/gu, (m) => m.normalize('NFKC'))
  let out = ''
  let last = 0
  for (const m of s.matchAll(KEEP)) {
    out += toCaps(s.slice(last, m.index)) + m[0]
    last = m.index + m[0].length
  }
  return out + toCaps(s.slice(last))
}

const heading = (t) => `\`『 ${t.replace(/[*_`~『』「」]/g, '').trim().toUpperCase()} 』\``
const isBoxed = (t) => /(^|\n)`『 [^\n]* 』`\n╭─/.test(t)

const HEAD_BOLD = /^(?:[\p{Extended_Pictographic}️‍]+\s*)?\*([^*\n]{2,48})\*\s*:?$/u
const HEAD_FRAME = /^[^\p{L}\d\n]{0,12}[「『【〔]\s*(.{1,48}?)\s*[」』】〕][^\p{L}\d\n]*$/u
const FRAME_ONLY = /^[\s─═━┈┄╌▬\-_=~╭╮╰╯├┤┌┐└┘╔╗╚╝║┃│┇╏⊷•]+$/u
const CMD_ONLY = /^[.!#\/]([A-Za-z0-9][\w-]*)$/

function bodyLine(raw) {
  let t = raw
    .replace(/^[╭╰├└┌][─═━┈]*\s*/u, '')
    .replace(/^[┃│║┇┆╎╏]\s*/u, '')
    .replace(/\s*[┃│║]$/u, '')
    .replace(/^(?:[•▪▸▬◉➥◦›»❖◈✧➤➜⬡⬢⬣✦○●]️?|[-*](?=\s))\s*/u, '')
    .trim()
  if (!t) return '┇'
  const cmd = t.match(CMD_ONLY)
  if (cmd) t = cmd[1]
  const styled = smallCaps(t)
  if (t.length > 60) return `┇ ${styled}` // lambi baat (AI jawab wagera): saada line
  const boldable = !/[*`]|https?:\/\//.test(styled) && !/^_.*_$/.test(styled)
  return `┇ ⬡ ${boldable ? `*${styled}*` : styled}`
}

/** Poora message box style mein. title = jab message mein apni heading na ho. */
function format(text, title = '') {
  if (typeof text !== 'string' || !text.trim() || isBoxed(text)) return text
  const blocks = [] // { head, lines } ya { code }
  let cur = null
  const open = (head) => { cur = { head, lines: [] }; blocks.push(cur) }
  for (const part of text.replace(/\r/g, '').split(/(```[\s\S]*?```)/)) {
    if (part.startsWith('```')) { blocks.push({ code: part }); cur = null; continue }
    for (const rawLine of part.split('\n')) {
      const line = rawLine.trim()
      if (line && FRAME_ONLY.test(line)) continue
      const h = line.match(HEAD_FRAME) || line.match(HEAD_BOLD)
      if (h && /\p{L}/u.test(h[1])) { open(h[1]); continue }
      if (!line) { if (cur && cur.lines.length && cur.lines[cur.lines.length - 1] !== '┇') cur.lines.push('┇'); continue }
      if (!cur) open('')
      cur.lines.push(bodyLine(line))
    }
  }
  const out = []
  let first = true
  for (const b of blocks) {
    if (b.code) { out.push(b.code); continue }
    while (b.lines[b.lines.length - 1] === '┇') b.lines.pop()
    const head = b.head || (first ? title || global.botname || 'Abdul MD' : '')
    first = false
    const piece = []
    if (head) piece.push('⊷', heading(head))
    if (b.lines.length) piece.push(OPEN, '⊷', ...b.lines, CLOSE)
    if (piece.length) out.push(piece.join('\n'))
  }
  return out.join('\n\n')
}

// Interactive message (buttons / list) ke sirf dikhne wale labels
const LABELS = new Set(['title', 'description', 'display_text', 'displayText', 'buttonText', 'header', 'subtitle', 'highlight_label', 'footer'])
const BODIES = new Set(['text', 'caption', 'conversation', 'contentText'])
const SKIP = new Set(['contextInfo', 'id', 'url', 'copy_code', 'merchant_url', 'mimetype', 'fileName', 'key', 'delete', 'react', 'mentions', 'contacts', 'poll', 'richResponseMessage', 'botForwardedMessage', 'quotedMessage', 'messageContextInfo', 'jpegThumbnail'])

const plainObject = (v) => v && typeof v === 'object' && !Buffer.isBuffer(v) && !ArrayBuffer.isView(v) && typeof v.pipe !== 'function'

function walk(value, key, title, depth) {
  if (depth > 20) return value
  if (typeof value === 'string') {
    if (key === 'buttonParamsJson' || key === 'paramsJson') {
      try { return JSON.stringify(walk(JSON.parse(value), '', title, depth + 1)) } catch { return value }
    }
    if (BODIES.has(key) || (key === 'body')) return format(value, title)
    return LABELS.has(key) ? smallCaps(value.replace(/(^|\s)[.!#\/](?=[a-z])/gi, '$1')) : value
  }
  if (Array.isArray(value)) {
    const out = value.map((v) => walk(v, key, title, depth + 1))
    return out.some((v, i) => v !== value[i]) ? out : value
  }
  if (!plainObject(value)) return value
  let changed = false
  const out = Object.create(Object.getPrototypeOf(value))
  for (const k of Object.keys(value)) {
    out[k] = SKIP.has(k) ? value[k] : walk(value[k], k, title, depth + 1)
    if (out[k] !== value[k]) changed = true
  }
  return changed ? out : value
}

const content = (c, title = '') => (enabled() && plainObject(c) ? walk(c, '', title, 0) : c)

module.exports = { enabled, smallCaps, format, content, heading }

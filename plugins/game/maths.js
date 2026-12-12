// cr: Abdul MD
// game/maths — ek file: metadata + code feature (gabungan se engine7/plugins/game/maths.js)
const __hm = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "maths",
  "command": [
    "maths"
  ],
  "category": "game",
  "desc": "Abdul MD Feature",
  "usage": "",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/game").split('\\').join('/')
module.exports = __hm.plugin("game/maths", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/maths.js'
  const __hmDef = (m) => (m && m.__esModule ? m.default : m);
  const __hmExports = {};
  const FEATURE_CREDIT = "Feature By: Abdul MD\nFeature SC Bot Abdul MD 👑";
  
  
  const axios = __hmDef(require("axios"));
  
  const N9 = (digits) => 10n ** BigInt(digits) - 1n // 99...9 (exact, no float precision loss)
  const modes = {
    noob: [-3n, 3n, -3n, 3n, "+-", 15000, 10],
    easy: [-10n, 10n, -10n, 10n, "*/+-", 20000, 40],
    medium: [-40n, 40n, -20n, 20n, "*/+-", 40000, 150],
    hard: [-100n, 100n, -70n, 70n, "*/+-", 60000, 350],
    extreme: [-N9(6), N9(6), -N9(6), N9(6), "*/", 99999, 9999],
    impossible: [-N9(11), N9(11), -N9(11), N9(12), "*/", 30000, 35000],
    impossible2: [-N9(15), N9(15), -999n, 999n, "/", 30000, 50000],
    impossible3: [-N9(18), N9(18), -N9(18), N9(18), "*/", 100000, 100000],
    impossible4: [-N9(21), N9(21), -N9(21), N9(21), "*/", 500000, 500000],
    impossible5: [-N9(24), N9(24), -N9(24), N9(24), "*/", 1000000, 1000000]
  }
  
  const operators = {
    "+": "+",
    "-": "-",
    "*": "×",
    "/": "÷"
  }
  
  // Uniform random BigInt in [from, to] (inclusive), exact for any size
  function randomInt(from, to) {
    if (from > to) [from, to] = [to, from]
    const range = to - from + 1n
    let digits = ""
    const len = range.toString().length + 8 // extra digits => negligible modulo bias
    for (let i = 0; i < len; i++) digits += Math.floor(Math.random() * 10)
    return from + (BigInt(digits) % range)
  }
  
  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)]
  }
  
  async function generateMath(level) {
    const [a1, a2, b1, b2, ops] = modes[level]
    let a = randomInt(a1, a2)
    let b = randomInt(b1, b2)
    const op = pickRandom([...ops])
    let result
  
    if (op === "/") {
      while (b === 0n) b = randomInt(b1, b2)
      result = a
      a = result * b
    } else if (op === "+") result = a + b
    else if (op === "-") result = a - b
    else result = a * b
  
    return {
      str: `${a} ${operators[op]} ${b}`,
      answer: result.toString()
    }
  }
  
  const pluginConfig = {
    name: "maths",
    alias: [],
    category: "game",
    description: "Abdul MD Feature",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock, text }) {
      const conn = sock;
    const level = text && modes[text] ? text : pickRandom(Object.keys(modes))
  
    global.maths = global.maths || {}
    const chat = m.chat
  
    const data = await generateMath(level)
  
    await conn.reply(
      chat,
      `➗ *GUESS KAREIN MATH*\n\nMode: *${level.toUpperCase()}*\nQuestion:\n👉 *${data.str}*\n\n⏳ Waqt: *60 second*\nSend karein jawabannya seedha.`,
      m
    )
  
    global.maths[chat] = {
      answer: String(data.answer),
      player: m.sender,
      timer: setTimeout(() => {
        conn.reply(chat, `❌ Waqt khatam!\nAnswer: *${data.answer}*`)
        delete global.maths[chat]
      }, 60000)
    }
  }
  
  
  // Auto-check jawab
  handler.all = async function (m) {
    global.maths = global.maths || {}
    const room = global.maths[m.chat]
    if (!room?.answer) return
  
    const t = (m.text || "").trim()
  
    if (!/^-?\d+$/i.test(t)) return
  
    if (BigInt(t).toString() === room.answer) {
      clearTimeout(room.timer)
      this.reply(
        m.chat,
        `✅ Sahi! 🎉\nAnswer: *${room.answer}*`,
        m
      )
      delete global.maths[m.chat]
    }
  }
  
  
  
  Object.defineProperty(__hmExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler });
  return __hmExports
})

// cr: Abdul MD
// Entry point: load env and start bot cleanly
'use strict'
// Prefer IPv4 first: on many hosts a broken/slow IPv6 route adds hundreds of ms to every WhatsApp/API connection.
try { require('dns').setDefaultResultOrder('ipv4first') } catch {}
require('./lib/penv.js')
require('./bot.js')

import { BigInt, fn, mem, utils } from 'download0/types'
import { restore_jb_handles } from 'download0/lapse'
import { libc_addr } from 'download0/userland'

/* Payloads: /data/payloads, the folder GoldHEN's PayLoader lists, handed to a loader already running on the console -- 9021 elfldr for .elf, 9090 GoldHEN's binloader for everything else. */

/* var, not const: a second include of this file must not throw on redeclaration. */
var PAYLOAD_DIR = '/data/payloads'
var DIRENT_CHUNK = 4096
var ELFLDR_PORT = 9021
var BINLOADER_PORT = 9090
var HTTP_CHUNK = 32768
var HTTP_REPLY_MAX = 2048
var MAX_PAYLOAD_SIZE = 16 * 1024 * 1024

var PAYLOAD_SYSCALLS_READY = false
var PAYLOAD_USERLAND_TRIED = false

/* Why the last listing came back empty, '' when it did not fail, so the screen does not blame the folder for an open that never happened. */
var PAYLOAD_LIST_ERROR = ''

/* The syscalls below are registered by name, so the bridge holds them as unknown values; the view is resolved on use, because types.js arrives with userland.js, after this file is loaded. */
type PayloadSyscalls = {
  pl_read: (fd: BigInt, buf: BigInt, count: BigInt) => BigInt
  pl_write: (fd: BigInt, buf: BigInt, count: BigInt) => BigInt
  pl_open: (path: BigInt, flags: BigInt, mode: BigInt) => BigInt
  pl_close: (fd: number) => BigInt
  pl_socket: (domain: number, type: number, proto: number) => BigInt
  pl_connect: (fd: BigInt, addr: BigInt, len: BigInt) => BigInt
  pl_setsockopt: (fd: number, level: number, name: number, value: BigInt, len: number) => BigInt
  pl_stat: (path: BigInt, buf: BigInt) => BigInt
  pl_getdirentries: (fd: BigInt, buf: BigInt, count: BigInt, base: BigInt) => BigInt
  pl_getpid: () => BigInt
  pl_kill: (pid: BigInt, signal: BigInt) => BigInt
}

function payload_sys (): PayloadSyscalls {
  return fn as unknown as PayloadSyscalls
}

function payload_dir () {
  return PAYLOAD_DIR
}

function payload_list_error () {
  return PAYLOAD_LIST_ERROR
}

/* The syscall bridge lives in userland.js, and loading it here is safe because this file is loaded before any chain has run. */
function payload_userland () {
  if (typeof libc_addr !== 'undefined') return true
  if (PAYLOAD_USERLAND_TRIED) return false

  PAYLOAD_USERLAND_TRIED = true
  log('[payloads] loading the exploit side (userland.js) -- the list needs its syscalls')

  try {
    include('userland.js')
  } catch (e) {
    log('[payloads] userland.js did not load: ' + (e as Error).message)
    return false
  }

  const ready = typeof libc_addr !== 'undefined'
  log('[payloads] exploit side ' + (ready ? 'ready' : 'did not come up'))
  return ready
}

function is_payload_name (name: string) {
  const lower = name.toLowerCase()
  return lower.length > 4 && (lower.slice(-4) === '.elf' || lower.slice(-4) === '.bin')
}

function is_payload_elf (name: string) {
  return name.toLowerCase().slice(-4) === '.elf'
}

/* Registering is JS-side only, so a second registration of the same name is skipped rather than thrown. */
function payload_syscalls () {
  if (PAYLOAD_SYSCALLS_READY) return true

  try {
    fn.register(0x03, 'pl_read', ['bigint', 'bigint', 'bigint'], 'bigint')
    fn.register(0x04, 'pl_write', ['bigint', 'bigint', 'bigint'], 'bigint')
    fn.register(0x05, 'pl_open', ['bigint', 'bigint', 'bigint'], 'bigint')
    fn.register(0x06, 'pl_close', ['number'], 'bigint')
    fn.register(0x61, 'pl_socket', ['number', 'number', 'number'], 'bigint')
    fn.register(0x62, 'pl_connect', ['bigint', 'bigint', 'bigint'], 'bigint')
    fn.register(0x69, 'pl_setsockopt', ['number', 'number', 'number', 'bigint', 'number'], 'bigint')
    fn.register(0xBC, 'pl_stat', ['bigint', 'bigint'], 'bigint')
    fn.register(0xC4, 'pl_getdirentries', ['bigint', 'bigint', 'bigint', 'bigint'], 'bigint')
    fn.register(0x14, 'pl_getpid', [], 'bigint')
    fn.register(0x25, 'pl_kill', ['bigint', 'bigint'], 'bigint')
    PAYLOAD_SYSCALLS_READY = true
    return true
  } catch (e) {
    log('[payloads] syscalls are not available: ' + (e as Error).message)
    return false
  }
}

function payload_num (value: number | BigInt) {
  if (value instanceof BigInt) return value.lo
  return Number(value)
}

function payload_is_error (value: number | BigInt) {
  if (value instanceof BigInt) return value.hi === 0xffffffff
  return value === -1
}

/* Names out of one buffer of dirents, trying the 64-bit layout and then the 32-bit one, because the record lengths tell which one adds up. */
function dirents_to_names (buf: BigInt, count: number) {
  const layouts = [
    { reclen: 8, namlen: 11, name: 12 },
    { reclen: 4, namlen: 7, name: 8 }
  ]

  const view = mem.view(buf)
  const names: string[] = []

  for (let l = 0; l < layouts.length; l++) {
    const layout = layouts[l]!
    const found: string[] = []
    let off = 0
    let valid = true

    while (off < count) {
      if (off + 12 > count) { valid = false; break }

      const reclen = view.getUint16(off + layout.reclen, true)
      const namlen = view.getUint8(off + layout.namlen)

      if (reclen < 12 || off + reclen > count || namlen === 0 || namlen > 255) {
        valid = false
        break
      }

      let name = ''
      for (let i = 0; i < namlen; i++) name += String.fromCharCode(view.getUint8(off + layout.name + i))
      if (name !== '.' && name !== '..') found.push(name)

      off += reclen
    }

    if (valid) {
      for (let i = 0; i < found.length; i++) names.push(found[i]!)
      break
    }
  }

  return names
}

/* The runtime has no readdir, so the folder is read with getdirentries through the bridge binloader uses; a console that was never jailbroken cannot see /data and the list says so. */
function list_payloads () {
  const found: string[] = []
  PAYLOAD_LIST_ERROR = ''

  if (!payload_userland()) {
    PAYLOAD_LIST_ERROR = 'the exploit side could not be loaded -- the folder cannot be read'
    return found
  }
  if (!payload_syscalls()) {
    PAYLOAD_LIST_ERROR = 'the syscalls did not register -- the folder cannot be read'
    return found
  }

  try {
    const fd = payload_sys().pl_open(utils.cstr(PAYLOAD_DIR), new BigInt(0, 0), new BigInt(0, 0))
    const fd_num = payload_num(fd)

    if (payload_is_error(fd) || fd_num === -1) {
      PAYLOAD_LIST_ERROR = 'cannot read ' + PAYLOAD_DIR + ' -- the app is still in its sandbox; run the jailbreak once'
      log('[payloads] cannot open ' + PAYLOAD_DIR + ' -- the app is still in its sandbox')
      return found
    }

    const buf = mem.malloc(DIRENT_CHUNK)
    const base = mem.malloc(8)

    for (;;) {
      const read = payload_sys().pl_getdirentries(fd, buf, new BigInt(DIRENT_CHUNK), base)
      const n = payload_num(read)

      if (payload_is_error(read) || !(n > 0)) break

      const batch = dirents_to_names(buf, n)
      for (let i = 0; i < batch.length; i++) found.push(batch[i]!)

      if (n < DIRENT_CHUNK) break
    }

    payload_sys().pl_close(fd_num)
  } catch (e) {
    PAYLOAD_LIST_ERROR = 'listing threw: ' + (e as Error).message
    log('[payloads] listing threw: ' + (e as Error).message)
  }

  const payloads = found.filter(is_payload_name)
  payloads.sort()
  return payloads
}

/* The whole file in memory, because the loaders take the payload as the body of a POST and the bytes have to come from somewhere this process can write. */
function read_payload (path: string) {
  const stat_buf = mem.malloc(0x78)
  const stat_ret = payload_sys().pl_stat(utils.cstr(path), stat_buf)

  if (payload_is_error(stat_ret)) {
    log('[payloads] cannot stat ' + path)
    return null
  }

  const size_bi = mem.view(stat_buf).getBigInt(0x48, true)
  const size = size_bi.lo + size_bi.hi * 0x100000000

  if (!(size > 0)) {
    log('[payloads] ' + path + ' is empty')
    return null
  }
  if (size > MAX_PAYLOAD_SIZE) {
    log('[payloads] ' + path + ' is ' + size + ' bytes -- larger than the loaders accept')
    return null
  }

  const fd_ret = payload_sys().pl_open(utils.cstr(path), new BigInt(0, 0), new BigInt(0, 0))
  if (payload_is_error(fd_ret)) {
    log('[payloads] cannot open ' + path)
    return null
  }

  const fd = payload_num(fd_ret)
  const buf = mem.malloc(size)
  let off = 0

  while (off < size) {
    const chunk = Math.min(HTTP_CHUNK, size - off)
    const read = payload_sys().pl_read(new BigInt(0, fd), buf.add(new BigInt(0, off)), new BigInt(0, chunk))
    const n = payload_num(read)

    if (payload_is_error(read) || !(n > 0)) break
    off += n
  }

  payload_sys().pl_close(fd)

  if (off !== size) {
    log('[payloads] read ' + off + '/' + size + ' bytes from ' + path)
    return null
  }

  return { buf, size }
}

function write_all (fd: number, buf: BigInt, size: number) {
  let off = 0

  while (off < size) {
    const chunk = Math.min(HTTP_CHUNK, size - off)
    const wrote = payload_sys().pl_write(new BigInt(0, fd), buf.add(new BigInt(0, off)), new BigInt(0, chunk))
    const n = payload_num(wrote)

    if (payload_is_error(wrote) || !(n > 0)) return false
    off += n
  }

  return true
}

function alloc_string (value: string) {
  const addr = mem.malloc(value.length)
  for (let i = 0; i < value.length; i++) mem.view(addr).setUint8(i, value.charCodeAt(i))
  return addr
}

/* POST the file to one loopback port straight through a socket, because jsmaf.XMLHttpRequest only sends text and a payload is arbitrary bytes; status 0 counts as accepted, the file is already written. */
function post_payload (port: number, target: string, data: { buf: BigInt, size: number }) {
  const sockaddr = mem.malloc(16)
  const view = mem.view(sockaddr)
  for (let i = 0; i < 16; i++) view.setUint8(i, 0)
  view.setUint8(0, 16)                       // sin_len
  view.setUint8(1, 2)                        // AF_INET
  view.setUint8(2, (port >> 8) & 0xff)       // port, network order
  view.setUint8(3, port & 0xff)
  view.setUint32(4, 0x0100007F, true)        // 127.0.0.1

  const sock = payload_sys().pl_socket(2, 1, 0)         // AF_INET, SOCK_STREAM
  if (payload_is_error(sock)) return { ok: false, why: 'socket() failed', body: '' }

  const fd = payload_num(sock)
  const connected = payload_sys().pl_connect(new BigInt(0, fd), sockaddr, new BigInt(0, 16))

  if (payload_is_error(connected)) {
    payload_sys().pl_close(fd)
    return { ok: false, why: 'nothing is listening on ' + port, body: '' }
  }

  /* A loader that stays silent must not freeze the app, and the read is skipped outright when the timeout could not be set -- a blocking read parks the whole UI thread. */
  const timeout = mem.malloc(16)
  mem.view(timeout).setBigInt(0, new BigInt(0, 1), true)
  mem.view(timeout).setBigInt(8, new BigInt(0, 0), true)

  let can_read = false
  try { can_read = !payload_is_error(payload_sys().pl_setsockopt(fd, 0xffff, 0x1006, timeout, 16)) } catch (e) { can_read = false }
  if (!can_read) log('[payloads] no receive timeout on the socket -- reading no reply')

  const head = 'POST ' + target + ' HTTP/1.1\r\n' +
    'Host: 127.0.0.1\r\n' +
    'Content-Type: application/octet-stream\r\n' +
    'Content-Length: ' + data.size + '\r\n' +
    'Connection: close\r\n\r\n'

  const head_buf = alloc_string(head)
  let sent = write_all(fd, head_buf, head.length)
  if (sent) sent = write_all(fd, data.buf, data.size)

  let reply = ''
  if (sent && can_read) {
    const reply_buf = mem.malloc(HTTP_REPLY_MAX)
    const read = payload_sys().pl_read(new BigInt(0, fd), reply_buf, new BigInt(0, HTTP_REPLY_MAX))

    if (!payload_is_error(read)) {
      const n = payload_num(read)
      for (let i = 0; i < n; i++) {
        const c = mem.view(reply_buf).getUint8(i)
        reply += (c >= 32 && c < 127) || c === 10 || c === 13 ? String.fromCharCode(c) : '.'
      }
    }
  }

  payload_sys().pl_close(fd)

  if (!sent) return { ok: false, why: 'the loader dropped the connection', body: reply }

  const status_match = /HTTP\/1\.[01] (\d{3})/.exec(reply)
  const status = status_match ? Number(status_match[1]) : 0
  const ok = status === 0 || (status >= 200 && status < 300)

  return { ok, why: status === 0 ? 'sent' : 'HTTP ' + status, body: reply }
}

/* The one close this image has: the handles the chain left open go back first, while the primitive is still alive, and then the app is SIGKILLed -- after a chain the runtime's own exit is the shutdown that crashes. reason labels the log only: 'payloads' for a hand-off, 'exit' for the menu. */
function close_vue (reason?: string) {
  const tag = '[' + (reason || 'payloads') + ']'
  let killed = false

  /* The menu's Exit reaches this file straight from boot, where nothing has set the userland side up yet. */
  payload_userland()
  payload_syscalls()

  try {
    const pid = payload_sys().pl_getpid()
    const pid_num = payload_num(pid)

    log(tag + ' closing Vue (pid ' + pid_num + ')')
    try { restore_jb_handles(reason || 'payloads') } catch (e) { log(tag + ' handle restore: ' + (e as Error).message) }

    const ret = payload_sys().pl_kill(pid, new BigInt(0, 9))
    killed = !payload_is_error(ret)
    log(tag + ' kill(' + pid_num + ', SIGKILL) -> ' + ret.toString())
  } catch (e) {
    log(tag + ' closing threw: ' + (e as Error).message)
  }

  if (!killed) {
    /* The syscall said no, so the runtime's own exit is all that is left. */
    log(tag + ' the syscall kill did not take -- calling jsmaf.exit()')
    try {
      jsmaf.exit()
      killed = true
    } catch (e) {
      log(tag + ' jsmaf.exit() threw: ' + (e as Error).message)
    }
  }

  if (!killed) log(tag + ' Vue is still running -- the screen gets its keys back')

  return killed
}

/* Start one file, and close the app only when the caller asks for it: the success screen closes Vue, the payload list keeps the menu up. */
function run_payload (name: string, close_after?: boolean) {
  const should_close = (close_after !== false)
  const path = PAYLOAD_DIR + '/' + name

  if (!payload_userland()) {
    log('[payloads] the exploit side is not loaded -- cannot read ' + path)
    try { utils.notify('Cannot read ' + name) } catch (e) { /* no UI hook */ }
    return false
  }
  if (!payload_syscalls()) return false

  const data = read_payload(path)
  if (!data) {
    try { utils.notify('Cannot read ' + name) } catch (e) { /* no UI hook */ }
    return false
  }

  log('[payloads] ' + name + ': ' + data.size + ' bytes')

  let result: { ok: boolean, why: string, body: string } | null = null

  if (is_payload_elf(name)) {
    result = post_payload(ELFLDR_PORT, '/' + name + '?pipe=0', data)
    if (!result.ok) {
      log('[payloads] elfldr did not take ' + name + ' (' + result.why + ') -- trying the binloader')
    }
  }

  if (!result || !result.ok) {
    const via_binloader = post_payload(BINLOADER_PORT, '/', data)
    if (via_binloader.ok) result = via_binloader
    else if (!result) result = via_binloader
  }

  if (!result || !result.ok) {
    const why = result ? result.why : 'no loader answered'
    log('[payloads] ' + name + ' not started: ' + why)
    try { utils.notify(name + ' not started: ' + why) } catch (e) { /* no UI hook */ }
    return false
  }

  /* "Already loaded" means the payload refused to run because what it installs is running already, so nothing was started and the app stays up. */
  if (/already loaded/i.test(result.body)) {
    log('[payloads] ' + name + ' refused: the loader says it is already loaded')
    try { utils.notify(name + ': already loaded') } catch (e) { /* no UI hook */ }
    return false
  }

  log('[payloads] ' + name + ' handed to the loader (' + result.why + ')' +
    (should_close ? ' -- closing Vue' : ' -- Vue stays open'))
  try {
    utils.notify(should_close ? name + ' started, Vue closes now' : name + ' started')
  } catch (e) { /* no UI hook */ }

  if (!should_close) return true

  if (close_vue()) return true

  /* The payload is running but the app would not go down: hand the screen back, or the pad is left on a still picture. */
  try {
    if (typeof jsmaf.menu_restore === 'function') jsmaf.menu_restore()
  } catch (e) {
    log('[payloads] the menu hook failed too: ' + (e as Error).message)
  }

  return true
}

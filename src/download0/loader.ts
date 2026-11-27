import { libc_addr } from 'download0/userland'
import { fn, mem, BigInt, utils } from 'download0/types'
import { sysctlbyname, kernel, is_kernel_rw_available, malloc, read8, write64 } from 'download0/kernel'
import { lapse } from 'download0/lapse'
import { binloader_init } from 'download0/binloader'
import { checkJailbroken } from 'download0/check-jailbroken'

if (jsmaf.loader_has_run) {
  throw new Error(jsmaf.kernel_open === true
    ? 'nothing to run: the kernel is already open'
    : 'loader already ran')
}
jsmaf.loader_has_run = true

// Now load userland and lapse
// Check if libc_addr is defined
if (typeof libc_addr === 'undefined') {
  include('userland.js')
}
include('binloader.js')
include('lapse.js')
include('kernel.js')
include('check-jailbroken.js')
include('afterglow_offsets.js')
include('afterglow.js')
try { include('includes/fs.js') } catch (e) { /* re-reading config.json is optional */ }
try { include('includes/keys.js') } catch (e) { /* the success screen keeps its raw key code */ }
try { include('includes/confirm.js') } catch (e) { /* the autoload question is logged as skipped */ }
try { include('payloads.js') } catch (e) { /* autoload is logged as not loaded */ }
log('All scripts loaded')

/* The success screen: the picture, and the one button that leaves it. */
/* Start the autoload payload and close Vue: the one path that takes the app down after a successful chain, because the payload was started from here. */
function start_autoload (name: string): boolean {
  if (typeof run_payload !== 'function') {
    log('[autoload] run_payload is not loaded -- Vue stays')
    return false
  }

  return run_payload(name, true)
}

export function show_success (immediate?: boolean) {
  const show = function () {
    /* The chain is over: the jailbreak clock stops before the screen changes. */
    if (typeof jb_end === 'function') jb_end()

    if (typeof bg_success === 'undefined' || !bg_success) {
      log('[menu] this image has no success screen')
      return
    }

    /* Clear first: the picture is smaller than the screen, so anything left behind -- menu panels, log lines -- shows through it otherwise. */
    jsmaf.root.children.length = 0
    jsmaf.root.children.push(bg_success)
    if (typeof success_hint !== 'undefined' && success_hint &&
      jsmaf.root.children.indexOf(success_hint) === -1) {
      jsmaf.root.children.push(success_hint)
    }

    /* The screen says one thing, because there is one thing to do: go back. */
    if (typeof success_hint !== 'undefined' && success_hint) {
      success_hint.text = 'press ' + (jsmaf.circleIsAdvanceButton ? 'X' : 'O') + ' -- back to the menu'
    }

    /* Leaving the screen is what cancels the autoload question below: a button pressed inside its delay must not be followed by a popup on the menu. */
    jsmaf.success_left = false

    if (typeof vaf_keys !== 'undefined') {
      vaf_keys.install(function (action) {
        if (action === 'confirm' || action === 'back') {
          jsmaf.success_left = true
          show_menu()
        }
      })
    } else {
      jsmaf.onKeyDown = function (keyCode: number) {
        if (keyCode === 13 || keyCode === 14 || keyCode === 3) {
          jsmaf.success_left = true
          show_menu()
        }
      }
    }

    /* Autoload: the payload marked in the payload list is offered here, once per boot, and starting it from this screen is the one case that closes Vue. */
    const autoload = (typeof CONFIG !== 'undefined' && typeof CONFIG.autoload_payload === 'string')
      ? CONFIG.autoload_payload
      : ''

    if (autoload && jsmaf.autoload_prompted !== true) {
      jsmaf.autoload_prompted = true
      setTimeout(function () {
        if (jsmaf.success_left === true) {
          log('[autoload] left the success screen -- not asking')
          return
        }

        if (typeof vaf_native_confirm !== 'function') {
          log('[autoload] the native confirm was not loaded at boot')
          return
        }

        /* The dialog is the confirmation: its OK starts the payload and closes Vue, and the message box's one button is that OK. */
        const answer = vaf_native_confirm('Start ' + autoload + ' from /data/payloads?')

        if (answer === 'no') {
          log('[autoload] ' + autoload + ' refused in the native dialog -- staying on the menu')
          show_menu()
          return
        }

        /* The dialog's yes is the whole confirmation, and the order from here is fixed: hand the file over, and only then take Vue down. */
        jsmaf.success_left = true
        log('[autoload] ' + autoload + ' confirmed by the native dialog -- handing it to the loader,' +
          ' Vue closes when it is in')

        if (!start_autoload(autoload)) {
          log('[autoload] ' + autoload + ' was not loaded -- Vue stays, the success screen is still here')
        }
      }, 800)
    }

    log('Showing Success Image...')
  }

  /* An autostart shows it at once: the two seconds are there so the log can be read after a chain started from the menu, and a boot that runs the chain by itself is not sitting there to be read. */
  const autostart = (typeof CONFIG !== 'undefined' && CONFIG.autostart === true)
  if (immediate || autostart) show()
  else setTimeout(show, 2000)
}

const is_jailbroken = checkJailbroken()

// Check if exploit has completed successfully
function is_exploit_complete () {
  // Check if we're actually jailbroken
  fn.register(24, 'getuid', [], 'bigint')
  fn.register(585, 'is_in_sandbox', [], 'bigint')
  try {
    const uid = fn.getuid()
    const sandbox = fn.is_in_sandbox()
    // Should be root (uid=0) and not sandboxed (0)
    if (!uid.eq(0) || !sandbox.eq(0)) {
      return false
    }
  } catch (e) {
    return false
  }

  return true
}

// Which chain gave root is invisible in the serial log: both end in GoldHEN.
// A file in /data is not.
function write_data_marker (path: string, body: string) {
  try {
    const fd = (fn.open as unknown as (p: BigInt, f: number, m: number) => BigInt)(utils.cstr(path), 0x601, 0o666)
    if (fd.lt(0)) return false
    ;(fn.write as unknown as (fd: BigInt, b: BigInt, n: number) => BigInt)(fd, utils.cstr(body), body.length)
    ;(fn.close as unknown as (fd: BigInt) => BigInt)(fd)
    log('marker written: ' + path)
    return true
  } catch (e) {
    log('marker ' + path + ' failed: ' + (e as Error).message)
    return false
  }
}

/* Written by the chain when it roots, holding kern.boottime of that boot. */
const ROOT_STAMP = '/data/afterglow_boot.txt'

function boot_seconds () {
  try {
    const buf = mem.malloc(0x10)
    const size = mem.malloc(0x8)
    write64(size, 0x10)
    if (sysctlbyname('kern.boottime', buf, size, 0, 0)) return 0
    return mem.view(buf).getUint32(0, true)
  } catch (e) {
    log('[afterglow] kern.boottime unavailable: ' + (e as Error).message)
    return 0
  }
}

function read_data_file (path: string): string | null {
  try {
    const fd = (fn.open as unknown as (p: BigInt, f: number, m: number) => BigInt)(utils.cstr(path), 0, 0)
    if (fd.lt(0)) return null
    const buf = mem.malloc(64)
    const n = (fn.read as unknown as (fd: BigInt, b: BigInt, n: number) => BigInt)(fd, buf, 64)
    ;(fn.close as unknown as (fd: BigInt) => BigInt)(fd)
    const count = (n instanceof BigInt) ? n.lo : 0
    if (!(count > 0)) return null
    const view = mem.view(buf)
    let out = ''
    for (let i = 0; i < count && i < 64; i++) {
      const ch = view.getUint8(i)
      if (ch === 0) break
      out += String.fromCharCode(ch)
    }
    return out
  } catch (e) {
    log('[afterglow] read of ' + path + ' failed: ' + (e as Error).message)
    return null
  }
}

function sysctl_dword (name: string): number {
  try {
    const buf = mem.malloc(0x8)
    const size = mem.malloc(0x8)
    write64(size, 0x4)
    if (sysctlbyname(name, buf, size, 0, 0)) return -1
    return mem.view(buf).getUint32(0, true)
  } catch (e) {
    return -1
  }
}

/* Is this console jailbroken *right now*? Everything here is a live observation of the kernel -- no file we may or may not have written is involved. */
function live_jailbreak (): string | null {
  // Set by a previous attempt in this boot: its very first probe found the
  // kernel already open, which answers the question for the rest of the boot.
  if (jsmaf.kernel_open === true) return 'the kernel is already open'

  // The catch-all, and the only probe that sees a console some other userland
  // jailbroke this boot: our sysctls are not patched and our process still sits
  // in its sandbox, but the kernel is open either way. It is the chain's own
  // first check, run here on its own, so no chain -- afterglow or Lapse -- has
  // to start only to be told the kernel is already open.
  try {
    if (afterglow_kernel_open_probe()) {
      jsmaf.kernel_open = true
      return 'the kernel is already open'
    }
  } catch (e) {
    log('[jailbreak] kernel-open probe threw: ' + (e as Error).message)
  }

  const patched = ['security.bsd.see_other_uids', 'security.bsd.see_other_gids',
    'security.bsd.unprivileged_proc_debug']
  for (let i = 0; i < patched.length; i++) {
    // Exactly 1: that is the value every jailbreak writes. Anything else is not
    // evidence, and saying "jailbroken" wrongly would keep the chain from ever
    // running on a clean console.
    const value = sysctl_dword(patched[i]!)
    if (value === 1) return patched[i] + '=1'
  }

  fn.register(0x249, 'is_in_sandbox', [], 'bigint')
  try {
    const sandbox = Number(fn.is_in_sandbox())
    if (sandbox === 0) return 'is_in_sandbox()=0'
  } catch (e) {
    log('[jailbreak] sandbox probe threw: ' + (e as Error).message)
  }

  return null
}

/* Backstop for the one case the live probe cannot see: the chain rooted, the payload never got loaded, and the app restarted. */
function rooted_in_this_boot () {
  const boot = boot_seconds()
  if (boot <= 0) return false
  const stamp = read_data_file(ROOT_STAMP)
  if (stamp === null) return false
  return stamp.trim() === String(boot)
}

function get_fwversion () {
  const buf = malloc(0x8)
  const size = malloc(0x8)
  write64(size, 0x8)
  if (sysctlbyname('kern.sdk_version', buf, size, 0, 0)) {
    const byte1 = Number(read8(buf.add(2)))  // Minor version (first byte)
    const byte2 = Number(read8(buf.add(3)))  // Major version (second byte)

    const version = byte2.toString(16) + '.' + byte1.toString(16).padStart(2, '0')
    return version
  }

  return null
}

const FW_VERSION: string | null = get_fwversion()

if (FW_VERSION === null) {
  log('ERROR: Failed to determine FW version')
  throw new Error('Failed to determine FW version')
}

/* jb_behavior picks the exploit: 0 = Auto, 1 = Afterglow only, 2 = Lapse only. */
function current_jb_method () {
  return (typeof CONFIG !== 'undefined' && typeof CONFIG.jb_behavior === 'number') ? CONFIG.jb_behavior : 0
}

function current_want_dump () {
  return (typeof CONFIG !== 'undefined' && CONFIG.afterglow_dump === true)
}

/* serve.js reads config.json at boot, and Settings writes it afterwards, so the copy in memory can be older than the file. */
function refresh_config (next: () => void) {
  if (typeof vaf_fs === 'undefined') {
    next()
    return
  }

  vaf_fs.read('config.json', function (err, data) {
    if (err || typeof data !== 'string') {
      log('[config] config.json not readable (' + (err ? err.message : 'no data') + ') -- using the copy loaded at boot')
      next()
      return
    }

    let fresh: Record<string, unknown> | null = null
    try {
      const parsed = JSON.parse(data) || {}
      const source = parsed.config
      if (source && typeof source === 'object') fresh = source as Record<string, unknown>
      else log('[config] config.json has no config object -- using the copy loaded at boot')
    } catch (e) {
      log('[config] config.json is not valid JSON (' + (e as Error).message + ') -- using the copy loaded at boot')
    }

    if (fresh !== null && typeof CONFIG !== 'undefined') {
      const cfg = CONFIG as unknown as Record<string, unknown>
      for (const key in fresh) {
        if (!Object.prototype.hasOwnProperty.call(fresh, key)) continue
        cfg[key] = fresh[key]
      }
      log('[config] reread from disk: jb_behavior=' + current_jb_method() +
        ' autostart=' + (cfg.autostart === true) +
        ' autoclose=' + (cfg.autoclose === true) +
        ' dump=' + current_want_dump())
    }

    next()
  })
}

const compare_version = (a: string, b: string) => {
  const a_arr = a.split('.')
  const amaj = Number(a_arr[0])
  const amin = Number(a_arr[1])
  const b_arr = b.split('.')
  const bmaj = Number(b_arr[0])
  const bmin = Number(b_arr[1])
  return amaj === bmaj ? amin - bmin : amaj - bmaj
}

/* The dump runs a few seconds after root, when the menu is up; autoclose has to wait longer than that, or it takes the process away mid-dump. */
const DUMP_AFTER_MS = 6000
const DUMP_CLOSE_MS = 25000

/* Put the screen back after a chain that never started, or one that finished. */
function show_menu () {
  /* Any screen that hands over to the menu stops the jailbreak clock with it, so a chain that never ran does not leave an interval ticking behind it. */
  if (typeof jb_end === 'function') jb_end()

  if (typeof jsmaf.menu_restore !== 'function') {
    log('[menu] no screen has published a way back -- staying on this one')
    return
  }

  try {
    jsmaf.menu_restore()
    log('[menu] back in the menu')
  } catch (e) {
    log('[menu] could not restore the menu: ' + (e as Error).message)
  }
}

function start_jailbreak () {
  const jb_method = current_jb_method()
  const want_dump = current_want_dump()

  /* Asked of the kernel, not of a file: if the console is jailbroken in this boot, the chain has nothing left to give and Lapse on a patched kernel is a crash. */
  const live = live_jailbreak()
  if (live !== null) {
    log('[afterglow] the console is already jailbroken (' + live + ') -- afterglow and Lapse stay off')
    utils.notify('Already Jailbroken!')
    show_menu()
    return
  }
  log('[afterglow] jailbreak probe: no live evidence of root -- chain allowed')

  if (jsmaf.afterglow_root || rooted_in_this_boot()) {
    /* Backstop for a boot our chain rooted before the payload came up: no live probe can see that from userland, and a second chain run would spend an apm pool that is already gone. */
    log('[afterglow] this boot is already rooted -- afterglow and Lapse stay off')
    utils.notify('Afterglow: already rooted this boot')
    show_menu()
    return
  }

  if (!is_jailbroken) {
    /* One place decides which exploit runs: 0 = Auto, 1 = Afterglow only, 2 = Lapse only. */
    const lapse_fw = compare_version(FW_VERSION, '7.00') >= 0 && compare_version(FW_VERSION, '12.02') <= 0
    const try_afterglow = (jb_method === 1 || (jb_method === 0 && !lapse_fw)) && afterglow_supports(FW_VERSION)
    let afterglow_root = false

    log('[afterglow] method=' + jb_method + ' fw=' + FW_VERSION +
      ' afterglow=' + (try_afterglow ? 'yes' : 'no') + ' dump=' + want_dump)

    if (try_afterglow) {
      if (typeof jb_status === 'function') jb_status('afterglow on ' + FW_VERSION)
      if (typeof jb_mark === 'function') jb_mark()

      try {
        afterglow_root = afterglow_jailbreak(FW_VERSION)
      } catch (e) {
        log('[afterglow] chain threw: ' + (e as Error).message)
      }

      if (!afterglow_root) {
        /* The chain stopped at its very first probe: an anonymous mapping could be made RWX, and only a kernel that is already patched allows that. */
        /* Only worth asking when nothing was spent. */
        const spent = jsmaf.chain_failed_spent === true

        if (spent) {
          log('[afterglow] the chain spent the leak -- not probing the kernel again, the failure is the answer')
        }

        if (!spent && afterglow_kernel_open()) {
          log('[afterglow] the kernel is already open in this boot -- this console is already jailbroken, no chain will run')
          jsmaf.kernel_open = true
          utils.notify('Already Jailbroken!')
          show_menu()
          return
        }

        // Lapse on this heap is a crash, not a second chance: its groom assumes
        // an untouched allocator, and the chain has freed and refilled an apm
        // clone and left dozens of handles open. Stop, tell the user, reboot.
        log('[afterglow] chain failed -- the apm pool is spent, not running Lapse')
        /* Closing is the way out of a spent boot, not a menu reboot: the apm state the failed free left is walked at exit, and the console powers itself off there -- that power-off is what makes the next start a clean one. */
        log('[afterglow] close the app: if the console powers off by itself, the next start is clean')
        utils.notify('Afterglow failed: close the app, the console powers off by itself')
        /* The failure screen, not the menu: drawing the menu here is what hid the failure picture -- it cleared the scene a moment after the chain had put anything up. */
        jsmaf.chain_failed = 'afterglow failed on ' + FW_VERSION
        if (typeof jb_fail === 'function') {
          try {
            jb_fail('afterglow failed on ' + FW_VERSION + ' -- close the app, the console powers off by itself')
          } catch (e) {
            /* The notification is already out, so a thrown screen must not take the only way out with it. */
            log('[jb] the failure screen threw: ' + (e as Error).message + ' -- the menu instead')
            show_menu()
          }
        } else {
          show_menu()
        }
        return
      }
    }
    if (afterglow_root) {
      log('Afterglow: root, skipping the old chain')
      jsmaf.afterglow_root = true

      // The dump is deliberately not a step of the chain: the gate stays live
      // for the rest of the boot, so it can be asked for whenever -- here, from
      // the menu, or from another script -- and a slow dump can never be
      // mistaken for a step of the chain that failed.
      log('[afterglow] dump armed: jsmaf.kernel_dump() any time this boot')
      if (want_dump) {
        /* binloader schedules the close right after it starts the payload, and 12 MiB takes longer than the default delay. */
        if (typeof CONFIG !== 'undefined' && CONFIG.autoclose === true) {
          const delay = (typeof CONFIG.autoclose_delay === 'number') ? CONFIG.autoclose_delay : 0
          if (delay < DUMP_CLOSE_MS) CONFIG.autoclose_delay = DUMP_CLOSE_MS
        }
        setTimeout(function () {
          log('[afterglow] dump on request')
          const n = kernel_dump()
          if (!(n > 0)) utils.notify('Afterglow: dump failed')
          const closes = (typeof CONFIG !== 'undefined' && CONFIG.autoclose === true)
            ? 'in ' + Math.round(((CONFIG.autoclose_delay as number) || 0) / 1000) + ' s'
            : 'is off'
          log('[afterglow] dump finished -- autoclose ' + closes)
        }, DUMP_AFTER_MS)
      }
    }

    /* Lapse is the other chain, and it is only ever reached when afterglow did not run at all (forced Lapse, or a firmware without a bootstrap). */
    let use_lapse = false

    if (!afterglow_root) {

      if (jb_method === 1) {
        log('[afterglow] Afterglow only, but ' + FW_VERSION + ' has no bootstrap')
        utils.notify('Afterglow failed: no chain for ' + FW_VERSION)
        jsmaf.chain_failed = 'no chain for ' + FW_VERSION
      } else if (!lapse_fw) {
        log('[afterglow] no chain for ' + FW_VERSION + ' -- nothing left to run')
        utils.notify('Afterglow failed: no chain for ' + FW_VERSION)
        jsmaf.chain_failed = 'no chain for ' + FW_VERSION
      } else {
        log('JB Behavior: Lapse' + (jb_method === 2 ? ' (forced)' : ' (afterglow is not available here)'))
        use_lapse = true
        if (typeof jb_status === 'function') jb_status('lapse on ' + FW_VERSION)
        if (typeof jb_mark === 'function') jb_mark()
        lapse()
      }
    }

    // Only wait for lapse - it does not own the wait loop itself
    if (use_lapse) {
      // A fatal Lapse left a heap we must not touch again: no polling syscalls,
      // no payload, no further kernel traffic - stop right here.
      if (jsmaf.lapse_fatal) {
        if (typeof jb_fail === 'function') {
          jb_fail('lapse failed fatally (' + jsmaf.lapse_fatal + ') -- power the console off')
        }
        throw new Error('Lapse failed fatally (' + jsmaf.lapse_fatal + ') - power the console off')
      }

      const start_time = Date.now()
      const max_wait_seconds = 5
      const max_wait_ms = max_wait_seconds * 1000

      while (!is_exploit_complete()) {
        const elapsed = Date.now() - start_time

        if (elapsed > max_wait_ms) {
          log('ERROR: Timeout waiting for exploit to complete (' + max_wait_seconds + ' seconds)')
          if (typeof jb_fail === 'function') jb_fail('lapse timed out after ' + max_wait_seconds + ' s -- restart the app and try again')
          throw new Error('Lapse failed! restart and try again...')
        }

        // Poll every 500ms
        const poll_start = Date.now()
        while (Date.now() - poll_start < 500) {
          // Busy wait
        }
      }
      const total_wait = ((Date.now() - start_time) / 1000).toFixed(1)
      log('Exploit completed successfully after ' + total_wait + ' seconds')
    }
    if (use_lapse || afterglow_root) {
      // Lapse gets its own marker so the boot log cannot be misread: the chain
      // writes /data/afterglow_root.txt itself, and seeing both is a bug.
      if (use_lapse && is_exploit_complete()) {
        write_data_marker('/data/lapse_root.txt', 'lapse root\n')
      }

      // binloader is what actually loads the payload: /data/payload.bin (GoldHEN),
      // a payload.bin on USB, or the network loader as a last resort. It also owns
      // the autoclose timer and the success screen. Skipping it would kill the app
      // with the exploit done and no payload loaded at all, which looks like
      // "jailbroken" but is no GoldHEN.
      /* The autoclose delay is the payload's startup window, not a cosmetic pause: the payload is mapped and started as a thread in THIS process, so killing the app the moment thrd_create returns kills the payload with it. */

      log('Initializing binloader...')

      /* The success screen goes up first: with autoclose off, binloader blocks in thrd_join and anything drawn after that would never be seen. */
      show_success(true)

      try {
        binloader_init()
        log('Binloader initialized and running!')
      } catch (e) {
        log('ERROR: Failed to initialize binloader')
        log('Error message: ' + (e as Error).message)
        log('Error name: ' + (e as Error).name)
        if ((e as Error).stack) {
          log('Stack trace: ' + (e as Error).stack)
        }
        throw e
      }
    }
    /* A chain that never ran -- no bootstrap for this firmware, or the forced method picking one that does not exist -- must still hand the screen back, or the app is left on a log with no working keys. */
    if (!use_lapse && !afterglow_root) {
      log('[afterglow] nothing ran -- back to the menu')
      show_menu()
    }
  } else {
    utils.notify('Already Jailbroken!')
    if (want_dump) {
      // Worth saying once, plainly: this boot cannot be dumped from here.
      log('[dump] console is already rooted by something else -- no gate in this' +
        ' process, so no dump; the dump needs the boot where our chain rooted')
    }
    /* Same way back as everywhere else: through the screen's own hook. */
    show_menu()
  }
}

/* Reads the kernel text through whatever this process already has. */

function dump_via_interface (base: BigInt, want: number) {
  const copyout = kernel.copyout
  if (!copyout) { log('[dump] the kernel interface cannot copy out'); return -1 }
  return afterglow_dump_read(function (src, dst, len) {
    copyout(src, dst, new BigInt(len))
    return true
  }, base, want, 'lapse')
}

function kernel_dump (bytes?: number) {
  const want = (typeof bytes === 'number' && bytes > 0) ? bytes : 0

  if (jsmaf.afterglow && typeof jsmaf.afterglow.dump === 'function') {
    const n = jsmaf.afterglow.dump(bytes)
    if (n > 0) return n
  } else if (is_kernel_rw_available() && kernel.copyout && kernel.addr.base) {
    return dump_via_interface(kernel.addr.base, want)
  }

  log('[dump] no kernel interface in this process: a dump is only possible in' +
    ' the boot where our chain rooted (or after Lapse, through its interface)')
  return -1
}

jsmaf.kernel_dump = kernel_dump
jsmaf.afterglow_dump = kernel_dump
log('[afterglow] kernel_dump() armed')

refresh_config(start_jailbreak)

export function run_binloader () {
  log('Initializing binloader...')

  try {
    binloader_init()
    log('Binloader initialized and running!')
  } catch (e) {
    log('ERROR: Failed to initialize binloader')
    log('Error message: ' + (e as Error).message)
    log('Error name: ' + (e as Error).name)
    if ((e as Error).stack) {
      log('Stack trace: ' + (e as Error).stack)
    }
    throw e
  }
}

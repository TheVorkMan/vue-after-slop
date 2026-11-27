import { libc_addr } from 'download0/userland'
import { fn, BigInt } from 'download0/types'

/* Exit as a function as well as a script: the payload launcher calls it when its own kill did not take, and the menu still gets the exit from the include below. */
function vaf_kill_vue () {
  log('Exiting application...')

  try {
    if (typeof libc_addr === 'undefined') {
      log('Loading userland.js...')
      include('userland.js')
    }

    fn.register(0x14, 'getpid', [], 'bigint')
    fn.register(0x25, 'kill', ['bigint', 'bigint'], 'bigint')

    const pid = fn.getpid()
    const pid_num = (pid instanceof BigInt) ? pid.lo : pid
    log('Current PID: ' + pid_num)
    log('Sending SIGKILL to PID ' + pid_num)

    fn.kill(pid, new BigInt(0, 9))
  } catch (e) {
    log('ERROR during exit: ' + (e as Error).message)
    if ((e as Error).stack) log((e as Error).stack!)
  }

  jsmaf.exit()
}

vaf_kill_vue()

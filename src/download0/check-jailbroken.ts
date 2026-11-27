import { fn } from 'download0/types'

/* Is this process still held by the app sandbox? The uid used to be the test here, and it was wrong: a PS4 application already runs as uid 0, so getuid() returns 0 and setuid(0) "succeeds" on a console that has never been jailbroken. */
export function checkJailbroken (): boolean {
  fn.register(0x249, 'is_in_sandbox', [], 'bigint')

  try {
    const sandbox = Number(fn.is_in_sandbox())
    log('sandbox: ' + sandbox + (sandbox === 0 ? ' (outside)' : ' (inside)'))
    return sandbox === 0
  } catch (e) {
    log('sandbox check failed: ' + (e as Error).message)
    return false
  }
}

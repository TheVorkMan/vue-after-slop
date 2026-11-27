/* One key table for every screen that takes input: this runtime sends a direction when the stick is pushed (55-58 left, 59-62 right, the same way the d-pad sends 4-7), never an analog value, so a stick is an arrow. */

var vaf_keys = {
  /* Milliseconds between two moves from the same held direction; a guess to be tuned on hardware. */
  REPEAT_MS: 160,

  /* Which face button advances depends on the console's layout, and the other one goes back. */
  confirmCode: function () {
    return jsmaf.circleIsAdvanceButton ? 13 : 14
  },

  backCode: function () {
    return jsmaf.circleIsAdvanceButton ? 14 : 13
  },

  /* The same two as the label the console prints on them, so a hint and its code cannot disagree. */
  confirmButton: function () {
    return jsmaf.circleIsAdvanceButton ? 'O' : 'X'
  },

  backButton: function () {
    return jsmaf.circleIsAdvanceButton ? 'X' : 'O'
  },

  /* A code -> action name, or null for a code nothing listens to. */
  action: function (code: number) {
    if (code === vaf_keys.confirmCode()) return 'confirm'
    if (code === vaf_keys.backCode()) return 'back'

    /* Options is deliberately not mapped: Vue handles that button itself and the press never reaches a screen. */
    /* Square is not navigation: a screen that has a use for it asks for 'square', the rest ignore it. */
    if (code === 15) return 'square'

    if (code === 4 || code === 55 || code === 59) return 'up'
    if (code === 6 || code === 57 || code === 61) return 'down'
    if (code === 7 || code === 58 || code === 62) return 'left'
    if (code === 5 || code === 56 || code === 60) return 'right'

    return null
  },

  /* Takes over jsmaf.onKeyDown and calls handler(action); directions within REPEAT_MS of the last one are the same push and are dropped. */
  install: function (handler: (action: string) => void) {
    let lastDirection = ''
    let lastAt = 0
    let pending = false

    jsmaf.onKeyDown = function (keyCode: number) {
      if (pending) return

      const action = vaf_keys.action(keyCode)

      if (action === null) {
        /* On screen and over the socket: a button outside the table names itself instead of failing silently. */
        log('[keys] unmapped code ' + keyCode)
        return
      }

      const isDirection = (action === 'up' || action === 'down' ||
        action === 'left' || action === 'right')

      if (isDirection) {
        const now = Date.now()
        if (action === lastDirection && (now - lastAt) < vaf_keys.REPEAT_MS) return
        lastDirection = action
        lastAt = now
      }

      /* The handler runs on the next turn of the loop, never inside the input callback: a screen that builds its Text nodes while the runtime dispatches gets them unstyled. */
      pending = true
      setTimeout(function () {
        pending = false
        try {
          handler(action)
        } catch (e) {
          log('[keys] ' + action + ' failed: ' + (e as Error).message)
        }
      }, 0)
    }
  }
}

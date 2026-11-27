/* Confirmation through the console's own dialogs: nothing is drawn and nothing waits for the pad, the question goes to the system UI and its OK is the confirmation. */

function vaf_native_confirm (question: string): string {
  /* WebKit's confirm is the only probe that can return a real no. */
  try {
    if (typeof confirm === 'function') {
      const answer = confirm(question)
      log('[confirm] confirm() -> ' + (typeof answer) + ' ' + String(answer))
      if (answer === false) return 'no'
      return 'yes'
    }
    log('[confirm] this host has no confirm()')
  } catch (e) {
    log('[confirm] confirm() threw: ' + (e as Error).message)
  }

  /* The same call under the runtime's namespace. */
  try {
    const namespaced = (jsmaf as unknown as { confirm?: (message: string) => unknown }).confirm
    if (typeof namespaced === 'function') {
      const answer = namespaced(question)
      log('[confirm] jsmaf.confirm() -> ' + (typeof answer) + ' ' + String(answer))
      if (answer === false) return 'no'
      return 'yes'
    }
    log('[confirm] this runtime has no jsmaf.confirm()')
  } catch (e) {
    log('[confirm] jsmaf.confirm() threw: ' + (e as Error).message)
  }

  /* The message box has one button, so its dismissal is the yes and refusing means closing the app, which the text says. */
  try {
    if (typeof jsmaf.alert !== 'function') {
      log('[confirm] no native dialog at all in this build -- nothing was asked, nothing started')
      return 'no'
    }

    log('[confirm] the only dialog here is alert(): OK starts it, closing the app is the only refusal')

    let callback_ran = false
    /* Two arguments, because that is the one shape this binding was seen to work in; with the text alone the call never came back. */
    const text = question + ' Press OK to start it -- this dialog has no cancel,' +
      ' so refusing means closing the app.'

    jsmaf.alert(text, function () { callback_ran = true })

    log('[confirm] alert() returned' + (callback_ran ? ' (its callback ran)' : ' (callback not called)'))
    return 'yes'
  } catch (e) {
    log('[confirm] alert() threw: ' + (e as Error).message)
    return 'no'
  }
}

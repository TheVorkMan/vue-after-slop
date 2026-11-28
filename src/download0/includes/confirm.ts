/* Confirmation through the console's own dialog: nothing is drawn and nothing waits for the pad, the question goes to the system UI and its OK is the confirmation. */

function vaf_native_confirm (question: string): string {
  /* The message box is the only dialog this build has: WebKit's confirm() and jsmaf.confirm() were probed and are not there. */
  try {
    if (typeof jsmaf.alert !== 'function') {
      log('[confirm] no native dialog at all in this build. nothing was asked, nothing started')
      return 'no'
    }

    log('[confirm] asking through alert(): OK starts it, closing the app is the only refusal')

    let callback_ran = false
    /* Two arguments, because that is the one shape this binding was seen to work in; with the text alone the call never came back. */
    const text = question + ' Press OK to cancel. Close Vue app to abort. ' +
      'This dialog WILL NOT abort the execution by itself.'

    jsmaf.alert(text, function () { callback_ran = true })

    log('[confirm] alert() returned' + (callback_ran ? ' (its callback ran)' : ' (callback not called)'))
    return 'yes'
  } catch (e) {
    log('[confirm] alert() threw: ' + (e as Error).message)
    return 'no'
  }
}

/* Offline bootstrap: serve.js.aes without the PSN round-trip and without a save.
 *
 * Ported from VuE-Patch (XxXJoker13XxX), src/location.js. The app assigns
 * jsmaf.location = { ... } as its PSN gate before it asks for the payload
 * manifest; this replaces that object with one whose requiresPsn is false, and
 * loads the boot script from download0 the moment the app sets it. The only I/O
 * is the local file://../download0 mount, so there is no network path and no
 * second origin. Nothing has to be written to the save: the app boots into
 * serve.js.aes with a stock save or with none at all.
 */
(function () {
  var state = { loading: false }

  /* A later assignment cannot turn PSN back on: the app is already being
     started from the local files, and a second answer would only restart it. */
  Object.defineProperty(state, 'requiresPsn', {
    get: function () { return false },
    set: function () { /* ignored on purpose */ },
    enumerable: true,
    configurable: false
  })

  function load () {
    if (state.loading) return
    state.loading = true

    /* include() is the runtime's own loader and the file goes through the same
       path as every other script in the image. It only exists once the runtime
       is up; before that -- the case this file was written for -- the boot
       script is fetched and handed to the runtime's evaluator instead. */
    if (typeof include === 'function') {
      try {
        include('serve.js.aes')
      } catch (e) {
        state.loading = false
        throw e
      }
      return
    }

    var xhr = new jsmaf.XMLHttpRequest()
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return
      xhr.onreadystatechange = null

      if (xhr.status !== 0 && (xhr.status < 200 || xhr.status >= 300)) {
        state.loading = false
        throw new Error('offline Vue loader failed: ' + xhr.status)
      }

      var text = xhr.responseText || xhr.response || ''
      if (typeof jsmaf.eval !== 'function') {
        state.loading = false
        throw new Error('offline Vue loader: this runtime has no evaluator')
      }
      try {
        jsmaf.eval(text)
      } catch (e) {
        state.loading = false
        throw e
      }
    }
    xhr.open('GET', 'file://../download0/serve.js.aes', true)
    xhr.send()
  }

  try {
    Object.defineProperty(jsmaf, 'location', {
      get: function () { return state },
      set: function () { load() },
      enumerable: true,
      configurable: true
    })
  } catch (e) {
    if (typeof log === 'function') log('location.js: jsmaf.location is not patchable: ' + (e && e.message ? e.message : e))
  }
})()

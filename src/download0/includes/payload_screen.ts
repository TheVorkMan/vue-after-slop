/* Payloads screen: the list of /data/payloads, its keys, the autoload mark and starting one; the layout belongs to the theme. */

function vaf_screen_payloads () {
  if (typeof vaf_theme_payloads !== 'function') {
    log('ERROR: the theme has no payload screen (vaf_theme_payloads was not loaded)')
    return
  }

  vaf_ui.init()

  log('Loading payloads...')

  jsmaf.root.children.length = 0

  /* How many rows the theme draws: the list scrolls inside that window and the count is the model's. */
  const VISIBLE = 6

  const view = vaf_theme_payloads({ visible: VISIBLE })

  const names: string[] = []
  let current = 0
  let offset = 0

  /* The one payload marked for autoload, '' for none, read from config.json and written back on every change. */
  let autoload = ''

  const state = {
    rows: [] as Array<{ name: string, active: boolean, marked: boolean }>,
    footer: ''
  }

  function scroll_into_view () {
    if (current < offset) offset = current
    if (current >= offset + VISIBLE) offset = current - VISIBLE + 1
    if (offset < 0) offset = 0
  }

  function render () {
    scroll_into_view()

    state.rows = []
    for (let i = 0; i < VISIBLE; i++) {
      const index = offset + i
      const name = names[index]
      state.rows.push({
        name: name === undefined ? '' : name,
        active: names.length > 0 && index === current,
        marked: name !== undefined && name === autoload
      })
    }

    /* An empty list is not always "no payloads": the folder can be unreadable and the screen says which one it is. */
    if (names.length === 0) {
      const why = payload_list_error()
      state.footer = (why !== '')
        ? why
        : 'nothing in ' + payload_dir() + ' -- copy .elf or .bin payloads there'
    } else {
      state.footer = 'd-pad / stick move    ' + vaf_keys.confirmButton() + ' start    ' +
        vaf_keys.backButton() + ' back    square autoload: ' + (autoload || 'none') +
        '    ' + (current + 1) + '/' + names.length
    }

    try {
      view.render(state)
    } catch (e) {
      log('ERROR: the payload list failed to draw: ' + (e as Error).message)
    }
  }

  function backToMenu () {
    jsmaf.onKeyDown = function () { /* the menu owns the keys now */ }
    log('[payloads] back to the menu')
    vaf_screen_menu()
  }

  /* Square marks one payload at a time for autoload, the same way PayLoader does, and the choice is saved at once. */
  function toggle_autoload () {
    const name = names[current]
    if (!name) return

    autoload = (autoload === name) ? '' : name
    render()
    log('[payloads] autoload: ' + (autoload || 'none'))

    vaf_config.update({ autoload_payload: autoload }, function (ok) {
      if (ok) log('[payloads] autoload saved to config.json')
      else log('[payloads] autoload was not saved -- it holds for this session only')
    })
  }

  /* The payload runs in the loader's process, so Vue has nothing left to do once the file is in and closes after it. */
  function start (name: string) {
    log('[payloads] ' + name + ' selected')

    const started = run_payload(name, true)
    if (!started) {
      log('[payloads] ' + name + ' was not started -- the list is still here')
      render()
    }
  }

  function start_selected () {
    const name = names[current]
    if (!name) return

    if (typeof vaf_native_confirm !== 'function') {
      log('[payloads] the native confirm was not loaded at boot -- starting without asking')
      start(name)
      return
    }

    const answer = vaf_native_confirm('Start ' + name + ' from /data/payloads?')
    if (answer === 'no') {
      log('[payloads] ' + name + ' refused in the native dialog -- staying in the list')
      render()
      return
    }

    log('[payloads] ' + name + ' confirmed by the native dialog -- Vue closes when it is in')
    start(name)
  }

  function list_keys (action: string) {
    if (action === 'down' || action === 'up') {
      if (names.length > 0) {
        const step = (action === 'down') ? 1 : -1
        current = (current + step + names.length) % names.length
      }
      render()
    } else if (action === 'confirm') {
      start_selected()
    } else if (action === 'square') {
      toggle_autoload()
    } else if (action === 'back') {
      backToMenu()
    }
  }

  vaf_keys.install(list_keys)

  render()

  const found = list_payloads()
  for (let i = 0; i < found.length; i++) names.push(found[i]!)
  log('[payloads] ' + names.length + ' payload(s) in ' + payload_dir())

  render()

  /* The saved autoload choice is only known once config.json has been read. */
  vaf_config.read(function (cfg) {
    const stored = cfg.autoload_payload
    if (typeof stored === 'string' && stored.length > 0) autoload = stored
    render()
    log('[payloads] autoload from config.json: ' + (autoload || 'none'))
  })

  log('Payloads ready')
}

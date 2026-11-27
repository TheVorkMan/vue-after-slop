/* The menu: four rows, what each one does, and which one is selected; the layout belongs to the theme. */

function vaf_screen_menu () {
  if (typeof vaf_theme_menu !== 'function') {
    log('ERROR: the theme has no menu (vaf_theme_menu was not loaded)')
    return
  }

  vaf_ui.init()
  /* The helper is a file of its own, so an image rebuilt before it existed still draws a menu. */
  if (typeof vaf_media !== 'undefined') vaf_media.load()

  log('Loading menu...')

  jsmaf.root.children.length = 0

  const items = ['Jailbreak', 'Settings', 'Payloads', 'Exit']
  const view = vaf_theme_menu({ items })
  const state = { current: 0 }

  /* Set by the chain when this process can no longer run it: a leak that failed has spent the apm units it freed. */
  function spent () {
    return typeof jsmaf.chain_failed === 'string' && jsmaf.chain_failed !== ''
  }

  function select () {
    /* The kernel is already open, so there is nothing for a chain to do and no reason to send it through the same boot twice. */
    if (state.current === 0 && jsmaf.kernel_open === true) {
      log('[afterglow] the kernel is already open in this boot -- this console is already jailbroken, no chain will run')
      try { utils.notify('Already Jailbroken!') } catch (e) { /* no UI hook */ }
      return
    }

    if (state.current === 0 && spent()) {
      log('[menu] the chain already failed in this process (' + String(jsmaf.chain_failed) +
        ') -- starting loader.js again cannot help')
      try { utils.notify('Afterglow failed: close the app, the console powers off by itself') } catch (e) { /* no UI hook */ }
      return
    }

    jsmaf.onKeyDown = function () { /* the screen this opens owns the keys now */ }

    /* The picture belongs to the menu; the music is left running. */
    if (typeof vaf_media !== 'undefined') vaf_media.pause_video()

    if (state.current === 0) {
      log('Starting the jailbreak...')

      /* One frame on a screen of its own first: the chain is one synchronous call, so the menu would otherwise stay up with a dead pad. */
      if (typeof jb_begin === 'function') jb_begin()
      jsmaf.onKeyDown = function () { /* the chain screen owns the pad now */ }

      setTimeout(function () {
        try {
          include('loader.js')
        } catch (e) {
          log('ERROR: ' + (e as Error).message)
          if (typeof jb_fail === 'function') jb_fail('the chain threw: ' + (e as Error).message)
          else vaf_screen_menu()
        }
      }, 400)
    } else if (state.current === 1) {
      vaf_screen_settings()
    } else if (state.current === 2) {
      log('Opening payloads...')
      vaf_screen_payloads()
    } else {
      /* The exit helper is a script, not a callable, and include() is dead after a chain: the runtime's own exit is the fallback. */
      try {
        include('includes/kill_vue.js')
      } catch (e) {
        log('[menu] the exit script did not load (' + (e as Error).message + ') -- calling jsmaf.exit()')
        jsmaf.exit()
      }
    }
  }

  function draw () {
    try {
      view.render(state)
    } catch (e) {
      log('ERROR: the menu failed to draw: ' + (e as Error).message)
    }
  }

  vaf_keys.install(function (action) {
    if (action === 'down' || action === 'right') {
      state.current = (state.current + 1) % items.length
      draw()
    } else if (action === 'up' || action === 'left') {
      state.current = (state.current - 1 + items.length) % items.length
      draw()
    } else if (action === 'confirm') {
      select()
    }
  })

  /* How any other screen gives the screen back: a function call, because the runtime refuses to load a file after a chain. */
  jsmaf.menu_restore = vaf_screen_menu

  draw()
  log('Menu ready')
}

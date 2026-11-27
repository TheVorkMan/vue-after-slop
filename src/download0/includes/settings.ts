/* Settings: the rows, the values and the save; the layout belongs to the theme and every row here is read at boot. */

type VafSettingRow = {
  key: string
  label: string
  kind: 'choice' | 'toggle' | 'name'
  choices: string[]
}

function vaf_screen_settings () {
  if (typeof vaf_theme_settings !== 'function') {
    log('ERROR: the theme has no settings screen (vaf_theme_settings was not loaded)')
    return
  }

  vaf_ui.init()

  log('Loading settings...')

  const rows: VafSettingRow[] = [
    { key: 'jb_behavior', label: 'JB Behavior', kind: 'choice', choices: ['Auto', 'Afterglow', 'Lapse'] },
    { key: 'autostart', label: 'Auto Start', kind: 'toggle', choices: [] },
    { key: 'autostart_increase_delay', label: 'Auto-start increase delay', kind: 'toggle', choices: [] },
    { key: 'autoclose', label: 'Auto Close', kind: 'toggle', choices: [] },
    /* One value, not a row of words: the list can be any length and the layout only rewrites the name. */
    { key: 'theme', label: 'Theme', kind: 'name', choices: [] }
  ]

  const cfg = {
    jb_behavior: 0,
    autostart: false,
    autostart_increase_delay: false,
    autoclose: false,
    theme: vaf_theme.name
  }

  jsmaf.root.children.length = 0

  const view = vaf_theme_settings({ rows })

  const state = {
    current: 0,
    rows: [] as Array<{ label: string, value: string, on: boolean, options: string[], selected: number }>,
    help: ''
  }

  let loaded = false

  /* Set once the chosen theme is not the one this boot drew, because a theme is read at boot and only a restart can apply another. */
  let theme_pending = false

  /* What the selected row does, in the words of the run it changes. */
  function help_for () {
    const key = rows[state.current]!.key

    if (key === 'jb_behavior') {
      if (cfg.jb_behavior === 1) return 'Afterglow only -- nothing else is tried, even without a bootstrap.'
      if (cfg.jb_behavior === 2) return 'Lapse only -- forced, and Afterglow is never started.'
      return 'Auto -- afterglow where it has a bootstrap, Lapse on every other firmware.'
    }
    if (key === 'autostart') return 'Run the selected exploit as soon as Vue opens, without the menu.'
    if (key === 'autostart_increase_delay') return 'Wait 1.2 s longer before autostart, so the stop key can be pressed.'
    if (key === 'theme') {
      return 'Look of the menu and the other screens. ' + cfg.theme +
        ' is saved now; leaving Settings restarts the app so it is drawn.'
    }
    return 'Close Vue a few seconds after the payload starts (autoclose_delay).'
  }

  function render () {
    state.rows = []

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!

      if (row.kind === 'choice') {
        state.rows.push({
          label: row.label,
          value: '',
          on: true,
          options: row.choices,
          selected: cfg.jb_behavior
        })
        continue
      }

      if (row.kind === 'name') {
        state.rows.push({ label: row.label, value: cfg.theme, on: true, options: [], selected: 0 })
        continue
      }

      const on = (row.key === 'autostart')
        ? cfg.autostart
        : (row.key === 'autostart_increase_delay' ? cfg.autostart_increase_delay : cfg.autoclose)

      state.rows.push({ label: row.label, value: on ? 'on' : 'off', on, options: [], selected: 0 })
    }

    state.help = help_for()

    try {
      view.render(state)
    } catch (e) {
      log('ERROR: the settings screen failed to draw: ' + (e as Error).message)
    }
  }

  function save (patch: Record<string, unknown>) {
    vaf_config.update(patch, function (ok) {
      log('[settings] ' + (ok
        ? 'saved and verified on disk'
        : 'save did not land -- the value holds for this session only'))
    })
  }

  function cycle () {
    if (!loaded) {
      log('[settings] config not loaded yet, nothing to change')
      return
    }

    const row = rows[state.current]!

    if (row.key === 'jb_behavior') {
      cfg.jb_behavior = (cfg.jb_behavior + 1) % row.choices.length
      log('[settings] jb_behavior = ' + row.choices[cfg.jb_behavior])
      save({ jb_behavior: cfg.jb_behavior })
    } else if (row.key === 'autostart') {
      cfg.autostart = !cfg.autostart
      log('[settings] autostart = ' + cfg.autostart)
      save({ autostart: cfg.autostart })
    } else if (row.key === 'autostart_increase_delay') {
      cfg.autostart_increase_delay = !cfg.autostart_increase_delay
      log('[settings] autostart_increase_delay = ' + cfg.autostart_increase_delay)
      save({ autostart_increase_delay: cfg.autostart_increase_delay })
    } else if (row.key === 'autoclose') {
      cfg.autoclose = !cfg.autoclose
      log('[settings] autoclose = ' + cfg.autoclose)
      save({ autoclose: cfg.autoclose })
    } else {
      const list = vaf_theme.available
      const at = list.indexOf(cfg.theme)
      cfg.theme = list[(at + 1) % list.length]!
      theme_pending = cfg.theme !== vaf_theme.name
      log('[settings] theme = ' + cfg.theme + (theme_pending ? ' -- the app restarts when you leave' : ' -- already the one this boot drew'))
      save({ theme: cfg.theme })
    }

    render()
  }

  /* debugging.restart() is the runtime's own reload; a build without it can only close, which needs Vue opened again. */
  function restart () {
    const debug = (typeof debugging === 'undefined') ? undefined : debugging

    if (debug && typeof debug.restart === 'function') {
      log('[settings] restarting so theme ' + cfg.theme + ' applies')
      debug.restart()
      return
    }

    log('[settings] debugging.restart() is not in this build -- closing Vue instead, open it again to see theme ' + cfg.theme)
    jsmaf.exit()
  }

  function backToMenu () {
    if (theme_pending) {
      jsmaf.onKeyDown = function () { /* the restart owns the app now */ }
      restart()
      return
    }

    jsmaf.onKeyDown = function () { /* the menu owns the keys now */ }
    log('[settings] back to the menu')
    vaf_screen_menu()
  }

  function load () {
    if (typeof vaf_fs === 'undefined') {
      loaded = true
      render()
      return
    }

    vaf_config.read(function (stored) {
      if (typeof stored.jb_behavior === 'number') {
        const behavior = Math.floor(stored.jb_behavior)
        cfg.jb_behavior = (behavior >= 0 && behavior < rows[0]!.choices.length) ? behavior : 0
      }
      if (typeof stored.autostart === 'boolean') cfg.autostart = stored.autostart
      if (typeof stored.autostart_increase_delay === 'boolean') cfg.autostart_increase_delay = stored.autostart_increase_delay
      if (typeof stored.autoclose === 'boolean') cfg.autoclose = stored.autoclose

      if (typeof stored.theme === 'string') {
        if (vaf_theme.available.indexOf(stored.theme) >= 0) cfg.theme = stored.theme
        else log('[settings] config.json asks for theme ' + stored.theme + ', which this image does not have')
      }

      loaded = true
      render()
    })
  }

  vaf_keys.install(function (action) {
    if (action === 'down' || action === 'right') {
      state.current = (state.current + 1) % rows.length
      render()
    } else if (action === 'up' || action === 'left') {
      state.current = (state.current - 1 + rows.length) % rows.length
      render()
    } else if (action === 'confirm') {
      cycle()
    } else if (action === 'back') {
      backToMenu()
    }
  })

  render()
  load()
  log('Settings ready')
}

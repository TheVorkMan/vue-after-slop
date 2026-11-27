/* Default theme: the settings screen, five rows of one shape and a help line under them. */
function vaf_theme_settings (ctx: {
  rows: Array<{ key: string, label: string, kind: string, choices: string[] }>
}) {
  jsmaf.root.children.push(vaf_ui.background())

  jsmaf.root.children.push(vaf_ui.text(140, 84, 'S E T T I N G S', 'uiTitle'))

  const rows = ctx.rows

  const ROW_X = 140
  const ROW_Y = 288
  const ROW_STEP = 104
  const PANEL_W = 900
  const PANEL_H = 84

  const panels: Image[] = []
  const bars: Image[] = []
  const labels: jsmaf.Text[] = []
  const values: Array<jsmaf.Text | undefined> = []
  const options: Array<jsmaf.Text[] | undefined> = []

  /* Three columns exist for the one row that draws words at all; every other row is a value on the right, however many options it carries. */
  const OPTION_X = [640, 780, 945]
  const OPTION_W = [58, 132, 72]

  let underline: Image | null = null

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!
    const y = ROW_Y + i * ROW_STEP

    const panel = vaf_ui.panel(ROW_X, y, PANEL_W, PANEL_H)
    jsmaf.root.children.push(panel)
    panels.push(panel)

    const bar = vaf_ui.bar(ROW_X, y, 5, PANEL_H, 0.18)
    jsmaf.root.children.push(bar)
    bars.push(bar)

    const label = vaf_ui.text(ROW_X + 46, y + 26, row.label, 'uiItem')
    jsmaf.root.children.push(label)
    labels.push(label)

    if (row.kind === 'choice' && row.choices.length > 0) {
      const words: jsmaf.Text[] = []
      for (let j = 0; j < row.choices.length && j < OPTION_X.length; j++) {
        const option = vaf_ui.text(OPTION_X[j]!, y + 26, row.choices[j]!, 'uiHint')
        jsmaf.root.children.push(option)
        words.push(option)
      }
      options.push(words)
      values.push(undefined)

      if (underline === null) {
        underline = vaf_ui.bar(OPTION_X[0]!, y + 62, OPTION_W[0]!, 3, 1)
        jsmaf.root.children.push(underline)
      }
    } else {
      options.push(undefined)
      const value = vaf_ui.text(900, y + 26, '', 'uiValueOff')
      jsmaf.root.children.push(value)
      values.push(value)
    }
  }

  /* One line under the list: what the highlighted row and its value do. */
  const help = vaf_ui.text(140, 830, '', 'uiHelp')
  jsmaf.root.children.push(help)

  return {
    render: function (state: {
      current: number
      rows: Array<{ label: string, value: string, on: boolean, options: string[], selected: number }>
      help: string
    }) {
      for (let i = 0; i < panels.length; i++) {
        const active = i === state.current

        panels[i]!.alpha = active ? vaf_ui.ACTIVE_ALPHA : vaf_ui.PANEL_ALPHA
        bars[i]!.alpha = active ? 0.95 : 0.18

        const label = labels[i]!
        label.style = active ? 'uiItemOn' : 'uiItem'
        label.scaleX = active ? vaf_ui.ROW_SCALE : 1
        label.scaleY = active ? vaf_ui.ROW_SCALE : 1

        const value = values[i]
        if (value) {
          const row = state.rows[i]!
          value.text = row.value
          value.style = row.on ? 'uiValue' : 'uiValueOff'
        }

        const words = options[i]
        if (words) {
          const selected = state.rows[i]!.selected
          for (let j = 0; j < words.length; j++) {
            words[j]!.style = (j === selected) ? 'uiValue' : 'uiHint'
          }
        }
      }

      /* The underline follows the selected word of the first row that has any, and its width comes from the same table. */
      let choiceRow = -1
      for (let i = 0; i < state.rows.length; i++) {
        if (state.rows[i]!.options.length > 0) { choiceRow = i; break }
      }

      if (underline && choiceRow >= 0) {
        const selected = state.rows[choiceRow]!.selected
        underline.y = ROW_Y + choiceRow * ROW_STEP + 62
        underline.x = OPTION_X[selected]!
        underline.scaleX = OPTION_W[selected]! / OPTION_W[0]!
      }

      help.text = state.help
    }
  }
}

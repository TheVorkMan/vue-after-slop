/* Default theme: the payload list, six scrolling rows with a green mark on the autoload one and a footer. */
function vaf_theme_payloads (ctx: { visible: number }) {
  jsmaf.root.children.push(vaf_ui.background())
  jsmaf.root.children.push(vaf_ui.text(140, 84, 'P A Y L O A D S', 'uiTitle'))
  jsmaf.root.children.push(vaf_ui.text(142, 152, 'from /data/payloads  --  .elf or .bin', 'uiHint'))

  const VISIBLE = ctx.visible
  const ROW_X = 140
  const ROW_Y = 280
  const ROW_STEP = 92
  const PANEL_W = 820
  const PANEL_H = 76

  const panels: Image[] = []
  const bars: Image[] = []
  const labels: jsmaf.Text[] = []

  for (let i = 0; i < VISIBLE; i++) {
    const y = ROW_Y + i * ROW_STEP

    const panel = vaf_ui.panel(ROW_X, y, PANEL_W, PANEL_H)
    jsmaf.root.children.push(panel)
    panels.push(panel)

    const bar = vaf_ui.bar(ROW_X, y, 5, PANEL_H, 0.18)
    jsmaf.root.children.push(bar)
    bars.push(bar)

    const label = vaf_ui.text(ROW_X + 40, y + 24, '', 'uiItem')
    jsmaf.root.children.push(label)
    labels.push(label)
  }

  const footer = vaf_ui.text(140, 940, '', 'uiHint')
  jsmaf.root.children.push(footer)

  return {
    render: function (state: {
      rows: Array<{ name: string, active: boolean, marked: boolean }>
      footer: string
    }) {
      for (let i = 0; i < VISIBLE; i++) {
        const row = state.rows[i]
        const name = row ? row.name : ''
        const active = row !== undefined && row.active
        const marked = row !== undefined && row.marked

        panels[i]!.alpha = active ? vaf_ui.ACTIVE_ALPHA : (name ? 0.35 : 0.15)
        bars[i]!.alpha = active ? 0.95 : (marked ? 0.75 : (name ? 0.18 : 0.05))

        const label = labels[i]!
        label.text = name ? ((marked ? '> ' : '  ') + name) : ''
        label.style = active ? 'uiItemOn' : (marked ? 'uiValue' : 'uiItem')
        label.scaleX = active ? vaf_ui.ROW_SCALE : 1
        label.scaleY = active ? vaf_ui.ROW_SCALE : 1
      }

      footer.text = state.footer
    }
  }
}

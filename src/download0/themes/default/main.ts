/* Default theme: the menu, a glass row per item with an accent bar, drawn once and moved by render(state). */
function vaf_theme_menu (ctx: { items: string[] }) {
  /* A theme.json with a video takes the background; the picture is the fallback, and an image without the media helper keeps the picture too. */
  const video = (typeof vaf_media === 'undefined') ? false : vaf_media.attach_video()
  if (!video) jsmaf.root.children.push(vaf_ui.background())

  jsmaf.root.children.push(vaf_ui.text(140, 84, 'V U E   A F T E R   F R E E', 'uiTitle'))
  jsmaf.root.children.push(vaf_ui.text(142, 152, 'so sloooopy', 'uiHint'))

  const items = ctx.items

  const ROW_X = 140
  const ROW_Y = 320
  const ROW_STEP = 118
  const PANEL_W = 780
  const PANEL_H = 92

  const panels: Image[] = []
  const bars: Image[] = []
  const labels: jsmaf.Text[] = []

  for (let i = 0; i < items.length; i++) {
    const y = ROW_Y + i * ROW_STEP

    const panel = vaf_ui.panel(ROW_X, y, PANEL_W, PANEL_H)
    jsmaf.root.children.push(panel)
    panels.push(panel)

    const bar = vaf_ui.bar(ROW_X, y, 5, PANEL_H, 0.18)
    jsmaf.root.children.push(bar)
    bars.push(bar)

    const label = vaf_ui.text(ROW_X + 46, y + 28, '  ' + items[i]!, 'uiItem')
    jsmaf.root.children.push(label)
    labels.push(label)
  }

  return {
    render: function (state: { current: number }) {
      for (let i = 0; i < labels.length; i++) {
        const active = i === state.current

        panels[i]!.alpha = active ? vaf_ui.ACTIVE_ALPHA : vaf_ui.PANEL_ALPHA
        bars[i]!.alpha = active ? 0.95 : 0.18

        const label = labels[i]!
        label.style = active ? 'uiItemOn' : 'uiItem'
        label.scaleX = active ? vaf_ui.ROW_SCALE : 1
        label.scaleY = active ? vaf_ui.ROW_SCALE : 1
      }
    }
  }
}

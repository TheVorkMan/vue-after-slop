/* Theme kit for the screens: a button is an Image panel with a plain Text label on top, because Image is the only element with real width, height and alpha. */
var vaf_ui = {
  W: 1920,
  H: 1080,

  PANEL_ALPHA: 0.55,
  ACTIVE_ALPHA: 0.75,
  ROW_SCALE: 1.03,

  PANEL_URL: '',
  BG_URL: '',
  ACCENT_URL: '',

  /* Style objects are held for the life of the app: a Text keeps only the name of its style, so a style nobody references can be collected and the name then resolves to black text. */
  styles: [] as Style[],

  /* Called by every screen before it draws: creating a name that already exists throws here, which means the existing style is used and nothing is replaced. */
  init: function () {
    vaf_ui.PANEL_URL = vaf_theme.url('panel.png')
    vaf_ui.BG_URL = vaf_theme.url('multiview_bg.png')
    vaf_ui.ACCENT_URL = vaf_theme.url('accent.png')

    vaf_ui.define('uiTitle', '#cfd8dc', 40)
    vaf_ui.define('uiItem', '#9aa4ad', 30)
    vaf_ui.define('uiItemOn', '#ffffff', 34)
    vaf_ui.define('uiValue', '#6BCF7F', 26)
    vaf_ui.define('uiValueOff', '#6b757d', 26)
    vaf_ui.define('uiHint', '#5a646b', 22)
    vaf_ui.define('uiHelp', '#8c979e', 24)
    vaf_ui.define('uiWarn', '#ff7b72', 26)
  },

  define: function (name: string, color: string, size: number) {
    try {
      vaf_ui.styles.push(new Style({ name, color, size }))
    } catch (e) { /* already defined in this boot -- the existing one is used */ }
  },

  background: function () {
    const node = new Image({
      url: vaf_ui.BG_URL,
      x: 0,
      y: 0,
      width: vaf_ui.W,
      height: vaf_ui.H,
      visible: true
    })
    return node
  },

  panel: function (x: number, y: number, width: number, height: number, alpha?: number) {
    const node = new Image({
      url: vaf_ui.PANEL_URL,
      x,
      y,
      width,
      height,
      visible: true
    })
    node.alpha = (typeof alpha === 'number') ? alpha : vaf_ui.PANEL_ALPHA
    return node
  },

  bar: function (x: number, y: number, width: number, height: number, alpha?: number) {
    const node = new Image({
      url: vaf_ui.ACCENT_URL,
      x,
      y,
      width,
      height,
      visible: true
    })
    node.alpha = (typeof alpha === 'number') ? alpha : 1
    return node
  },

  text: function (x: number, y: number, value: string, style: string) {
    const node = new jsmaf.Text()
    node.text = value
    node.x = x
    node.y = y
    node.style = style
    return node
  }
}

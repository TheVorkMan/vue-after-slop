/* The screen that is up while a chain runs: the chain is one synchronous call, so anything drawn after it starts is never seen. */

const JB_HINT_SIZE = 52
/* Bottom-left, ~3.6% in from both edges, because a TV in overscan crops the outer 5% of the picture. */
const JB_CLOCK_X = 70
const JB_CLOCK_Y = 980

let jb_started_at = 0
let jb_interval_id = -1
let jb_last_frame = 0
let jb_nodes: Array<Image | jsmaf.Text> = []
let jb_texts: Array<{ node: jsmaf.Text, style: string }> = []
let jb_clock_node: jsmaf.Text | null = null

/* Held for the life of the app: a Text keeps only the name of its style, and a collected Style leaves the line black. */
const jb_styles: Style[] = []

function jb_style (name: string, color: string, size: number) {
  try {
    jb_styles.push(new Style({ name, color, size }))
  } catch (e) { /* already defined in this boot */ }
}

function jb_ready () {
  jb_style('jbTitle', '#e8eef1', 54)
  jb_style('jbLine', '#b6c0c7', 30)
  jb_style('jbHint', '#6BCF7F', JB_HINT_SIZE)
  jb_style('jbNote', '#8c979e', 26)
  jb_style('jbClock', '#6BCF7F', 30)
}

function jb_clear () {
  jb_nodes = []
  jb_texts = []
  jb_clock_node = null
  jsmaf.root.children.length = 0
}

function jb_push (node: Image | jsmaf.Text) {
  jsmaf.root.children.push(node)
  jb_nodes.push(node)
  return node
}

/* The style name is the only colour channel known to work here: writing Text.color as well turned these lines black on hardware. */
function jb_text (x: number, y: number, style: string, value: string) {
  const node = new jsmaf.Text()
  node.x = x
  node.y = y
  node.style = style
  node.text = value
  jsmaf.root.children.push(node)
  jb_nodes.push(node)
  jb_texts.push({ node, style })
  return node
}

/* Text has no width and no alignment, so a centred line is measured from its glyph count and the font size. */
function jb_text_centered (size: number, style: string, value: string) {
  const width = value.length * size * 0.52
  const x = Math.round((1920 - width) / 2)
  const y = Math.round((1080 - size) / 2)
  return jb_text(x, y, style, value)
}

function jb_restyle () {
  for (let i = 0; i < jb_texts.length; i++) {
    jb_texts[i]!.node.style = jb_texts[i]!.style
  }
}

function jb_picture (file: string) {
  const picture = new Image({
    url: vaf_theme.url(file),
    x: 0,
    y: 0,
    width: 1920,
    height: 1080,
    visible: true
  })
  return jb_push(picture)
}

function jb_tick () {
  if (!jb_clock_node) return
  const ms = jb_started_at > 0 ? (Date.now() - jb_started_at) : 0
  jb_clock_node.text = ms + ' ms'
}

function jb_frame () {
  jb_last_frame = Date.now()
  jb_tick()
}

/* Only for a build that never calls onEnterFrame: with no frame for half a second the counter is written from here. */
function jb_watchdog () {
  if (Date.now() - jb_last_frame > 500) jb_frame()
}

function jb_start_clock () {
  jb_last_frame = Date.now()
  try { jsmaf.onEnterFrame = jb_frame } catch (e) { log('[jb] no frame hook: ' + (e as Error).message) }
  if (jb_interval_id < 0) jb_interval_id = jsmaf.setInterval(jb_watchdog, 500)
}

/* Draw the progress screen; the pad is taken away on purpose unless the caller offers a way out. */
function jb_begin (hint?: string, on_key?: (keyCode: number) => void) {
  jb_ready()

  jb_started_at = Date.now()
  jsmaf.jb_screen = true

  jsmaf.onKeyDown = function (keyCode: number) {
    if (on_key) on_key(keyCode)
  }

  jb_clear()

  if (hint) jb_text_centered(JB_HINT_SIZE, 'jbHint', hint)

  jb_clock_node = jb_text(JB_CLOCK_X, JB_CLOCK_Y, 'jbClock', '0 ms')
  jb_start_clock()

  log('[jb] progress screen up' + (hint ? ': ' + hint : ' (nothing to press)'))
}

/* Say what is running now: the screen carries one line and one counter, the log carries the words. */
function jb_status (label: string) {
  log('[jb] ' + label)
}

/* The chain itself is about to start: the counter counts from here, not from the moment the screen went up. */
function jb_mark () {
  jb_started_at = Date.now()
  jb_tick()
}

function jb_end () {
  if (jb_interval_id >= 0) {
    jsmaf.clearInterval(jb_interval_id)
    jb_interval_id = -1
  }
  try { jsmaf.onEnterFrame = null } catch (e) { /* nothing to release */ }
  jb_tick()
  jb_restyle()
  if (jb_texts.length > 0) log('[jb] restyled ' + jb_texts.length + ' lines after the chain')
  jsmaf.jb_screen = false
}

function jb_back () {
  if (typeof jsmaf.menu_restore === 'function') {
    try {
      jsmaf.menu_restore()
      return
    } catch (e) {
      log('[jb] the menu did not come back: ' + (e as Error).message)
    }
  }
  log('[jb] no screen published a way back')
}

/* The chain failed: the theme's failure picture, the reason on a panel over it, and one way out. */
function jb_fail (reason: string) {
  const elapsed = jb_started_at > 0 ? (Date.now() - jb_started_at) : 0

  jb_end()
  jb_clear()
  jb_ready()

  jb_picture('bg-fail.jpg')

  const panel = new Image({
    url: vaf_theme.url('panel.png'),
    x: 60,
    y: 60,
    width: 1340,
    height: 300,
    visible: true
  })
  panel.alpha = 0.7
  jb_push(panel)

  jb_text(100, 100, 'jbTitle', 'J A I L B R E A K   F A I L E D')
  jb_text(100, 190, 'jbLine', reason)
  jb_text(100, 250, 'jbLine', 'after ' + elapsed + ' ms')
  jb_text(100, 990, 'jbLine', 'press ' + (jsmaf.circleIsAdvanceButton ? 'O' : 'X') + ' - back to the menu')

  if (typeof vaf_keys !== 'undefined') {
    vaf_keys.install(function (action: string) {
      if (action === 'confirm' || action === 'back') jb_back()
    })
  } else {
    jsmaf.onKeyDown = function (keyCode: number) {
      if (keyCode === 13 || keyCode === 14 || keyCode === 3) jb_back()
    }
  }

  log('[jb] failed after ' + elapsed + ' ms: ' + reason)
}

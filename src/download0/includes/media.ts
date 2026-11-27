/* A theme may carry its own video and music: themes/<name>/theme.json names one file of each, and the menu is what plays them; a build without Video or AudioClip logs once and stays silent. */

var vaf_media = {
  /* Empty means the theme asked for nothing, which is the usual case. */
  video_file: '',
  audio_file: '',

  read: false,
  video: null as Video | null,
  audio: null as jsmaf.AudioClip | null,
  video_failed: false,
  audio_failed: false,

  /* theme.json is the only way a theme can name a file no screen asks for by name; a missing or broken file leaves both silent. */
  load: function () {
    if (vaf_media.read) return
    vaf_media.read = true

    if (typeof vaf_fs === 'undefined') {
      log('[media] the file helpers are not loaded -- no theme video, no theme music')
      return
    }

    vaf_fs.read(vaf_theme.dir + '/theme.json', function (err, data) {
      if (err || typeof data !== 'string') {
        log('[media] ' + vaf_theme.dir + '/theme.json is not there -- no video, no music')
        return
      }

      let parsed: { video?: unknown, audio?: unknown } | null = null
      try {
        parsed = JSON.parse(data) as { video?: unknown, audio?: unknown }
      } catch (e) {
        log('[media] theme.json is not valid JSON (' + (e as Error).message + ') -- no video, no music')
        return
      }
      if (!parsed) return

      /* A name with a slash in it would leave the theme folder, so it is dropped like any other unusable value. */
      if (typeof parsed.video === 'string' && parsed.video !== '' && parsed.video.indexOf('/') < 0) vaf_media.video_file = parsed.video
      if (typeof parsed.audio === 'string' && parsed.audio !== '' && parsed.audio.indexOf('/') < 0) vaf_media.audio_file = parsed.audio

      log('[media] theme ' + vaf_theme.name + ': video ' + (vaf_media.video_file || 'none') + ', music ' + (vaf_media.audio_file || 'none'))

      vaf_media.music()
    })
  },

  /* Music belongs to the session, not to the menu: it starts with the menu and keeps playing on the screens opened from it. */
  music: function () {
    if (vaf_media.audio_file === '' || vaf_media.audio !== null || vaf_media.audio_failed) return

    try {
      const clip = new jsmaf.AudioClip()
      clip.volume = 0.5
      clip.open(vaf_theme.url(vaf_media.audio_file))
      vaf_media.audio = clip
      log('[media] music: ' + vaf_media.audio_file)
    } catch (e) {
      vaf_media.audio_failed = true
      log('[media] AudioClip is not in this build (' + (e as Error).message + ') -- the theme plays no music')
    }
  },

  /* True when the video took the background, so a theme draws its own picture only when it did not. */
  attach_video: function () {
    if (vaf_media.video_file === '' || vaf_media.video_failed) return false

    try {
      const node = new Video({
        x: 0,
        y: 0,
        width: 1920,
        height: 1080,
        visible: true,
        autoplay: true
      })
      node.onerror = function (err: string) { log('[media] the theme video failed: ' + err) }

      /* Pushed before whatever the screen draws next, so the rows sit on top of it. */
      jsmaf.root.children.push(node)
      node.open(vaf_theme.url(vaf_media.video_file))
      vaf_media.video = node
      log('[media] video background: ' + vaf_media.video_file)
      return true
    } catch (e) {
      vaf_media.video_failed = true
      log('[media] Video is not in this build (' + (e as Error).message + ') -- the theme has no video background')
      return false
    }
  },

  /* Leaving the menu stops the picture; the screen that opens draws its own, and the menu starts the video again. */
  pause_video: function () {
    if (vaf_media.video === null) return

    try {
      vaf_media.video.close()
    } catch (e) { /* the node went away with the screen */ }

    vaf_media.video = null
    log('[media] video paused')
  }
}

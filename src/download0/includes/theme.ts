/* A theme is one folder under themes/ with three layout files and the pictures they draw; the behaviour lives in includes/* and is the same in every theme. */
var vaf_theme = {
  DEFAULT: 'default',
  name: 'default',
  dir: 'themes/default',

  /* Filled by discover(); the default is always in it. */
  available: ['default'] as string[],

  /* Every picture a theme draws is addressed through this, so a theme is a folder and not a set of paths scattered through the screens. */
  url: function (file: string) {
    return 'file:///../download0/' + vaf_theme.dir + '/' + file
  },

  /* themes/index.json lists the folders, because the runtime has no readdir; tools/build.sh writes it from the folders it stages, and a missing or broken file leaves the image with its one default theme. */
  discover: function (done: (names: string[]) => void) {
    const fallback = function (why: string) {
      log('[theme] ' + why + ' -- only ' + vaf_theme.DEFAULT + ' is available')
      vaf_theme.available = [vaf_theme.DEFAULT]
      done(vaf_theme.available)
    }

    if (typeof vaf_fs === 'undefined') {
      fallback('the file helpers are not loaded')
      return
    }

    vaf_fs.read('themes/index.json', function (err, data) {
      if (err || typeof data !== 'string') {
        fallback('themes/index.json is not there')
        return
      }

      let parsed: unknown = null
      try {
        parsed = JSON.parse(data)
      } catch (e) {
        fallback('themes/index.json is not valid JSON (' + (e as Error).message + ')')
        return
      }

      const names: string[] = []
      if (Array.isArray(parsed)) {
        for (let i = 0; i < parsed.length; i++) {
          const name: unknown = parsed[i]
          if (typeof name !== 'string' || name === '' || name.indexOf('/') >= 0) continue
          if (names.indexOf(name) < 0) names.push(name)
        }
      }

      if (names.length === 0) {
        fallback('themes/index.json lists nothing')
        return
      }
      if (names.indexOf(vaf_theme.DEFAULT) < 0) names.unshift(vaf_theme.DEFAULT)

      vaf_theme.available = names
      log('[theme] available: ' + names.join(', '))
      done(names)
    })
  },

  /* Points the screens at one folder; an unknown name keeps the default instead of loading a folder this image does not have. */
  apply: function (name: unknown) {
    let chosen = vaf_theme.DEFAULT
    if (typeof name === 'string' && vaf_theme.available.indexOf(name) >= 0) chosen = name

    vaf_theme.name = chosen
    vaf_theme.dir = 'themes/' + chosen
    return chosen
  }
}

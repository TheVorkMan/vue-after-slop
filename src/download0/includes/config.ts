/* config.json read and written in one place, with the write verified on disk: the file handler answers success for a POST it dropped and can create a file it cannot overwrite. */
var vaf_config = {
  path: 'config.json',

  read: function (done: (cfg: Record<string, unknown>) => void) {
    if (typeof vaf_fs === 'undefined') {
      done({})
      return
    }

    vaf_fs.read(vaf_config.path, function (err, data) {
      if (err || typeof data !== 'string') {
        done({})
        return
      }

      try {
        const parsed = JSON.parse(data) || {}
        const cfg = parsed.config
        done((cfg && typeof cfg === 'object') ? cfg as Record<string, unknown> : {})
      } catch (e) {
        log('[config] config.json is not valid JSON: ' + (e as Error).message)
        done({})
      }
    })
  },

  /* Merge a patch into the file and verify it: a changed-text check, then delete and write again when the handler created the file but could not overwrite it. */
  update: function (patch: Record<string, unknown>, done: (ok: boolean) => void) {
    if (typeof vaf_fs === 'undefined') {
      done(false)
      return
    }

    vaf_config.read(function (cfg) {
      const content = JSON.stringify({ config: Object.assign({}, cfg, patch) }, null, 2)
      const expected = content.trim()

      const verify = function (file: string, next: (ok: boolean) => void) {
        vaf_fs.read(file, function (err, data) {
          next(!err && typeof data === 'string' && data.trim() === expected)
        })
      }

      vaf_fs.write(vaf_config.path, content, function (err) {
        if (err) {
          log('[config] write failed: ' + err.message)
          done(false)
          return
        }

        verify(vaf_config.path, function (ok) {
          if (ok) {
            done(true)
            return
          }

          log('[config] config.json did not change -- replacing it')
          vaf_fs.remove(vaf_config.path, function (removeErr) {
            if (removeErr) {
              log('[config] config.json cannot be replaced: ' + removeErr.message)
              done(false)
              return
            }

            vaf_fs.write(vaf_config.path, content, function (err2) {
              if (err2) {
                log('[config] rewrite after delete failed: ' + err2.message)
                done(false)
                return
              }
              verify(vaf_config.path, function (ok2) {
                if (!ok2) log('[config] config.json still does not read back')
                done(ok2)
              })
            })
          })
        })
      })
    })
  }
}

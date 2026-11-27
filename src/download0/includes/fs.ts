/* File access for the screens and for serve.js: the image answers to three URLs, and a POST the handler rejects answers status 0, which looks like success. */
var vaf_fs = {
  FORMS: ['file:///../download0/', 'file://../download0/', 'file:///download0/'],

  write: function (filename: string, content: string, callback: (error: Error | null, url?: string) => void) {
    const forms = vaf_fs.FORMS
    let index = 0

    const attempt = function () {
      const url = forms[index]! + filename
      index++
      const xhr = new jsmaf.XMLHttpRequest()
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return
        if (xhr.status === 0 || xhr.status === 200) { callback(null, url); return }
        if (index < forms.length) attempt()
        else callback(new Error('HTTP ' + xhr.status + ' on ' + url))
      }
      xhr.open('POST', url, true)
      xhr.send(content)
    }

    attempt()
  },

  read: function (filename: string, callback: (error: Error | null, data?: string) => void) {
    const xhr = new jsmaf.XMLHttpRequest()
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return
      callback(xhr.status === 0 || xhr.status === 200 ? null : new Error('HTTP ' + xhr.status), xhr.responseText)
    }
    xhr.open('GET', 'file://../download0/' + filename, true)
    xhr.send()
  },

  remove: function (filename: string, callback: (error: Error | null) => void) {
    const xhr = new jsmaf.XMLHttpRequest()
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return
      callback(xhr.status === 0 || xhr.status === 200 ? null : new Error('HTTP ' + xhr.status))
    }
    xhr.open('DELETE', 'file://../download0/' + filename, true)
    xhr.send()
  }
}

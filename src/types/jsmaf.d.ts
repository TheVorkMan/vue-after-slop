declare namespace jsmaf {
  declare class Text {
    x: number
    y: number
    background: string
    url: string
    text: string
    color: string
    alpha: number
    style: string
    scaleX: number
    scaleY: number

    constructor (options?: {
      x?: number
      y?: number
      width?: number
      height?: number
      text?: string
      color?: string
      background?: string
      fontSize?: number
      style?: string
    })
  }

  declare class WebSocketServer {
    port: number
    onmessage: (clientID: number, data: string) => void

    constructor ()
    broadcast (data: string): void
  }

  declare class AudioClip {
    volume: number

    constructor ()
    open (url: string): void
    stop (): void
    close (): void
  }

  declare class XMLHttpRequest {
    readyState: number
    status: number
    responseText: string
    onreadystatechange: () => void

    constructor ()
    open (method: string, url: string, async: boolean): void
    send (data?: string): void
  }

  declare type Element = Text | Image | Video

  declare namespace root {
    declare const children: Element[]
  }

  declare function eval (code: string): unknown

  declare var gc: unknown

  declare var locale: string

  declare function clearInterval (intervalID: number): void
  declare function setInterval (handler: () => void, timeout: number): number

  declare function exit (): void

  declare var onEnterFrame: (() => void) | null
  declare var onKeyDown: ((keyCode: number) => void) | null

  declare var remotePlay: boolean

  declare function openWebBrowser (url: string): void

  declare var lapse_fatal: string | null

  declare var alert: (...args: unknown[]) => unknown
  declare var kernel_open: boolean
  declare var menu_restore: (() => void) | undefined
  declare var bl_load_from_file: ((path: string, skip_autoclose?: boolean) => boolean) | undefined
  declare var chain_failed: string | undefined
  declare var chain_failed_spent: boolean | undefined
  declare var autoload_prompted: boolean | undefined
  declare var jb_screen: boolean
  declare var circleIsAdvanceButton: boolean
  declare var loader_has_run: boolean
  declare var afterglow: { dump?: (bytes?: number) => number } | undefined
  declare var afterglow_root: boolean | undefined
  declare var kernel_dump: (bytes?: number) => number
  declare var afterglow_dump: (bytes?: number) => number
  declare var success_left: boolean | undefined
}

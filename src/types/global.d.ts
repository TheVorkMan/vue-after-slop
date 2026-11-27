type TypedArray = Uint8Array | Uint16Array | Uint32Array | Int8Array | Int16Array | Int32Array | Float32Array | Float64Array

declare function log (message: string): void
declare function debug (message: string): void
declare function include (path: string): void

declare var u32_structs: Uint32Array[]
declare var spray_size: 0x100
declare var marked_arr_offset: number
declare var corrupted_arr_idx: number
declare var marker: import('download0/types').BigInt
declare var indexing_header: import('download0/types').BigInt

declare var master: Uint32Array, slave: DataView, master_addr: import('download0/types').BigInt, slave_addr: import('download0/types').BigInt, slave_buf_addr: import('download0/types').BigInt

declare var leak_obj: Record<string, unknown>, leak_obj_addr: import('download0/types').BigInt

declare var native_executable: import('download0/types').BigInt
declare var scope: import('download0/types').BigInt

declare var debugging: {
  info: {
    memory: {
      available: number
      available_dmem: number
      available_libc: number
    }
  }
  restart?: () => void
} | undefined

declare var is_jailbroken: boolean

declare var CONFIG: {
  autostart?: boolean;
  autostart_increase_delay?: boolean;
  autoload_payload?: string;
  autoclose?: boolean;
  autoclose_delay?: number;
  afterglow_dump?: boolean;
  jb_behavior?: number;
  theme?: string;
} | undefined

declare var vaf_fs: {
  FORMS: string[]
  read: (filename: string, callback: (error: Error | null, data?: string) => void) => void
  write: (filename: string, content: string, callback: (error: Error | null, url?: string) => void) => void
  remove: (filename: string, callback: (error: Error | null) => void) => void
}

declare function vaf_native_confirm (question: string): string


declare var kernel_offset: (typeof import('download0/kernel').ps4_kernel_offset_list[keyof typeof import('download0/kernel').ps4_kernel_offset_list]) & {
  PROC_FD?: number,
  PROC_PID?: number,
  PROC_VM_SPACE?: number,
  PROC_UCRED?: number,
  PROC_COMM?: number,
  PROC_SYSENT?: number,
  FILEDESC_OFILES?: number,
  SIZEOF_OFILES?: number,
  VMSPACE_VM_PMAP?: number,
  PMAP_CR3?: number,
  SO_PCB?: number,
  INPCB_PKTOPTS?: number,
  IP6PO_TCLASS?: number,
  IP6PO_RTHDR?: number,
} | null

declare class Image {
  url: string
  alpha: number
  x: number
  y: number
  width: number
  height: number
  visible: boolean
  borderColor: string
  borderWidth: number
  background: string
  color: string
  scaleX: number
  scaleY: number

  constructor (options: {
    url: string
    x: number
    y: number
    width: number
    height: number
    visible?: boolean
  })
}

declare class Style {
  constructor (options: {
    name: string
    color: string
    size: number
  })
}

declare class Video {
  duration: number
  visible: boolean
  elapsed: number

  onOpen: () => void
  onerror: (err: string) => void
  onstatechange: (state: string) => void

  constructor (options: {
    x: number
    y: number
    width: number
    height: number
    visible: boolean
    autoplay: boolean
  })
  play (): void
  open (url: string): void
  close (): void
}

declare var bg_success: Image
declare var bg_fail: Image
declare var success_hint: jsmaf.Text

declare function alert (message: string): void

/* The syscall bridge and its BigInt, defined by types.js as globals for every later script. */
declare var utils: typeof import('download0/types').utils

/* The payload module is a script too: its globals are what the screens call. */
declare function setTimeout (handler: () => void, ms: number): number

declare function clearTimeout (timer: number): void

declare function payload_dir (): string
declare function payload_list_error (): string
declare function list_payloads (): string[]
declare function run_payload (name: string, close_after?: boolean): boolean

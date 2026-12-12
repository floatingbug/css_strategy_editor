import { io } from 'socket.io-client'
import type { AppSocket } from './SocketEvent'

export interface SocketConnectionOptions {
  readonly url: string
  readonly getToken: () => string | null
  readonly refreshToken?: () => Promise<string | null>
  readonly socketFactory?: (url: string, options: Parameters<typeof io>[1]) => AppSocket
}

/**
 * Erzeugt und verwaltet die Socket.IO-Verbindung inklusive Token-Erneuerung.
 */
export class SocketConnection {
  readonly socket: AppSocket
  private refreshAttempted = false

  constructor(private readonly options: SocketConnectionOptions) {
    const factory = options.socketFactory ?? io

    this.socket = factory(options.url, {
      autoConnect: false,
      withCredentials: true,
      auth: { token: options.getToken() },
    })

    this.socket.on('connect', () => {
      this.refreshAttempted = false
      this.socket.auth = { token: this.options.getToken() }
    })

    this.socket.on('connect_error', (error) => {
      void this.handleConnectError(error)
    })
  }

  connect(): void {
    this.socket.auth = { token: this.options.getToken() }
    this.socket.connect()
  }

  disconnect(): void {
    this.socket.off()
    this.socket.disconnect()
  }

  private async handleConnectError(error: Error): Promise<void> {
    if (
      this.refreshAttempted ||
      !this.options.refreshToken ||
      !/token|authorization/i.test(error.message)
    ) {
      return
    }

    this.refreshAttempted = true

    const token = await this.options.refreshToken()

    if (!token) {
      return
    }

    this.socket.auth = { token }
    this.socket.connect()
  }
}

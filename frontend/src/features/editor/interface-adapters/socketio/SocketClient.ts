import type { SocketConnection } from './SocketConnection'
import type { SocketClientToServerEvents, SocketServerToClientEvents } from './SocketEvent'

type EmitFunction = (event: string, ...args: unknown[]) => void
type OnFunction = (event: string, listener: (...args: never[]) => void) => void
type OffFunction = (event: string, listener: (...args: never[]) => void) => void

/**
 * Typisierte Hülle um eine Socket.IO-Verbindung. Kapselt ausschließlich
 * Senden, Empfangen und den Verbindungszustand.
 */
export class SocketClient {
  constructor(private readonly connection: SocketConnection) {}

  get connected(): boolean {
    return this.connection.socket.connected
  }

  connect(): void {
    this.connection.connect()
  }

  disconnect(): void {
    this.connection.disconnect()
  }

  emit<Event extends keyof SocketClientToServerEvents>(
    event: Event,
    ...args: Parameters<SocketClientToServerEvents[Event]>
  ): void {
    ;(this.connection.socket.emit as EmitFunction)(event, ...args)
  }

  on<Event extends keyof SocketServerToClientEvents>(
    event: Event,
    listener: SocketServerToClientEvents[Event],
  ): () => void {
    ;(this.connection.socket.on as OnFunction)(event, listener as (...args: never[]) => void)

    return () => {
      ;(this.connection.socket.off as OffFunction)(event, listener as (...args: never[]) => void)
    }
  }

  onConnect(listener: () => void): () => void {
    this.connection.socket.on('connect', listener)

    return () => {
      this.connection.socket.off('connect', listener)
    }
  }
}

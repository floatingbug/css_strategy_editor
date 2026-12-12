import { describe, expect, it, vi } from 'vitest'

import type { AppSocket } from './SocketEvent'
import { SocketConnection } from './SocketConnection'

function createSocket() {
  const handlers = new Map<string, (...args: never[]) => void>()
  const socket = {
    auth: { token: 'initial' },
    connected: false,
    connect: vi.fn(),
    disconnect: vi.fn(),
    off: vi.fn(),
    on: vi.fn((event: string, handler: (...args: never[]) => void) => {
      handlers.set(event, handler)
    }),
  } as unknown as AppSocket

  return { socket, handlers }
}

describe('SocketConnection', () => {
  it('erzeugt die Verbindung mit dem aktuellen Token', () => {
    const { socket } = createSocket()
    const socketFactory = vi.fn(() => socket)
    const connection = new SocketConnection({
      url: 'http://localhost:3000',
      getToken: () => 'token-1',
      socketFactory,
    })

    expect(socketFactory).toHaveBeenCalledWith(
      'http://localhost:3000',
      expect.objectContaining({
        autoConnect: false,
        withCredentials: true,
        auth: { token: 'token-1' },
      }),
    )
    expect(connection.socket).toBe(socket)
  })

  it('verbindet mit einem frisch gelesenen Token', () => {
    const { socket } = createSocket()
    let token = 'token-1'
    const connection = new SocketConnection({
      url: 'http://localhost:3000',
      getToken: () => token,
      socketFactory: () => socket,
    })

    token = 'token-2'
    connection.connect()

    expect(socket.auth).toEqual({ token: 'token-2' })
    expect(socket.connect).toHaveBeenCalledTimes(1)
  })

  it('erneuert den Token nach einem Connect-Fehler genau einmal', async () => {
    const { socket, handlers } = createSocket()
    const refreshToken = vi.fn(async () => 'token-refreshed')
    const connection = new SocketConnection({
      url: 'http://localhost:3000',
      getToken: () => 'token-1',
      refreshToken,
      socketFactory: () => socket,
    })

    connection.connect()

    const connectError = handlers.get('connect_error')!

    connectError(new Error('Invalid token') as never)
    await Promise.resolve()

    expect(refreshToken).toHaveBeenCalledTimes(1)
    expect(socket.auth).toEqual({ token: 'token-refreshed' })
    expect(socket.connect).toHaveBeenCalledTimes(2)

    connectError(new Error('Invalid token') as never)
    await Promise.resolve()

    expect(refreshToken).toHaveBeenCalledTimes(1)
  })

  it('erneuert den Token bei Netzwerkfehlern nicht', async () => {
    const { socket, handlers } = createSocket()
    const refreshToken = vi.fn(async () => 'token-refreshed')
    const connection = new SocketConnection({
      url: 'http://localhost:3000',
      getToken: () => 'token-1',
      refreshToken,
      socketFactory: () => socket,
    })

    connection.connect()
    handlers.get('connect_error')!(new Error('Network Error') as never)
    await Promise.resolve()

    expect(refreshToken).not.toHaveBeenCalled()
    expect(socket.connect).toHaveBeenCalledTimes(1)
  })

  it('räumt Listener und Verbindung beim Trennen auf', () => {
    const { socket } = createSocket()
    const connection = new SocketConnection({
      url: 'http://localhost:3000',
      getToken: () => 'token-1',
      socketFactory: () => socket,
    })

    connection.disconnect()

    expect(socket.off).toHaveBeenCalledTimes(1)
    expect(socket.disconnect).toHaveBeenCalledTimes(1)
  })
})

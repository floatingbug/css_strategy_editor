import { describe, expect, it, vi } from 'vitest'

import { SocketClient } from './SocketClient'
import type { SocketConnection } from './SocketConnection'
import { SocketEvent } from './SocketEvent'

function createConnection() {
  const socket = {
    connected: false,
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  }
  const connection = {
    socket,
    connect: vi.fn(),
    disconnect: vi.fn(),
  } as unknown as SocketConnection

  return { connection, socket }
}

describe('SocketClient', () => {
  it('delegiert Verbindung und Zustand an die Verbindung', () => {
    const { connection, socket } = createConnection()
    const client = new SocketClient(connection)

    client.connect()
    client.disconnect()

    expect(connection.connect).toHaveBeenCalledTimes(1)
    expect(connection.disconnect).toHaveBeenCalledTimes(1)
    expect(client.connected).toBe(socket.connected)
  })

  it('sendet typisierte Events', () => {
    const { connection, socket } = createConnection()
    const client = new SocketClient(connection)
    const payload = {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: { x: 0.2, y: 0.3 },
    }

    client.emit(SocketEvent.PlayerMove, payload)

    expect(socket.emit).toHaveBeenCalledWith(SocketEvent.PlayerMove, payload)
  })

  it('registriert und entfernt Listener', () => {
    const { connection, socket } = createConnection()
    const client = new SocketClient(connection)
    const listener = vi.fn()

    const unsubscribe = client.on(SocketEvent.PlayerPositionUpdated, listener)

    expect(socket.on).toHaveBeenCalledWith(SocketEvent.PlayerPositionUpdated, listener)

    unsubscribe()

    expect(socket.off).toHaveBeenCalledWith(SocketEvent.PlayerPositionUpdated, listener)
  })

  it('registriert Connect-Listener', () => {
    const { connection, socket } = createConnection()
    const client = new SocketClient(connection)
    const listener = vi.fn()

    const unsubscribe = client.onConnect(listener)

    expect(socket.on).toHaveBeenCalledWith('connect', listener)

    unsubscribe()

    expect(socket.off).toHaveBeenCalledWith('connect', listener)
  })
})

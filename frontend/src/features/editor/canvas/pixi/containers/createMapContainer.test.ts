import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Rectangle } from 'pixi.js'

import type { BotsContainer } from './BotsContainer'
import type { PlayersContainer } from './PlayersContainer'

const containerMock = vi.hoisted(() => {
  class MirageContainer {
    static instances: MirageContainer[] = []

    constructor(
      readonly screen: unknown,
      readonly playersContainer: unknown,
    ) {
      MirageContainer.instances.push(this)
    }
  }

  class Dust2Container {
    static instances: Dust2Container[] = []

    constructor(
      readonly screen: unknown,
      readonly playersContainer: unknown,
    ) {
      Dust2Container.instances.push(this)
    }
  }

  class InfernoContainer {
    static instances: InfernoContainer[] = []

    constructor(
      readonly screen: unknown,
      readonly playersContainer: unknown,
    ) {
      InfernoContainer.instances.push(this)
    }
  }

  return { MirageContainer, Dust2Container, InfernoContainer }
})

vi.mock('./MirageContainer', () => ({ MirageContainer: containerMock.MirageContainer }))
vi.mock('./Dust2Container', () => ({ Dust2Container: containerMock.Dust2Container }))
vi.mock('./InfernoContainer', () => ({ InfernoContainer: containerMock.InfernoContainer }))

import { createMapContainer } from './createMapContainer'

const screen = {} as Rectangle
const playersContainer = {} as PlayersContainer
const botsContainer = {} as BotsContainer

describe('createMapContainer', () => {
  beforeEach(() => {
    containerMock.MirageContainer.instances = []
    containerMock.Dust2Container.instances = []
    containerMock.InfernoContainer.instances = []
  })

  it.each([
    ['de_mirage', containerMock.MirageContainer],
    ['de_dust2', containerMock.Dust2Container],
    ['de_inferno', containerMock.InfernoContainer],
  ])('erzeugt für %s den passenden Container', (mapId, Container) => {
    const result = createMapContainer(mapId, screen, playersContainer, botsContainer)
    const instance = Container.instances[0]

    expect(result).toBe(instance)
    expect(instance?.screen).toBe(screen)
    expect(instance?.playersContainer).toBe(playersContainer)
  })

  it('liefert für unbekannte Maps null', () => {
    expect(createMapContainer('de_unknown', screen, playersContainer, botsContainer)).toBeNull()
  })
})

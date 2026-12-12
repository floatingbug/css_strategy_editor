/**
 * Rohformat für extrahierte Callout-Daten. Bewusst unabhängig von einem
 * konkreten Extraktor: name + Polygon in Welt- oder Radar-Koordinaten.
 */
export type RawPoint = readonly [x: number, y: number]

export type RawPolygon = readonly RawPoint[]

export interface RawExtractedCallout {
  name: string
  polygon: RawPolygon
}

export interface RawExtractedCalloutExport {
  callouts: readonly RawExtractedCallout[]
}

export interface NormalizedPoint {
  x: number
  y: number
}

export interface RadarCalibration {
  posX: number
  posY: number
  scale: number
  radarSize: number
}

export type CoordinateSpace = 'world' | 'radar'

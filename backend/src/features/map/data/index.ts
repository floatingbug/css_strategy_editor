import type { MapCalloutData } from '../domain/models/MapCalloutData.js';
import { dust2Areas, dust2Silhouette } from './generated/dust2Areas.js';
import { infernoAreas, infernoSilhouette } from './generated/infernoAreas.js';
import { mirageAreas, mirageSilhouette } from './generated/mirageAreas.js';

const mapCalloutData: Record<string, MapCalloutData> = {
    de_mirage: {
        mapId: 'de_mirage',
        silhouette: mirageSilhouette,
        areas: mirageAreas,
    },
    de_dust2: {
        mapId: 'de_dust2',
        silhouette: dust2Silhouette,
        areas: dust2Areas,
    },
    de_inferno: {
        mapId: 'de_inferno',
        silhouette: infernoSilhouette,
        areas: infernoAreas,
    },
};

export function getMapCalloutData(mapId: string): MapCalloutData | null {
    return mapCalloutData[mapId] ?? null;
}

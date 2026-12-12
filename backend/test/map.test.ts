import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MapArea } from '../src/features/map/domain/entities/mapArea/MapArea.js';
import type { MapCalloutData } from '../src/features/map/domain/models/MapCalloutData.js';
import { MapAreaDistanceService } from '../src/features/map/domain/services/MapAreaDistanceService.js';
import { MapAreaService } from '../src/features/map/domain/services/MapAreaService.js';
import { Position } from '../src/features/map/domain/valueObjects/Position.js';
import type { Polygon } from '../src/features/map/domain/valueObjects/Polygon.js';
import { findCallout, findCalloutInMap } from '../src/features/map/services/findCallout.js';

const areaService = new MapAreaService();
const distanceService = new MapAreaDistanceService();

function polygon(
    points: readonly Position[],
    holes: readonly (readonly Position[])[] = []
): Polygon {
    return { exterior: points, holes };
}

function square(x: number, y: number, size = 0.2): Polygon {
    return polygon([
        new Position(x, y),
        new Position(x + size, y),
        new Position(x + size, y + size),
        new Position(x, y + size),
    ]);
}

function area(id: string, name: string, polygons: readonly Polygon[]): MapArea {
    return new MapArea(id, name, polygons);
}

function mapWith(
    areas: readonly MapArea[],
    silhouettePolygons: readonly Polygon[] = [square(0, 0, 1)]
): MapCalloutData {
    return {
        mapId: 'test-map',
        silhouette: { polygons: silhouettePolygons },
        areas,
    };
}

test('MapAreaService findet Positionen und berücksichtigt Priorität', () => {
    const first = area('a', 'A-Site', [square(0, 0, 0.3)]);
    const second = area('b', 'B-Site', [square(0.1, 0.1, 0.3)]);
    const map = mapWith([first, second]);

    assert.equal(areaService.findAreaAtPosition(new Position(0.15, 0.15), map), first);
    assert.equal(areaService.findAreaAtPosition(new Position(0.9, 0.9), map), null);
});

test('MapAreaService behandelt Kanten, Löcher und mehrere Polygonteile', () => {
    const withHole = area('hole', 'Hole', [
        polygon(
            [
                new Position(0, 0),
                new Position(0.6, 0),
                new Position(0.6, 0.6),
                new Position(0, 0.6),
            ],
            [square(0.2, 0.2, 0.2).exterior]
        ),
    ]);
    const multi = area('multi', 'Multi', [square(0, 0), square(0.6, 0.6)]);

    assert.equal(
        areaService.findAreaAtPosition(new Position(0.1, 0.1), mapWith([withHole])),
        withHole
    );
    assert.equal(
        areaService.findAreaAtPosition(new Position(0.3, 0.3), mapWith([withHole])),
        null
    );
    assert.equal(
        areaService.findAreaAtPosition(new Position(0.7, 0.7), mapWith([multi])),
        multi
    );
});

test('MapAreaDistanceService berechnet Abstände zu Kanten und Ecken', () => {
    const target = area('a', 'A-Site', [square(0, 0)]);

    assert.equal(distanceService.distanceToArea(new Position(-0.1, 0.1), target), 0.1);
    assert.ok(
        Math.abs(
            distanceService.distanceToArea(new Position(0.3, 0.3), target)
                - Math.hypot(0.1, 0.1)
        ) < 1e-12
    );
    assert.equal(distanceService.distanceToArea(new Position(0, 0.1), target), 0);
});

test('findCalloutInMap liefert exakte und nächstgelegene Treffer', () => {
    const target = area('a', 'A-Site', [square(0, 0)]);
    const map = mapWith([target]);

    const exact = findCalloutInMap(map, new Position(0.1, 0.1));

    assert.equal(exact?.area, target);
    assert.equal(exact?.matchType, 'exact');

    const nearest = findCalloutInMap(map, new Position(0.3, 0.3));

    assert.equal(nearest?.area, target);
    assert.equal(nearest?.matchType, 'nearest');
});

test('findCalloutInMap liefert außerhalb der Silhouette null', () => {
    const target = area('a', 'A-Site', [square(0, 0, 0.2)]);
    const map = mapWith([target], [square(0, 0, 0.5)]);

    assert.equal(findCalloutInMap(map, new Position(0.9, 0.9)), null);
});

test('findCallout erkennt bekannte Callouts der drei Karten', () => {
    const mirage = findCallout('de_mirage', new Position(0.564389, 0.745694));
    const dust2 = findCallout('de_dust2', new Position(0.458807, 0.450417));
    const inferno = findCallout('de_inferno', new Position(0.798589, 0.694914));

    assert.equal(mirage?.area.id, 'bombsitea');
    assert.equal(mirage?.area.name, 'BombsiteA');
    assert.equal(mirage?.matchType, 'exact');

    assert.equal(dust2?.area.id, 'middle');
    assert.equal(dust2?.matchType, 'exact');

    assert.equal(inferno?.area.id, 'bombsitea');
    assert.equal(inferno?.matchType, 'exact');
});

test('findCallout liefert für unbekannte Maps null', () => {
    assert.equal(findCallout('de_unknown', new Position(0.5, 0.5)), null);
});

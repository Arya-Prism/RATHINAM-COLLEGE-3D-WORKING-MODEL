import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_BUILDINGS,
  estimateCoimbatoreTemp,
  formatHour,
  getCoimbatoreDateLabel,
  getCoimbatoreHour,
  isNightHour,
} from '../data/campus';
import { NAV_EDGES, NAV_NODES } from '../data/navigation';
import { findRouteAStar } from './pathfinding';
import { generateQRMatrix } from './qr';
import { filterAndSearchBuildings } from './search';

test('A* pathfinding returns a valid route from Main Gate to Auditorium', () => {
  const route = findRouteAStar('main-gate', 'auditorium', DEFAULT_BUILDINGS, NAV_NODES, NAV_EDGES);
  assert.ok(route, 'Expected a valid route from Main Gate to Auditorium');
  assert.ok(route.points.length >= 3);
  assert.ok(route.totalDistanceMeters > 40);
  assert.equal(route.steps.length, route.points.length - 1);
});

test('A* pathfinding connects key buildings across the redesigned campus map', () => {
  const r1 = findRouteAStar('main-gate', 'hostel-north-l', DEFAULT_BUILDINGS, NAV_NODES, NAV_EDGES);
  assert.ok(r1, 'Expected route Main Gate -> TOWER A');
  assert.ok(r1.totalDistanceMeters > 80);

  const r2 = findRouteAStar('tilted-glass-block', 'india-land-tower', DEFAULT_BUILDINGS, NAV_NODES, NAV_EDGES);
  assert.ok(r2, 'Expected route Glass Wing -> India Land SEZ');

  const r3 = findRouteAStar('cube-glass-it', 'aic-innovation-hub', DEFAULT_BUILDINGS, NAV_NODES, NAV_EDGES);
  assert.ok(r3, 'Expected route Tech Cube -> AIC RAISE');

  const r4 = findRouteAStar('main-gate', 'engineering-block', DEFAULT_BUILDINGS, NAV_NODES, NAV_EDGES);
  assert.ok(r4, 'Expected route Main Gate -> TOWER C');

  const r5 = findRouteAStar('main-gate', 'grand-hall', DEFAULT_BUILDINGS, NAV_NODES, NAV_EDGES);
  assert.ok(r5, 'Expected route Main Gate -> Grand Hall');
});

test('A* returns null when start and destination are identical', () => {
  const route = findRouteAStar('main-gate', 'main-gate', DEFAULT_BUILDINGS, NAV_NODES, NAV_EDGES);
  assert.equal(route, null);
});

test('Search ranks exact matches first and filters zones accurately across all 19 places', () => {
  assert.equal(DEFAULT_BUILDINGS.length, 19);
  assert.equal(
    DEFAULT_BUILDINGS.some((b) => b.id === 'villa-enclave'),
    false,
  );
  assert.equal(
    DEFAULT_BUILDINGS.some((b) => b.id === 'engineering-block'),
    true,
  );
  assert.equal(
    DEFAULT_BUILDINGS.some((b) => b.id === 'grand-hall'),
    true,
  );

  const nousResults = filterAndSearchBuildings(DEFAULT_BUILDINGS, 'NOUS', 'all');
  assert.ok(nousResults.length >= 1);
  assert.equal(nousResults[0].building.id, 'nous-it-park');

  const glassResults = filterAndSearchBuildings(DEFAULT_BUILDINGS, 'glass', 'all');
  assert.ok(glassResults.some((r) => r.building.id === 'tilted-glass-block'));

  const towerCResults = filterAndSearchBuildings(DEFAULT_BUILDINGS, 'TOWER C', 'all');
  assert.ok(towerCResults.some((r) => r.building.id === 'engineering-block'));

  const grandResults = filterAndSearchBuildings(DEFAULT_BUILDINGS, 'Grand Hall', 'all');
  assert.ok(grandResults.some((r) => r.building.id === 'grand-hall'));

  const workZone = filterAndSearchBuildings(DEFAULT_BUILDINGS, '', 'all', 'work');
  assert.equal(workZone.length, 7);
  assert.ok(workZone.every((r) => r.building.zone === 'work'));

  const liveZone = filterAndSearchBuildings(DEFAULT_BUILDINGS, '', 'all', 'live');
  assert.equal(liveZone.length, 3);
});

test('Coimbatore clock, date, and temperature helpers work accurately', () => {
  assert.equal(formatHour(9.5), '09:30');
  assert.equal(formatHour(23.75), '23:45');
  assert.equal(formatHour(24), '00:00');
  assert.equal(isNightHour(21), true);
  assert.equal(isNightHour(5), true);
  assert.equal(isNightHour(12), false);
  const istHour = getCoimbatoreHour(new Date('2026-06-01T06:30:00Z'));
  assert.ok(Math.abs(istHour - 12) < 0.01);

  const dateStr = getCoimbatoreDateLabel(new Date('2026-12-30T06:30:00Z'));
  assert.ok(dateStr.includes('30') && dateStr.includes('Dec'));

  const middayClear = estimateCoimbatoreTemp(14.5, 'clear');
  const nightClear = estimateCoimbatoreTemp(3, 'clear');
  const middayRain = estimateCoimbatoreTemp(14.5, 'rain');
  assert.ok(middayClear > nightClear);
  assert.ok(middayRain < middayClear);
});

test('QR generator creates a square matrix with valid 7x7 finder patterns', () => {
  const qr = generateQRMatrix('https://example.com/?building=india-land-tower');
  assert.ok(qr.size >= 25);
  assert.equal(qr.modules.length, qr.size);
  assert.equal(qr.modules[0].length, qr.size);
  assert.equal(qr.modules[0][0], true);
  assert.equal(qr.modules[0][6], true);
  assert.equal(qr.modules[6][0], true);
  assert.equal(qr.modules[3][3], true);
  assert.equal(qr.modules[1][1], false);
  assert.equal(qr.modules[qr.size - 8][8], true);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cykf } from '../docs/airports/cykf.js';
import { points, routes } from '../docs/airports/cykf-data.js';
import { cysa } from '../docs/airports/cysa.js';
import { phases } from '../docs/chart.js';

for (const [airport, expectedCount] of [[cykf, 60], [cysa, 46]]) {
  test(`${airport.id} catalog supplies drawable geometry for every offered entry`, () => {
    let count = 0;
    for (const runway of airport.runwayIds) {
      const starts = new Set();
      for (const { id: arrival } of airport.arrivals) {
        const entries = airport.optionsFor(arrival, runway);
        assert.ok(entries.some(({ id }) => id === airport.defaultEntry(runway)));
        for (const { id } of entries) {
          const route = airport.routeFor(arrival, runway, id);
          assert.ok(route.sections.length > 0);
          assert.ok(route.authority);
          route.sections.forEach(({ style, points: coordinates }) => {
            assert.ok(phases[style]);
            assert.ok(coordinates.length >= 2);
            assert.ok(coordinates.every(point => point.length === 2 && point.every(Number.isFinite)));
          });
          starts.add(route.sections[0].points[0].join(','));
          count++;
        }
      }
      assert.equal(starts.size, airport.arrivals.length);
    }
    assert.equal(count, expectedCount);
  });
}

test('CYKF Maryhill 26 right downwind preserves the illustrative west-offset direct join', () => {
  const route = cykf.routeFor('Maryhill', '26', 'RDW');
  assert.equal(route.authority, 'ATC assignment required');
  assert.equal(cykf.runways['26'].normal, 'L');
  assert.match(route.description, /curves left/);
  assert.deepEqual(route.sections.map(section => section.style), ['arrival', 'reposition', 'circuit']);
  assert.equal(route.sections[0].points[0][0], points.Maryhill.xy[0] - 1);
  assert.equal(routes.Maryhill_26_RDW.reversal, false);
});

test('CYKF Sunrise 08 final preserves the direct alignment example', () => {
  const route = cykf.routeFor('Sunrise', '08', 'FINAL');
  assert.equal(route.authority, 'ATC assignment required');
  assert.match(route.description, /direct intercept/);
  assert.equal(routes.Sunrise_08_FINAL.reversal, false);
});

test('CYSA west and east distinguish the direct join from the two midfield concepts', () => {
  const westDirect = cysa.routeFor('W', '17', 'DW');
  assert.equal(westDirect.authority, 'Conditional entry concept');
  assert.match(westDirect.description, /west-side, northbound right downwind/);
  assert.equal(westDirect.sections.some(section => ['crossing', 'high'].includes(section.style)), false);
  const [beforeJoin, join] = westDirect.sections.find(section => section.style === 'circuit').points;
  assert.ok(beforeJoin[0] < cysa.runways['17'].threshold[0]);
  assert.ok(join[1] > beforeJoin[1]);

  const westMidfield = cysa.routeFor('W', '17', 'MFC');
  assert.deepEqual(westMidfield.phases.map(phase => phase.style), ['high', 'descent', 'crossing', 'circuit']);
  const westCrossing = westMidfield.sections.find(section => section.style === 'crossing').points;
  assert.ok(westCrossing[0][0] > westCrossing.at(-1)[0]);

  const eastMidfield = cysa.routeFor('E', '17', 'MFC');
  assert.deepEqual(eastMidfield.phases.map(phase => phase.style), ['crossing', 'circuit']);
  assert.deepEqual(eastMidfield.sections.find(section => section.style === 'crossing').points, westCrossing);
  assert.deepEqual(cysa.optionsFor('E', '17').map(entry => entry.id), ['MFC']);
});

test('historical runway circuit hands are retained', () => {
  assert.deepEqual(cykf.runwayIds.map(id => cykf.runways[id].normal), ['L', 'L', 'L', 'R']);
  assert.deepEqual(cysa.runwayIds.map(id => cysa.runways[id].normal), ['L', 'R', 'R', 'L']);
});

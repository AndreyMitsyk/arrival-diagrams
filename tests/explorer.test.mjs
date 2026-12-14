import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { test } from 'node:test';

import { cygd } from '../docs/airports/cygd.js';
import { cyhs } from '../docs/airports/cyhs.js';
import { cykf } from '../docs/airports/cykf.js';
import { points, routes } from '../docs/airports/cykf-data.js';
import { cysa } from '../docs/airports/cysa.js';
import { phases } from '../docs/chart.js';
import { projectLocal } from '../docs/geography.js';
import { airportImagery } from '../docs/imagery.js';

for (const [airport, expectedCount] of [[cykf, 19], [cysa, 45], [cygd, 66], [cyhs, 44]]) {
  test(`${airport.id} catalog supplies drawable geometry for every offered entry`, () => {
    let count = 0;
    for (const runway of airport.runwayIds) {
      const starts = new Set();
      for (const { id: arrival } of airport.arrivals) {
        const entries = airport.optionsFor(arrival, runway);
        assert.ok(entries.some(({ id }) => id === airport.defaultEntry(runway, arrival)));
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

test('CYKF offers only the retained entries for each reporting point and runway', () => {
  const expected = {
    Sunrise: { '08': ['FINAL'], '14': ['RDW', 'RB'], '26': ['LDW', 'RDW'], '32': ['LDW'] },
    Maryhill: { '08': ['LDW'], '14': ['LDW', 'LB'], '26': ['RDW', 'RB'], '32': ['RDW'] },
    Dumfries: { '08': ['RDW', 'RB'], '14': ['RDW'], '26': ['LDW', 'LB'], '32': ['LB', 'FINAL'] },
  };
  for (const [arrival, runways] of Object.entries(expected)) {
    for (const [runway, ids] of Object.entries(runways)) {
      const scenario = `${arrival} RWY ${runway}`;
      assert.deepEqual(cykf.optionsFor(arrival, runway).map(option => option.id), ids, scenario);
      for (const { id } of cykf.entries) {
        const route = cykf.routeFor(arrival, runway, id);
        if (!ids.includes(id)) {
          assert.equal(route, undefined, `${scenario} ${id}`);
          continue;
        }
        assert.equal(route.authority, 'ATC assignment required');
        const [inbound, positioning, circuit] = route.sections;
        const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
        assert.deepEqual(inbound.points[0], points[arrival].route_via);
        assert.ok(distance(inbound.points.at(-1), positioning.points[0]) < 1e-9);
        assert.ok(distance(positioning.points.at(-1), circuit.points[0]) < 1e-9);
        assert.ok(distance(circuit.points.at(-1), cykf.runways[runway].threshold) < 1e-9);
      }
    }
  }
});

test('CYKF base approaches turn smoothly in one direction onto a perpendicular base leg', () => {
  const vector = ([x, y], [u, v]) => [u - x, v - y];
  const cross = ([x, y], [u, v]) => x * v - y * u;
  const dot = ([x, y], [u, v]) => x * u + y * v;
  for (const [key, route] of Object.entries(routes)) {
    if (route.kind !== 'base') continue;
    const { threshold, end } = cykf.runways[key.split('_')[1]];
    const runway = vector(threshold, end);
    const [arrival, turn, circuit] = route.sections.map(section => section.points);
    assert.deepEqual(circuit[0], route.join);
    const base = vector(circuit[0], circuit[1]);
    const final = vector(circuit.at(-2), threshold);
    assert.ok(Math.abs(dot(runway, base)) < 1e-9, key);
    assert.equal(Math.sign(cross(base, runway)), route.side === 'L' ? 1 : -1, key);
    assert.ok(Math.abs(cross(runway, final)) < 1e-9 && dot(runway, final) > 0, key);

    const path = [...arrival, ...turn.slice(1), circuit[1]];
    const legs = path.slice(1).map((point, index) => vector(path[index], point));
    const direction = Math.sign(cross(legs[0], base));
    for (let i = 1; i < legs.length; i++) {
      const angle = Math.atan2(cross(legs[i - 1], legs[i]), dot(legs[i - 1], legs[i]));
      assert.ok(direction * angle >= -1e-9 && Math.abs(angle) < Math.PI / 18, key);
      assert.ok(dot(legs[0], legs[i]) > 0, key);
    }
  }
});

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

test('runway headings and circuit hands match the October 2026 CFS', () => {
  assert.deepEqual(cykf.runwayIds.map(id => cykf.runways[id].mag), [75, 138, 255, 318]);
  assert.deepEqual(cykf.runwayIds.map(id => cykf.runways[id].normal), ['L', 'L', 'L', 'R']);
  assert.deepEqual(cysa.runwayIds.map(id => cysa.runways[id].mag), [52, 175, 232, 355]);
  assert.deepEqual(cysa.runwayIds.map(id => cysa.runways[id].normal), ['L', 'R', 'R', 'L']);
});

test('CYSA diagrams use full runway lengths and one displacement for the 23 threshold', () => {
  const distanceFt = ([ax, ay], [bx, by]) => Math.round(Math.hypot(ax - bx, ay - by) * 6076.12);

  for (const [id, lengthFt] of [['05', 5003], ['17', 2699], ['23', 5003], ['35', 2699]]) {
    const { rawThreshold, threshold, end } = cysa.runways[id];
    assert.equal(distanceFt(rawThreshold, end), lengthFt);
    assert.equal(distanceFt(rawThreshold, threshold), id === '23' ? 1031 : 0);
    if (id === '23') assert.equal(distanceFt(threshold, end), 3972);
  }
});

test('CYSA south sector shows non-active-side positioning with the revised 17/35 alignment', () => {
  assert.deepEqual(cysa.optionsFor('S', '17').map(entry => entry.id), ['MFC']);
  for (const id of ['17', '35']) {
    assert.equal(cysa.optionsFor('S', id)[0].summary, 'Position on non-active side');
    assert.equal(cysa.routeFor('S', id, 'MFC').sections.some(section => section.style === 'high'), false);
  }
});

test('source notes distinguish the reviewed CFS from historical CYKF routing', () => {
  const maryhill = cykf.routeFor('Maryhill', '26', 'RDW').conditions.join('\n');
  assert.match(maryhill, /CYKF CFS edition reviewed · 29 Oct to 24 Dec 2026/);
  assert.match(maryhill, /current chart and Tower instructions for routing and altitude/);
  assert.match(maryhill, /offset west of Maryhill .*November 2023 AIP supplement/);

  for (const { id: arrival } of cykf.arrivals) {
    for (const runway of cykf.runwayIds) {
      for (const { id: entry } of cykf.optionsFor(arrival, runway)) {
        const { arrivalMinimumNote, conditions } = cykf.routeFor(arrival, runway, entry);
        assert.match(arrivalMinimumNote, /^The AIP supplement specified a minimum of 2,600 ft ASL .* VFR arrival routes unless advised otherwise by ATC/);
        assert.doesNotMatch(conditions.join('\n'), /2,600 ft/, `${arrival} RWY ${runway} ${entry}`);
      }
    }
  }

  const runway08 = cykf.routeFor('Sunrise', '08', 'FINAL').conditions.join('\n');
  assert.match(runway08, /training on runway 08 from 21:00 to 07:00 local time/);
  assert.doesNotMatch(maryhill, /training on runway 08/);

  const stratford = cysa.routeFor('N', '23', 'MFC').conditions.join('\n');
  assert.match(stratford, /CYSA CFS edition reviewed · 29 Oct to 24 Dec 2026/);
  assert.match(stratford, /122\.8 MHz within 5 NM up to 4,200 ft ASL/);
  assert.match(stratford, /1,031 ft displaced landing threshold for runway 23/);
});

test('AIP supplement review displays the crane notices for CYKF and dates the review for each airport', () => {
  const waterloo = cykf.routeFor('Sunrise', '08', 'FINAL').conditions.join('\n');
  assert.match(waterloo, /AIP SUP 107\/2025.*26 Nov to 10 Dec 2026.*1,393 ft ASL/);
  assert.match(waterloo, /AIP SUP 114\/2026.*26 Nov 2026.*1,447 ft ASL.*Guelph/);

  for (const airport of [cysa, cygd, cyhs]) {
    const { arrival, runway, entry } = airport.defaultScenario;
    const notes = airport.routeFor(arrival, runway, entry).conditions.join('\n');
    assert.match(notes, new RegExp(`No ${airport.id}-specific supplement.*26 Nov to 10 Dec 2026`));
    assert.doesNotMatch(notes, /107\/2025|114\/2026/);
  }
});

test('CYGD runway dimensions, magnetic headings, surfaces and circuits match the CFS', () => {
  assert.deepEqual(cygd.runwayIds, ['05', '10', '14', '23', '28', '32']);
  const lengths = [1871, 3002, 5034, 1871, 3002, 5034];
  const headings = [48, 99, 137, 228, 279, 317];
  for (const [index, id] of cygd.runwayIds.entries()) {
    const { rawThreshold, end, mag, normal, surface } = cygd.runways[id];
    assert.equal(Math.round(Math.hypot(end[0] - rawThreshold[0], end[1] - rawThreshold[1]) * 6076.12), lengths[index]);
    assert.equal(mag, headings[index]);
    assert.equal(normal, id === '05' ? 'R' : 'L');
    assert.equal(surface === 'grass', id === '05' || id === '23');
  }
});

test('CYGD runway 05 draws downwind right of its centreline and includes grass runway conditions', () => {
  assert.ok(cygd.optionsFor('E', '05').some(entry => entry.id === 'DW'));
  const route = cygd.routeFor('E', '05', 'DW');
  const [start, end] = route.sections.find(section => section.style === 'circuit').points;
  const { threshold, direction } = cygd.runways['05'];
  const cross = direction[0] * (start[1] - threshold[1]) - direction[1] * (start[0] - threshold[0]);
  const along = direction[0] * (end[0] - start[0]) + direction[1] * (end[1] - start[1]);
  assert.ok(cross < 0 && along < 0);
  assert.match(route.conditions.join('\n'), /122\.7 MHz within 5 NM up to 3,700 ft ASL/);
  assert.match(route.conditions.join('\n'), /grass and has no winter maintenance/);
  assert.match(cygd.routeFor('E', '14', 'MFC').conditions.join('\n'), /possible wind shear on approach to runway 14/);
  assert.match(cygd.routeFor('N', '10', 'MFC').conditions.join('\n'), /radio-controlled aircraft operations on runway 10\/28/);
});

test('CYHS runway lengths, headings, circuit hands and threshold displacements match the CFS', () => {
  const distanceFt = (a, b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) * 6076.12);
  const expected = [
    ['01', 4001, 12, 'L', 0],
    ['09', 2502, 93, 'R', 331],
    ['19', 4001, 192, 'R', 0],
    ['27', 2502, 273, 'L', 120],
  ];
  assert.deepEqual(cyhs.runwayIds, expected.map(([id]) => id));
  for (const [id, lengthFt, heading, hand, displacementFt] of expected) {
    const { rawThreshold, threshold, end, mag, normal } = cyhs.runways[id];
    assert.equal(distanceFt(rawThreshold, end), lengthFt);
    assert.equal(distanceFt(rawThreshold, threshold), displacementFt);
    assert.equal(distanceFt(threshold, end), lengthFt - displacementFt);
    assert.equal(mag, heading);
    assert.equal(normal, hand);
  }
});

test('CYHS runway 19 places downwind west and distinguishes the two midfield entries', () => {
  const fromNonActiveSide = cyhs.routeFor('E', '19', 'MFC');
  const reposition = cyhs.routeFor('W', '19', 'MFC');
  assert.equal(fromNonActiveSide.sections.some(section => section.style === 'high'), false);
  assert.deepEqual(reposition.phases.map(phase => phase.style), ['high', 'descent', 'crossing', 'circuit']);

  assert.ok(cyhs.optionsFor('W', '19').some(entry => entry.id === 'DW'));
  const downwind = cyhs.routeFor('W', '19', 'DW');
  const [start, end] = downwind.sections.find(section => section.style === 'circuit').points;
  assert.ok(start[0] < cyhs.runways['19'].threshold[0] && end[1] > start[1]);
  assert.match(downwind.conditions.join('\n'), /ATF\) of 122\.8 MHz within 5 NM up to 3,900 ft ASL/);
  assert.match(downwind.conditions.join('\n'), /wildlife is frequently on the runway/);
  assert.match(cyhs.routeFor('N', '09', 'MFC').conditions.join('\n'), /331 ft displaced landing threshold for runway 09/);
  assert.match(cyhs.routeFor('N', '27', 'MFC').conditions.join('\n'), /120 ft displaced landing threshold for runway 27/);
});

test('CYKF imagery projection matches the legacy reporting points', () => {
  const coordinates = {
    Maryhill: [43 + 32 / 60 + 4 / 3600, -(80 + 23 / 60 + 27 / 3600)],
    Sunrise: [43 + 25 / 60 + 1 / 3600, -(80 + 31 / 60 + 2 / 3600)],
    Dumfries: [43 + 23 / 60 + 12 / 3600, -(80 + 20 / 60 + 15 / 3600)],
  };

  for (const [name, position] of Object.entries(coordinates)) {
    const projected = projectLocal(cykf.origin, ...position);
    projected.forEach((coordinate, axis) => {
      assert.ok(Math.abs(coordinate - points[name].xy[axis]) < 1e-6, name);
    });
  }
});

test('bundled aerial images cover the runway ends for all airports', () => {
  for (const airport of [cykf, cysa, cygd, cyhs]) {
    const { url, bounds: [west, south, east, north] } = airportImagery[airport.id];
    assert.ok(statSync(new URL(url)).isFile(), airport.id);
    const [minX, minY] = projectLocal(airport.origin, south, west);
    const [maxX, maxY] = projectLocal(airport.origin, north, east);
    for (const strip of airport.strips) {
      for (const [x, y] of [strip.rawThreshold ?? strip.threshold, strip.end]) {
        assert.ok(x > minX && x < maxX && y > minY && y < maxY, airport.id);
      }
    }
  }
});

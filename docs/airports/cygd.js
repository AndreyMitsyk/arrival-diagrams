import { projectLocal } from '../geography.js';
import { buildRoute, entries, makeRunway, optionsFor, runwayEnd, sectors } from './atf.js?v=4';

const origin = { lat: 43 + 46 / 60 + 4 / 3600, lon: -(81 + 42 / 60 + 39 / 3600) };
const localPoint = (lat, lon) => projectLocal(origin, lat, lon);

// Approximate runway ends from Ontario aerial imagery, scaled to the published CFS lengths.
const threshold05 = localPoint(43.76349, -81.71568);
const threshold23 = runwayEnd(threshold05, localPoint(43.76753, -81.71137), 1871);
const threshold10 = localPoint(43.76391, -81.71427);
const threshold28 = runwayEnd(threshold10, localPoint(43.76389, -81.70294), 3002);
const threshold14 = localPoint(43.77215, -81.71855);
const threshold32 = runwayEnd(threshold14, localPoint(43.76382, -81.70326), 5034);

const runways = {
  '05': { ...makeRunway(threshold05, threshold23, 48, 'R'), surface: 'grass' },
  '10': makeRunway(threshold10, threshold28, 99, 'L'),
  '14': makeRunway(threshold14, threshold32, 137, 'L'),
  '23': { ...makeRunway(threshold23, threshold05, 228, 'L'), surface: 'grass' },
  '28': makeRunway(threshold28, threshold10, 279, 'L'),
  '32': makeRunway(threshold32, threshold14, 317, 'L'),
};

function routeFor(arrival, runwayId, entry) {
  const runway = runways[runwayId];
  const route = buildRoute(arrival, runway, entry);
  route.conditions.push(
    'CYGD CFS edition reviewed · 29 Oct to 24 Dec 2026. Runway 05 has a published right-hand circuit.',
    'The CFS lists an aerodrome traffic frequency (ATF) of 122.7 MHz within 5 NM up to 3,700 ft ASL.',
    'No CYGD-specific supplement was identified in the AIP Canada checklist for 26 Nov to 10 Dec 2026.',
  );
  if (runway.surface === 'grass') {
    route.conditions.push('Runway 05/23 is grass and has no winter maintenance.');
  }
  if (runwayId === '14') {
    route.conditions.push('The CFS cautions about possible wind shear on approach to runway 14.');
  }
  if (runwayId === '10' || runwayId === '28') {
    route.conditions.push('The CFS reports occasional radio-controlled aircraft operations on runway 10/28.');
  }
  return route;
}

export const cygd = {
  id: 'CYGD',
  name: 'Goderich',
  origin,
  elevationFtAsl: 709,
  operations: 'Goderich Regional Airport · Uncontrolled / ATF',
  arrivalLabel: 'Arrival sector',
  arrivals: sectors,
  runwayIds: ['05', '10', '14', '23', '28', '32'],
  runways,
  strips: [runways['05'], runways['10'], runways['14']],
  entries,
  defaultScenario: { arrival: 'E', runway: '14', entry: 'MFC' },
  defaultEntry: () => 'MFC',
  optionsFor: (arrival, runwayId) => optionsFor(arrival, runways[runwayId]),
  routeFor,
  note: 'Compass sectors are illustrative. Lake Huron lies west of the airport.',
  chartNote: 'The arrival tracks are schematic. The green runway represents grass.',
};

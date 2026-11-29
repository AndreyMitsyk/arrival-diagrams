import { projectLocal } from '../geography.js';
import { buildRoute, entries, makeRunway, optionsFor, runwayEnd, sectors } from './atf.js?v=4';

const origin = { lat: 43.4159, lon: -80.9367 };

// Approximate pavement positions from Geospatial Ontario imagery. Lengths and
// threshold displacement come from the 29 Oct to 24 Dec 2026 CFS.
const southwest = projectLocal(origin, 43.41081, -80.93984);
const northeast = runwayEnd(southwest, projectLocal(origin, 43.42090, -80.92713), 5003);
const north17 = projectLocal(origin, 43.41950, -80.94091);
const south35 = runwayEnd(north17, projectLocal(origin, 43.41233, -80.93839), 2699);
const runway23DisplacementFt = 1031;

const runways = {
  '05': makeRunway(southwest, northeast, 52, 'L'),
  '17': makeRunway(north17, south35, 175, 'R'),
  '23': makeRunway(northeast, southwest, 232, 'R', runway23DisplacementFt),
  '35': makeRunway(south35, north17, 355, 'L'),
};

function routeFor(arrival, runwayId, entry) {
  const route = buildRoute(arrival, runways[runwayId], entry);
  if (arrival === 'W' && runwayId === '17' && entry === 'DW') {
    route.description = 'The west-sector arrival curves onto the west-side, northbound right downwind and continues through the right-hand circuit.';
  }
  route.conditions.push(
    'CYSA CFS edition reviewed · 29 Oct to 24 Dec 2026. Runways 17 and 23 have published right-hand circuits.',
    'The CFS lists an aerodrome traffic frequency (ATF) of 122.8 MHz within 5 NM up to 4,200 ft ASL.',
    'No CYSA-specific supplement was identified in the AIP Canada checklist for 26 Nov to 10 Dec 2026.',
  );
  if (runwayId === '23') {
    const displacement = runway23DisplacementFt.toLocaleString('en-CA');
    route.conditions.push(`The CFS lists a ${displacement} ft displaced landing threshold for runway 23.`);
  }
  return route;
}

export const cysa = {
  id: 'CYSA',
  name: 'Stratford',
  origin,
  elevationFtAsl: 1211,
  operations: 'Stratford Municipal Airport · Uncontrolled / ATF',
  arrivalLabel: 'Arrival sector',
  arrivals: sectors,
  runwayIds: ['05', '17', '23', '35'],
  runways,
  strips: [runways['05'], runways['17']],
  entries,
  defaultScenario: { arrival: 'W', runway: '17', entry: 'MFC' },
  defaultEntry: () => 'MFC',
  optionsFor: (arrival, runwayId) => optionsFor(arrival, runways[runwayId]),
  routeFor,
  note: 'Compass sectors are illustrative. Entry availability refers to the diagrams in this catalog.',
  chartNote: 'The sector marker and track depict an illustrative arrival. Altitude phases are shown where applicable.',
};

import { projectLocal } from '../geography.js';
import { buildRoute, entries, makeRunway, optionsFor, runwayEnd, sectors } from './atf.js?v=4';

const origin = { lat: 44 + 9 / 60 + 29 / 3600, lon: -(81 + 3 / 60 + 48 / 3600) };
const localPoint = (lat, lon) => projectLocal(origin, lat, lon);

// Pavement ends estimated from Geospatial Ontario imagery and scaled to CFS lengths.
const south = localPoint(44.152557, -81.062847);
const north = runwayEnd(south, localPoint(44.163460, -81.062191), 4001);
const west = localPoint(44.157096, -81.067977);
const east = runwayEnd(west, localPoint(44.157906, -81.058514), 2502);
const displacementFt = { '09': 331, '27': 120 };

const runways = {
  '01': makeRunway(south, north, 12, 'L'),
  '09': makeRunway(west, east, 93, 'R', displacementFt['09']),
  '19': makeRunway(north, south, 192, 'R'),
  '27': makeRunway(east, west, 273, 'L', displacementFt['27']),
};

function routeFor(arrival, runwayId, entry) {
  const route = buildRoute(arrival, runways[runwayId], entry);
  route.conditions.push(
    'CYHS CFS edition reviewed · 29 Oct to 24 Dec 2026. Runways 09 and 19 have published right-hand circuits.',
    'The CFS lists an aerodrome traffic frequency (ATF) of 122.8 MHz within 5 NM up to 3,900 ft ASL, with limited-hours UNICOM.',
    'The CFS cautions that wildlife is frequently on the runway.',
    'No CYHS-specific supplement was identified in the AIP Canada checklist for 26 Nov to 10 Dec 2026.',
  );
  if (displacementFt[runwayId]) {
    route.conditions.push(`The CFS lists a ${displacementFt[runwayId]} ft displaced landing threshold for runway ${runwayId}.`);
  }
  return route;
}

export const cyhs = {
  id: 'CYHS',
  name: 'Hanover / Saugeen',
  origin,
  elevationFtAsl: 940,
  operations: 'Saugeen Municipal Airport · Uncontrolled / ATF',
  arrivalLabel: 'Arrival sector',
  arrivals: sectors,
  runwayIds: ['01', '09', '19', '27'],
  runways,
  strips: [runways['01'], runways['09']],
  entries,
  defaultScenario: { arrival: 'E', runway: '19', entry: 'MFC' },
  defaultEntry: () => 'MFC',
  optionsFor: (arrival, runwayId) => optionsFor(arrival, runways[runwayId]),
  routeFor,
  note: 'Compass sectors are illustrative. Entry availability refers to the diagrams in this catalog.',
  chartNote: 'The arrival tracks are schematic. Altitude phases are shown where applicable.',
};

import { projectLocal } from '../geography.js';
import { buildRoute, entries, makeRunway, optionsFor, runwayEnd, sectors } from './atf.js?v=4';

const origin = { lat: 42 + 55 / 60 + 35 / 3600, lon: -(80 + 44 / 60 + 49 / 3600) };
const localPoint = (lat, lon) => projectLocal(origin, lat, lon);

// Physical ends estimated from Geospatial Ontario imagery, scaled to CFS lengths.
const end02 = localPoint(42.924550, -80.751640);
const end20 = runwayEnd(end02, localPoint(42.930943, -80.750900), 2348);
const end08 = localPoint(42.922400, -80.756483);
const end26 = runwayEnd(end08, localPoint(42.928433, -80.737667), 5504);
const end14 = localPoint(42.930817, -80.750867);
const end32 = runwayEnd(end14, localPoint(42.926650, -80.744593), 2258);
const displacementFt = { '02': 100, '14': 300, '20': 100, '26': 999, '32': 100 };

const runways = {
  '02': { ...makeRunway(end02, end20, 14, 'L', displacementFt['02']), surface: 'grass' },
  '08': makeRunway(end08, end26, 75, 'L'),
  '14': { ...makeRunway(end14, end32, 140, 'L', displacementFt['14']), surface: 'grass' },
  '20': { ...makeRunway(end20, end02, 194, 'L', displacementFt['20']), surface: 'grass' },
  '26': makeRunway(end26, end08, 255, 'L', displacementFt['26']),
  '32': { ...makeRunway(end32, end14, 320, 'L', displacementFt['32']), surface: 'grass' },
};

function routeFor(arrival, runwayId, entry) {
  const runway = runways[runwayId];
  const route = buildRoute(arrival, runway, entry);
  route.conditions.push(
    'CYTB CFS edition reviewed · 29 Oct to 24 Dec 2026. No right-hand circuits are listed. The examples use the left-hand rule in CAR 602.96(3)(c).',
    'The CFS lists an aerodrome traffic frequency (ATF) of 123.0 MHz within 5 NM up to 3,900 ft ASL, with limited-hours UNICOM.',
    'No CYTB-specific supplement was identified in the AIP Canada checklist for 10 to 24 Dec 2026. Check current NOTAMs for temporary changes.',
  );
  if (runway.surface === 'grass') {
    route.conditions.push('The CFS notes that grass runways 02/20 and 14/32 have no winter maintenance and may be soft in spring or when wet.');
  }
  if (displacementFt[runwayId]) {
    route.conditions.push(`The CFS lists a ${displacementFt[runwayId]} ft displaced landing threshold for runway ${runwayId}.`);
  }
  if (runwayId === '26') {
    route.conditions.push('The CFS cautions about trees east of runway 26.');
  }
  return route;
}

export const cytb = {
  id: 'CYTB',
  name: 'Tillsonburg',
  origin,
  elevationFtAsl: 893,
  operations: 'Tillsonburg Regional Airport · Uncontrolled / ATF',
  arrivalLabel: 'Arrival sector',
  arrivals: sectors,
  runwayIds: ['02', '08', '14', '20', '26', '32'],
  runways,
  strips: [runways['02'], runways['08'], runways['14']],
  entries,
  defaultScenario: { arrival: 'N', runway: '26', entry: 'MFC' },
  defaultEntry: () => 'MFC',
  optionsFor: (arrival, runwayId) => optionsFor(arrival, runways[runwayId]),
  routeFor,
  note: 'Compass sectors are illustrative. Entry availability refers to the diagrams in this catalog.',
  chartNote: 'The arrival tracks are schematic. Green strips indicate grass runways.',
};

import { projectLocal } from '../geography.js';
import { buildRoute, entries, makeRunway, optionsFor, runwayEnd, sectors } from './atf.js?v=4';

const origin = { lat: 44 + 44 / 60 + 39 / 3600, lon: -(81 + 6 / 60 + 31 / 3600) };
const localPoint = (lat, lon) => projectLocal(origin, lat, lon);

// Strip ends estimated from Geospatial Ontario imagery and scaled to CFS lengths.
const end05 = localPoint(44.739150, -81.117417);
const end23 = runwayEnd(end05, localPoint(44.748933, -81.103833), 5028);
const end11 = localPoint(44.743500, -81.110833);
const end29 = runwayEnd(end11, localPoint(44.741133, -81.097867), 3458);
const runways = {
  '05': makeRunway(end05, end23, 54, 'L'),
  '11': { ...makeRunway(end11, end29, 114, 'L'), surface: 'gravel' },
  '23': makeRunway(end23, end05, 234, 'L'),
  '29': { ...makeRunway(end29, end11, 294, 'L'), surface: 'gravel' },
};

// RAC 4.5.2 uses the same entry concepts here as at non-MF aerodromes.
// Only the no-advisory case is illustrated. MF reporting still applies.
function routeFor(arrival, runwayId, entry) {
  const runway = runways[runwayId];
  const route = buildRoute(arrival, runway, entry);
  route.conditions.push(
    'CYVV CFS edition reviewed · 29 Oct to 24 Dec 2026. No right-hand circuits are listed. The examples use left turns under CAR 602.96(3)(c).',
    'The CFS lists a mandatory frequency (MF) of 122.2 MHz within 5 NM up to 3,700 ft ASL. These examples assume no airport advisory information.',
    'CARs 602.97–602.103 require MF procedures. Maintain a listening watch. Broadcast reports to Wiarton traffic in this scenario.',
    'CAR 602.101 requires an arrival report before entering the MF area, at least five minutes beforehand when possible. Include position, altitude, estimated landing time and arrival intentions.',
    'Report your circuit position when joining, then report on downwind if applicable, on final and when clear of the landing surface.',
    'TC AIM 2026-2, RAC 4.5.2 and 4.5.4–4.5.7 · Watch for other VFR traffic and IFR aircraft on straight-in or circling approaches.',
    'The CFS cautions about frequent wildlife on the runway and extensive bird activity from March through November.',
    'No CYVV-specific supplement was identified in the AIP Canada checklist for 10 to 24 Dec 2026. Check current NOTAMs for changes.',
  );
  if (runwayId === '05' || runwayId === '23') {
    route.conditions.push('NOTAM J7505/26, reviewed 16 Dec 2026, reported non-standard markings on runway 05/23.');
  }
  const lightingNotice = {
    '05': 'J7607/26 reported the runway 05 approach lighting system out of service.',
    '11': 'J8118/26 reported the runway 11 wind direction indicator light out of service.',
    '23': 'J8119/26 reported the wind direction indicator light at the runway 23 threshold out of service.',
  };
  if (lightingNotice[runwayId]) {
    route.conditions.push(`At the 16 Dec 2026 review, NOTAM ${lightingNotice[runwayId]}`);
  }
  return route;
}

export const cyvv = {
  id: 'CYVV',
  name: 'Wiarton',
  origin,
  elevationFtAsl: 728,
  operations: 'Wiarton Airport · Uncontrolled / MF',
  arrivalLabel: 'Arrival sector',
  arrivals: sectors,
  runwayIds: ['05', '11', '23', '29'],
  runways,
  strips: [runways['05'], runways['11']],
  entries,
  defaultScenario: { arrival: 'SE', runway: '05', entry: 'MFC' },
  defaultEntry: () => 'MFC',
  optionsFor: (arrival, runwayId) => optionsFor(arrival, runways[runwayId]),
  routeFor,
  note: 'MF 122.2 MHz · These examples assume no airport advisory information. The illustrative sectors start inside the MF area, after the initial arrival report.',
  chartNote: 'The arrival tracks are schematic. The brown strip represents gravel.',
};

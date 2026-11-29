import { points, routes, runways } from './cykf-data.js';

const entries = [
  { id: 'LDW', label: 'Left downwind' },
  { id: 'RDW', label: 'Right downwind' },
  { id: 'LB', label: 'Left base' },
  { id: 'RB', label: 'Right base' },
  { id: 'FINAL', label: 'Final approach' },
];

function optionsFor(arrival, runway) {
  return entries.map(entry => {
    const route = routes[`${arrival}_${runway}_${entry.id}`];
    const opposite = route.side && route.side !== runways[runway].normal;
    const exception = route.kind === 'downwind' ? 'opposite hand' : 'opposite side';
    return {
      ...entry,
      label: opposite ? `${entry.label} · ${exception}` : entry.label,
      summary: route.tag,
    };
  });
}

function routeFor(arrival, runway, entry) {
  const route = routes[`${arrival}_${runway}_${entry}`];
  const rwy = runways[runway];
  const point = points[arrival];
  let description = 'The example connects the checkpoint area to a hypothetical Tower-assigned entry.';
  if (route.crossing) {
    description = 'The example shows a hypothetical Tower-assigned midfield crossing and subsequent downwind join.';
  }
  if (route.reversal) {
    description = 'This example depicts a course reversal outside the circuit as hypothetical positioning for a Tower-assigned entry.';
  }
  if (arrival === 'Maryhill' && runway === '26' && entry === 'RDW') {
    description = 'The sketch starts west of Maryhill and curves left onto the eastbound, north-side right downwind near midfield. This is an opposite-hand example with a specific Tower assignment.';
  }
  if (arrival === 'Sunrise' && runway === '08' && entry === 'FINAL') {
    description = 'The westerly arrival makes a small alignment change onto the extended runway 08 centreline. The example shows a direct intercept of a Tower-assigned final.';
  }

  const omittedLegacyNotePrefixes = [
    'Training geometry',
    'From the Maryhill inbound track',
    'NOT BELOW 2,600 ft ASL',
    'The published inbound route passes one nautical mile WEST',
  ];
  const conditions = [
    'CYKF CFS edition reviewed · 29 Oct to 24 Dec 2026. Runway 32 has a published right-hand circuit.',
    'The CFS lists tower hours of 07:00 to 23:00 local time and a mandatory frequency of 126.0 MHz outside those hours.',
    'The CFS directs VFR arrivals to the Kitchener/Waterloo VFR Terminal Procedures Chart (VTPC). Check the current chart and Tower instructions for routing and altitude.',
    'AIP SUP 107/2025, listed in the 26 Nov to 10 Dec 2026 checklist, identifies a lighted crane up to 1,393 ft ASL. It is 2.2 NM before the runway 08 threshold and 1.2 NM south of the extended centreline.',
    'AIP SUP 114/2026, effective 26 Nov 2026, lists a lighted crane up to 1,447 ft ASL about 3.5 NM southwest of Guelph (CNC4). Check current NOTAMs and chart amendments for any associated procedure changes.',
    ...route.notes.filter(note => !omittedLegacyNotePrefixes.some(prefix => note.startsWith(prefix))),
  ];
  if (runway === '08') {
    conditions.push('The CFS prohibits VFR and IFR training on runway 08 from 21:00 to 07:00 local time.');
  }
  if (arrival === 'Maryhill') {
    conditions.push('The one-nautical-mile offset west of Maryhill in this sketch comes from the November 2023 AIP supplement.');
  }

  const markers = [
    { point: point.xy, label: `${arrival} · ${point.ident}`, style: 'arrival' },
    { point: route.join, style: 'circuit' },
  ];
  if (route.crossing) {
    const midpoint = rwy.threshold.map((value, axis) => (value + rwy.end[axis]) / 2);
    markers.push({ point: midpoint, label: 'Midfield crossing', style: 'crossing', offset: [14, 25] });
  }

  return {
    style: 'atc',
    authority: 'ATC assignment required',
    description,
    arrivalMinimumNote: 'The November 2023 AIP supplement specified a minimum of 2,600 ft ASL on the Maryhill, Sunrise Centre, and Dumfries VFR arrival routes unless advised otherwise by ATC. Check the current Kitchener/Waterloo VTPC and follow Tower instructions.',
    conditions,
    sections: route.sections,
    markers,
  };
}

export const cykf = {
  id: 'CYKF',
  name: 'Waterloo Region',
  // Legacy chart origin, recovered from the published reporting-point coordinates.
  origin: { lat: 43 + 27 / 60 + 39 / 3600, lon: -(80 + 22 / 60 + 43 / 3600) },
  elevationFtAsl: 1054,
  operations: 'Region of Waterloo International Airport · Tower',
  arrivalLabel: 'Reporting point',
  arrivals: [
    { id: 'Maryhill', label: 'Maryhill' },
    { id: 'Sunrise', label: 'Sunrise Centre' },
    { id: 'Dumfries', label: 'Dumfries' },
  ],
  runwayIds: ['08', '14', '26', '32'],
  runways,
  strips: [runways['08'], runways['14']],
  entries,
  defaultScenario: { arrival: 'Sunrise', runway: '08', entry: 'FINAL' },
  defaultEntry: runway => `${runways[runway].normal}DW`,
  optionsFor,
  routeFor,
  note: 'These examples assume the tower is open.',
  chartNote: 'The dashed track is schematic. Use the current VTPC for charted inbound routes.',
};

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

  const conditions = route.notes
    .filter(note => !note.startsWith('Training geometry') && !note.startsWith('From the Maryhill inbound track'))
    .map(note => note.replace(
      'NOT BELOW 2,600 ft ASL on the published CYKF arrival until instructed otherwise; circuit/crossing altitude comes from ATC.',
      'The November 2023 supplement listed 2,600 ft ASL until otherwise instructed by ATC. Check current publications and Tower instructions.',
    ).replace(
      'The published inbound route passes one nautical mile WEST of the Maryhill landmark; the dashed approach is an orientation sketch, not the exact VTPC route.',
      'The November 2023 supplement described the inbound track one nautical mile west of the Maryhill landmark. The dashed track is schematic.',
    ));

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
    conditions,
    sections: route.sections,
    markers,
  };
}

export const cykf = {
  id: 'CYKF',
  name: 'Waterloo Region',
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
  note: 'Each entry is an illustration of a possible Tower assignment. Runway circuit directions shown are from historical references.',
  chartNote: 'The dashed track is schematic. Use the current VTPC for charted inbound routes.',
  sources: [
    {
      title: 'NAV CANADA VFR checkpoint and route supplement',
      date: '2 Nov 2023 · Historical',
      url: 'https://www.navcanada.ca/en/aipsupeng30november2023.pdf',
    },
    {
      title: 'CYKF CFS extract',
      date: '14 May 2026 edition · Expired',
      url: 'https://imageserver.fltplan.com/afd/Canada/14MAY2026/CYKF-2380.PDF',
    },
    {
      title: 'Region of Waterloo airport specifications',
      url: 'https://www.waterlooairport.ca/about-ykf/airport-information/airport-specifications/',
    },
  ],
};

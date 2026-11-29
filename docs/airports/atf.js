// Shared schematic entry geometry for uncontrolled aerodromes.
export const sectors = [
  { id: 'N', label: 'North', angle: 90 },
  { id: 'NE', label: 'Northeast', angle: 45 },
  { id: 'E', label: 'East', angle: 0 },
  { id: 'SE', label: 'Southeast', angle: 315 },
  { id: 'S', label: 'South', angle: 270 },
  { id: 'SW', label: 'Southwest', angle: 225 },
  { id: 'W', label: 'West', angle: 180 },
  { id: 'NW', label: 'Northwest', angle: 135 },
];
export const entries = [
  { id: 'MFC', label: 'Midfield crosswind' },
  { id: 'DW', label: 'Direct downwind' },
  { id: 'FIN', label: 'Straight-in' },
];

const radians = degrees => degrees * Math.PI / 180;
const add = ([ax, ay], [bx, by]) => [ax + bx, ay + by];
const subtract = ([ax, ay], [bx, by]) => [ax - bx, ay - by];
const scale = ([x, y], factor) => [x * factor, y * factor];
const length = vector => Math.hypot(...vector);
const unit = vector => scale(vector, 1 / length(vector));
const left = ([x, y]) => [-y, x];
const dot = ([ax, ay], [bx, by]) => ax * bx + ay * by;
const midpoint = (a, b) => scale(add(a, b), 0.5);
const heading = ([x, y]) => Math.atan2(y, x);
const segment = (style, points) => ({ style, points });
const feetPerNm = 6076.12;

export function runwayEnd(start, approximateEnd, lengthFt) {
  const direction = unit(subtract(approximateEnd, start));
  return add(start, scale(direction, lengthFt / feetPerNm));
}

export function makeRunway(rawThreshold, end, mag, normal, displacedFt = 0) {
  const direction = unit(subtract(end, rawThreshold));
  return {
    rawThreshold,
    threshold: add(rawThreshold, scale(direction, displacedFt / feetPerNm)),
    end,
    direction,
    mag,
    normal,
  };
}

const radius = 0.34;
function arc(start, initialHeading, turn, angle = Math.PI / 2, turnRadius = radius) {
  const samples = Math.ceil(30 * angle / (Math.PI / 2));
  const step = angle / samples;
  let [x, y] = start;
  let course = initialHeading;
  const points = [start];

  for (let index = 0; index < samples; index++) {
    const nextCourse = course + turn * step;
    x += turnRadius / turn * (Math.sin(nextCourse) - Math.sin(course));
    y += turnRadius / turn * (Math.cos(course) - Math.cos(nextCourse));
    points.push([x, y]);
    course = nextCourse;
  }
  return points;
}

function bezier(start, end, startDirection, endDirection, startTangent, endTangent) {
  const distance = length(subtract(end, start));
  const firstControl = add(start, scale(unit(startDirection), Math.max(0.24, distance * startTangent)));
  const secondControl = subtract(end, scale(unit(endDirection), Math.max(0.24, distance * endTangent)));

  return Array.from({ length: 56 }, (_, index) => {
    const t = index / 55;
    const k = 1 - t;
    return start.map((coordinate, axis) => (
      k ** 3 * coordinate + 3 * k * k * t * firstControl[axis]
      + 3 * k * t * t * secondControl[axis] + t ** 3 * end[axis]
    ));
  });
}

function circuitFor(runway) {
  const { threshold, rawThreshold, end, direction } = runway;
  const turn = runway.normal === 'L' ? 1 : -1;
  const active = scale(left(direction), turn);
  const outbound = scale(direction, -1);
  const centre = midpoint(rawThreshold, end);
  const centrelineCorner = subtract(threshold, scale(direction, 1.62));
  const baseCorner = add(centrelineCorner, scale(active, 1.24));
  const join = add(centre, scale(active, 1.24));
  const baseTurnStart = add(baseCorner, scale(direction, radius));
  const baseTurnEnd = subtract(baseCorner, scale(active, radius));
  const finalTurnStart = add(centrelineCorner, scale(active, radius));
  const finalTurnEnd = add(centrelineCorner, scale(direction, radius));
  const finalEnd = add(threshold, scale(direction, 0.025));

  return {
    turn, active, outbound, centre, join, baseTurnStart, finalEnd,
    endOfCircuit: [
      segment('circuit', arc(baseTurnStart, heading(outbound), turn)),
      segment('circuit', [baseTurnEnd, finalTurnStart]),
      segment('circuit', arc(finalTurnStart, heading(scale(active, -1)), turn)),
      segment('final', [finalTurnEnd, finalEnd]),
    ],
  };
}

function approachFor(arrival, runway) {
  const { angle } = sectors.find(sector => sector.id === arrival);
  const course = radians(angle);
  const bearing = [Math.cos(course), Math.sin(course)];
  const active = scale(left(runway.direction), runway.normal === 'L' ? 1 : -1);
  const side = dot(bearing, active);
  const along = dot(bearing, runway.direction);
  const alignment = Math.acos(Math.max(-1, Math.min(1, -along))) * 180 / Math.PI;

  return { bearing, side, direct: side >= 0.25 && along >= -0.55, straight: alignment <= 24 };
}

export function optionsFor(arrival, runway) {
  const { side, direct, straight } = approachFor(arrival, runway);
  let midfieldSummary = 'From non-active side';
  if (side > 0.25) {
    midfieldSummary = 'High overflight first';
  } else if (side >= -0.25) {
    midfieldSummary = 'Position on non-active side';
  }
  const available = [{
    ...entries[0],
    summary: midfieldSummary,
  }];
  if (direct) available.push({ ...entries[1], summary: 'Conditional' });
  if (straight) available.push({ ...entries[2], summary: 'Conditional' });
  return available;
}

function midfieldRoute(start, inbound, bearing, side, circuit) {
  const { centre, active, join, outbound, baseTurnStart, turn, endOfCircuit } = circuit;
  const nonactive = scale(active, -1);
  const gate = add(centre, scale(nonactive, 1.95));
  const corner = subtract(join, scale(active, radius));
  const crossJoin = add(join, scale(outbound, radius));
  const sections = [];
  const markers = [{ point: centre, label: 'Level midfield crossing', style: 'crossing', offset: [13, 28] }];
  const phases = [];

  if (side > 0.25) {
    const turnStart = add(centre, scale(nonactive, 3.35));
    const reversal = arc(turnStart, heading(nonactive), turn, Math.PI, 0.64);
    sections.push(
      segment('high', bezier(start, centre, inbound, nonactive, 0.32, 0.21)),
      segment('high', [centre, turnStart]),
      segment('descent', reversal),
      segment('descent', bezier(reversal.at(-1), gate, active, active, 0.28, 0.32)),
    );
    markers.push({ point: centre, label: 'High overflight', style: 'high', offset: [13, -18] });
    phases.push(
      { style: 'high', text: 'High overflight · Example starts on the circuit side and crosses above the highest circuit altitude in use by at least 500 ft.' },
      { style: 'descent', text: 'Reposition and descend · The example shows a broad turn on the non-active side, clear of the circuit.' },
    );
  } else if (side >= -0.25) {
    const outer = add(add(centre, scale(nonactive, 3.30)), scale(bearing, 1.45));
    sections.push(
      segment('arrival', bezier(start, outer, inbound, nonactive, 0.26, 0.22)),
      segment('arrival', bezier(outer, gate, nonactive, active, 0.30, 0.42)),
    );
  } else {
    sections.push(segment('arrival', bezier(start, gate, inbound, active, 0.33, 0.33)));
  }

  sections.push(
    segment('crossing', [gate, centre, corner]),
    segment('circuit', arc(corner, heading(active), turn)),
    segment('circuit', [crossJoin, baseTurnStart]),
    ...endOfCircuit,
  );
  phases.push(
    { style: 'crossing', text: 'Midfield crossing · The return track crosses level at circuit altitude.' },
    { style: 'circuit', text: 'Circuit · The example turns onto downwind and continues through base to final.' },
  );

  return {
    style: 'recommended',
    authority: 'Recommended entry concept',
    description: side > 0.25
      ? 'This example crosses high from the circuit side, repositions on the non-active side, then returns for a level midfield crossing.'
      : 'This example approaches from the non-active side, crosses midfield at circuit altitude and turns onto downwind.',
    conditions: ['The positioning path is schematic. Traffic, terrain and local procedures affect the actual route.'],
    sections,
    phases,
    markers,
  };
}

function directRoute(start, inbound, runway, circuit) {
  const { outbound, join, baseTurnStart, endOfCircuit } = circuit;
  const preJoin = add(join, scale(runway.direction, 0.85));
  return {
    style: 'conditional',
    authority: 'Conditional entry concept',
    description: 'The approach stays on the circuit side and aligns with downwind before joining the circuit.',
    conditions: ['The direct join depends on confirming there is no conflict with aircraft entering or established in the circuit.'],
    sections: [
      segment('arrival', bezier(start, preJoin, inbound, outbound, 0.33, 0.30)),
      segment('circuit', [preJoin, join]),
      segment('circuit', [join, baseTurnStart]),
      ...endOfCircuit,
    ],
    markers: [{ point: preJoin, style: 'circuit' }],
  };
}

function straightRoute(start, inbound, runway, circuit) {
  const { direction, threshold } = runway;
  const finalStart = subtract(threshold, scale(direction, 3.1));
  return {
    style: 'conditional',
    authority: 'Conditional entry concept',
    description: 'The arrival sector is approximately aligned with the extended runway centreline in this example.',
    conditions: ['Straight-in approaches are discouraged when other aircraft are in the circuit. The example assumes no conflicting traffic.'],
    sections: [
      segment('arrival', bezier(start, finalStart, inbound, direction, 0.27, 0.20)),
      segment('final', [finalStart, circuit.finalEnd]),
    ],
    markers: [],
  };
}

export function buildRoute(arrival, runway, entry) {
  const circuit = circuitFor(runway);
  const { bearing, side } = approachFor(arrival, runway);
  const start = add(circuit.centre, scale(bearing, 4.35));
  const inbound = scale(bearing, -1);

  let route;
  switch (entry) {
    case 'DW':
      route = directRoute(start, inbound, runway, circuit);
      break;
    case 'FIN':
      route = straightRoute(start, inbound, runway, circuit);
      break;
    case 'MFC':
      route = midfieldRoute(start, inbound, bearing, side, circuit);
      break;
  }

  route.markers.unshift({ point: start, label: `From ${arrival}`, style: 'arrival' });
  return route;
}

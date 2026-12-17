import { cygd } from './airports/cygd.js?v=7';
import { cyhs } from './airports/cyhs.js';
import { cykf } from './airports/cykf.js?v=10';
import { cysa } from './airports/cysa.js?v=7';
import { cytb } from './airports/cytb.js';
import { cyvv } from './airports/cyvv.js';
import { createChart, phases, runwayLabel } from './chart.js?v=7';
import { airportImagery } from './imagery.js?v=4';

const airports = { CYKF: cykf, CYSA: cysa, CYGD: cygd, CYHS: cyhs, CYTB: cytb, CYVV: cyvv };
const byId = id => document.getElementById(id);
const controls = {
  airport: byId('airport'),
  arrival: byId('arrival'),
  runway: byId('runway'),
  entry: byId('entry'),
  background: byId('chart-background'),
};
const chart = createChart(byId('map'), byId('map-content'), {
  in: byId('zoom-in'),
  out: byId('zoom-out'),
  reset: byId('reset-view'),
}, {
  layer: byId('map-backdrop'),
  onStatus: showImageryStatus,
});
const backgroundPreference = 'arrival-diagrams.background';
const exampleCircuitHeightFt = 1000;
const formatFeet = new Intl.NumberFormat('en-CA');
let airport = cykf;
let selected = { ...airport.defaultScenario };

function showImageryStatus(status) {
  const messages = {
    loading: 'Loading aerial imagery…',
    unavailable: 'Aerial imagery unavailable. Showing the schematic.',
    outside: 'Outside aerial imagery coverage. Pan back or select Fit.',
  };
  const announcement = byId('imagery-status');
  const message = messages[status] ?? '';
  if (announcement.textContent !== message) announcement.textContent = message;
  byId('imagery-credit').hidden = status !== 'ready';
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function setOptions(select, items, value) {
  select.replaceChildren(...items.map(item => new Option(item.label, item.id)));
  select.value = value;
}

function circuitHand(runway) {
  return runway.normal === 'L' ? 'Left' : 'Right';
}

function updateAirport() {
  byId('airport-type').textContent = airport.operations;
  byId('arrival-label').textContent = airport.arrivalLabel;
  byId('airport-note').textContent = airport.note;
  byId('chart-note').textContent = airport.chartNote;
  setOptions(controls.arrival, airport.arrivals, selected.arrival);
  setOptions(controls.runway, airport.runwayIds.map(id => ({
    id,
    label: `${runwayLabel(id, airport.runways[id])} · ${circuitHand(airport.runways[id])} circuit`,
  })), selected.runway);
}

function updateMatrix() {
  const table = element('table');
  table.createCaption().textContent = `${airport.id} · Runway ${selected.runway}`;
  const headings = table.createTHead().insertRow();
  for (const label of [airport.arrivalLabel, ...airport.entries.map(entry => entry.label)]) {
    const header = element('th', label);
    header.scope = 'col';
    headings.append(header);
  }
  const body = table.createTBody();
  for (const arrival of airport.arrivals) {
    const choices = airport.optionsFor(arrival.id, selected.runway);
    const row = body.insertRow();
    const header = element('th', arrival.label);
    header.scope = 'row';
    row.append(header);
    for (const entry of airport.entries) {
      const cell = row.insertCell();
      const choice = choices.find(option => option.id === entry.id);
      if (!choice) {
        cell.append(element('span', 'Unavailable', 'secondary'));
        continue;
      }
      const button = element('button', choice.summary);
      button.type = 'button';
      button.dataset.arrival = arrival.id;
      button.dataset.entry = entry.id;
      button.setAttribute('aria-label', `${arrival.label}, ${choice.label}: ${choice.summary}`);
      if (selected.arrival === arrival.id && selected.entry === entry.id) {
        button.setAttribute('aria-current', 'true');
      }
      cell.append(button);
    }
  }
  byId('matrix').replaceChildren(table);
}

function render() {
  const options = airport.optionsFor(selected.arrival, selected.runway);
  if (!options.some(option => option.id === selected.entry)) {
    selected.entry = airport.defaultEntry(selected.runway, selected.arrival);
  }
  setOptions(controls.entry, options, selected.entry);

  const arrival = airport.arrivals.find(item => item.id === selected.arrival);
  const entry = airport.entries.find(item => item.id === selected.entry);
  const runway = airport.runways[selected.runway];
  const route = airport.routeFor(selected.arrival, selected.runway, selected.entry);
  const circuitAltitudeFtAsl = airport.elevationFtAsl + exampleCircuitHeightFt;
  const roundedAltitude = Math.round(circuitAltitudeFtAsl / 100) * 100;
  const context = `${airport.id}  ·  ${arrival.label} arrival  ·  RWY ${runwayLabel(selected.runway, runway)}  ·  Example circuit altitude ≈ ${formatFeet.format(roundedAltitude)} ft ASL`;
  byId('scenario-context').textContent = context;
  byId('scenario-title').textContent = entry.label;
  const authority = byId('scenario-status');
  authority.textContent = route.authority;
  authority.dataset.authority = route.style;
  byId('map-description').textContent = `${context}. ${entry.label}. ${route.description} North is up. When zoomed in, drag or use the arrow keys to pan.`;
  byId('route-description').textContent = route.description;
  const conditions = [
    `Runway ${selected.runway} · ${runway.mag}° magnetic in the reference data · ${circuitHand(runway)}-hand normal circuit.`,
    `The example uses the TC AIM light-aeroplane circuit height of ${formatFeet.format(exampleCircuitHeightFt)} ft above the CFS aerodrome elevation of ${formatFeet.format(airport.elevationFtAsl)} ft ASL. The example altitude is rounded to the nearest 100 ft.`,
    ...route.conditions,
  ];
  if (route.arrivalMinimumNote) conditions.unshift(route.arrivalMinimumNote);
  byId('route-conditions').replaceChildren(...conditions.map(condition => element('li', condition)));

  const phaseList = byId('route-phases');
  phaseList.replaceChildren(...(route.phases ?? []).map(phase => {
    const item = element('li', phase.text);
    item.style.setProperty('--phase-color', phases[phase.style].color);
    return item;
  }));
  phaseList.hidden = !route.phases;

  const visiblePhases = new Set(route.sections.map(section => section.style));
  byId('legend').replaceChildren(...Object.entries(phases)
    .filter(([style]) => visiblePhases.has(style))
    .map(([, phase]) => {
      const item = element('li', phase.label);
      item.style.setProperty('--phase-color', phase.color);
      if (phase.dash) item.classList.add('dashed');
      return item;
    }));

  chart.show({
    route,
    runway,
    runwayId: selected.runway,
    strips: airport.strips,
    origin: airport.origin,
    imagery: airportImagery[airport.id],
  });
  updateMatrix();
}

setOptions(controls.airport, Object.values(airports).map(item => ({
  id: item.id,
  label: `${item.id} · ${item.name}`,
})), airport.id);

controls.airport.addEventListener('change', event => {
  airport = airports[event.target.value];
  selected = { ...airport.defaultScenario };
  updateAirport();
  render();
});

for (const key of ['arrival', 'runway', 'entry']) {
  controls[key].addEventListener('change', event => {
    selected[key] = event.target.value;
    render();
  });
}

try {
  const savedBackground = localStorage.getItem(backgroundPreference);
  if (savedBackground === 'aerial' || savedBackground === 'schematic') {
    controls.background.value = savedBackground;
  }
} catch {
  // The chart can use the selected background without browser storage.
}
chart.setBackground(controls.background.value);
controls.background.addEventListener('change', () => {
  chart.setBackground(controls.background.value);
  try {
    localStorage.setItem(backgroundPreference, controls.background.value);
  } catch {
    // The selection remains active while this page is open.
  }
});

byId('matrix').addEventListener('click', event => {
  const button = event.target.closest('button[data-entry]');
  if (!button) return;
  selected.arrival = button.dataset.arrival;
  selected.entry = button.dataset.entry;
  controls.arrival.value = selected.arrival;
  render();
  byId('scenario-title').focus({ preventScroll: true });
  byId('chart').scrollIntoView({ block: 'start' });
});

updateAirport();
byId('explorer').hidden = false;
byId('load-status').hidden = true;
render();

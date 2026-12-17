import { projectLocal } from './geography.js';

function unpaved({ surface }) {
  return surface === 'grass' || surface === 'gravel';
}

export function runwayLabel(id, runway) {
  return unpaved(runway) ? `${id} · ${runway.surface}` : id;
}

export const phases = {
  arrival: { label: 'Illustrative arrival', color: '#7456a9', dash: '8 6' },
  reposition: { label: 'Positioning', color: '#394978' },
  high: { label: 'High overflight', color: '#a84a78', dash: '11 5' },
  descent: { label: 'Reposition and descend', color: '#a96016', dash: '3 5' },
  crossing: { label: 'Midfield crossing', color: '#a55621' },
  circuit: { label: 'Circuit leg', color: '#14649c' },
  final: { label: 'Final', color: '#087763' },
};

function svgElement(parent, name, attrs, text) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [attribute, value] of Object.entries(attrs)) {
    element.setAttribute(attribute, value);
  }
  if (text) element.textContent = text;
  parent.append(element);
  return element;
}

function drawLine(parent, points, attrs) {
  return svgElement(parent, 'polyline', {
    points: points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' '),
    fill: 'none',
    ...attrs,
  });
}

function arrowAtMiddle(parent, points, color) {
  const distances = points.slice(1).map(([x, y], index) => {
    const [originX, originY] = points[index];
    return Math.hypot(x - originX, y - originY);
  });
  const total = distances.reduce((sum, distance) => sum + distance, 0);
  if (total < 30) return;

  let remaining = total * 0.59;
  for (const [index, distance] of distances.entries()) {
    if (distance === 0) continue;
    if (remaining > distance) {
      remaining -= distance;
      continue;
    }
    const [x, y] = points[index];
    const [nextX, nextY] = points[index + 1];
    const dx = (nextX - x) / distance;
    const dy = (nextY - y) / distance;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    svgElement(parent, 'path', {
      d: 'M 7 0 L -5 -5 L -5 5 Z',
      transform: `translate(${x + dx * remaining}, ${y + dy * remaining}) rotate(${angle})`,
      fill: color,
      class: 'track-arrow',
    });
    return;
  }
}

export function createChart(map, content, controls, { layer, onStatus }) {
  let scene;
  let camera;
  let drag;
  let background = 'schematic';
  let asset;
  let image;
  let imageCorners;
  let imageState;

  function syncImagery() {
    const nextAsset = background === 'aerial' ? scene?.imagery : undefined;
    if (asset === nextAsset) return;

    asset = nextAsset;
    image = undefined;
    layer.replaceChildren();
    if (!asset) return;

    const [west, south, east, north] = asset.bounds;
    imageCorners = [projectLocal(scene.origin, north, west), projectLocal(scene.origin, south, east)];
    imageState = 'loading';
    const pendingImage = svgElement(layer, 'image', {
      class: 'map-imagery',
      preserveAspectRatio: 'none',
      visibility: 'hidden',
    });
    image = pendingImage;

    function complete(state) {
      if (image !== pendingImage) return;
      imageState = state;
      render();
    }
    image.addEventListener('load', () => complete('ready'), { once: true });
    image.addEventListener('error', () => complete('unavailable'), { once: true });
    image.setAttribute('href', asset.url);
  }

  function renderImagery(project, width, height) {
    let status = background === 'aerial' ? 'unavailable' : 'schematic';
    if (image) {
      const [[left, top], [right, bottom]] = imageCorners.map(project);
      image.setAttribute('x', left);
      image.setAttribute('y', top);
      image.setAttribute('width', right - left);
      image.setAttribute('height', bottom - top);
      const inView = right > 0 && left < width && bottom > 0 && top < height;
      status = imageState === 'ready' && !inView ? 'outside' : imageState;
      image.setAttribute('visibility', status === 'ready' ? 'visible' : 'hidden');
    }
    onStatus(status);
  }

  function render() {
    if (!scene || !camera) return;

    const { route, runway, runwayId, strips } = scene;
    const { width, height, centre, scale, zoom, pan } = camera;
    const pixelsPerNm = scale * zoom;
    const project = ([x, y]) => [
      width / 2 + (x - centre[0]) * pixelsPerNm + pan[0],
      height / 2 - (y - centre[1]) * pixelsPerNm + pan[1],
    ];
    const [zeroX, zeroY] = project([0, 0]);
    const gridStart = coordinate => ((coordinate % pixelsPerNm) + pixelsPerNm) % pixelsPerNm;

    map.setAttribute('viewBox', `0 0 ${width} ${height}`);
    map.classList.toggle('is-zoomed', zoom > 1);
    controls.out.disabled = zoom === 1;
    controls.reset.disabled = zoom === 1;
    controls.in.disabled = zoom >= 4;
    renderImagery(project, width, height);
    content.replaceChildren();

    const grid = svgElement(content, 'g', { class: 'map-grid' });
    for (let x = gridStart(zeroX); x < width; x += pixelsPerNm) {
      drawLine(grid, [[x, 0], [x, height]], {});
    }
    for (let y = gridStart(zeroY); y < height; y += pixelsPerNm) {
      drawLine(grid, [[0, y], [width, y]], {});
    }

    function drawRunway(strip, state) {
      const surface = unpaved(strip) ? ` ${strip.surface}-runway` : '';
      const ends = [project(strip.rawThreshold ?? strip.threshold), project(strip.end)];
      drawLine(content, ends, { class: `runway ${state}-runway${surface}` });
      return ends;
    }

    for (const strip of strips) drawRunway(strip, 'other');
    const runwayEnds = drawRunway(runway, 'active');
    if (!unpaved(runway)) drawLine(content, runwayEnds, { class: 'runway-centre' });

    const tracks = route.sections.map(({ style, points }) => ({ ...phases[style], points: points.map(project) }));
    for (const track of tracks) {
      drawLine(content, track.points, { class: 'track track-halo' });
    }
    for (const track of tracks) {
      drawLine(content, track.points, {
        class: 'track',
        stroke: track.color,
        ...(track.dash ? { 'stroke-dasharray': track.dash } : {}),
      });
    }
    for (const track of tracks) arrowAtMiddle(content, track.points, track.color);

    const [thresholdX, thresholdY] = project(runway.threshold);
    const [endX, endY] = runwayEnds[1];
    const bearing = Math.atan2(endY - thresholdY, endX - thresholdX) * 180 / Math.PI;
    svgElement(content, 'path', {
      d: 'M0 -7 V7',
      class: 'threshold',
      transform: `translate(${thresholdX},${thresholdY}) rotate(${bearing})`,
    });

    const labelToLeft = x => x > width * 0.54;
    const labels = [];
    const bottomLimit = height - controls.in.offsetHeight - 18;
    function label([x, y], text, [dx, dy], color) {
      const node = svgElement(content, 'text', { class: 'map-label', fill: color }, text);
      const size = node.getComputedTextLength();
      let left = labelToLeft(x) ? x - dx - size : x + dx;
      if (zoom === 1) left = Math.max(5, Math.min(left, width - size - 5));
      const right = left + size;
      let baseline = y + dy;
      // Short runways can put the threshold and both midfield labels on top of each other.
      const overlaps = other => left < other.right + 4 && right + 4 > other.left
        && Math.abs(baseline - other.baseline) < 18;
      while (labels.some(overlaps)) baseline += dy < 0 ? -18 : 18;
      if (zoom === 1 && baseline > bottomLimit) {
        // Reflect the label above its marker, leaving room for the text height.
        baseline = y - dy - 8;
        while (labels.some(overlaps)) baseline -= 18;
      }
      labels.push({ left, right, baseline });
      node.setAttribute('x', left);
      node.setAttribute('y', baseline);
    }

    const labelText = `RWY ${runwayLabel(runwayId, runway)}`;
    // Place the label on the side that slopes away from the extended centreline.
    const risesToRight = (endX - thresholdX) * (endY - thresholdY) < 0;
    const below = risesToRight !== labelToLeft(thresholdX);
    label([thresholdX, thresholdY], labelText, [6, below ? 23 : -13], '#18363d');
    for (const marker of route.markers) {
      const [x, y] = project(marker.point);
      const { color } = phases[marker.style];
      svgElement(content, 'circle', {
        cx: x,
        cy: y,
        r: marker.style === 'high' ? 9 : 5,
        fill: marker.style === 'high' ? 'none' : '#f8fbfa',
        stroke: color,
        'stroke-width': 2,
        ...(marker.style === 'high' ? { 'stroke-dasharray': '3 2' } : {}),
      });
      if (marker.label) label([x, y], marker.label, marker.offset ?? [11, -12], color);
    }

    const northX = width - 27;
    svgElement(content, 'text', { x: northX, y: 25, class: 'map-north', 'text-anchor': 'middle' }, 'N');
    svgElement(content, 'path', {
      d: `M${northX} 56 V31 m-5 7 5 -7 5 7`,
      class: 'map-north-arrow',
    });
    svgElement(content, 'text', { x: 13, y: height - 15, class: 'map-scale' }, 'Grid · 1 NM');
  }

  function fit() {
    if (!scene || !map.clientWidth || !map.clientHeight) return;
    const { route, strips } = scene;
    const points = [
      ...route.sections.flatMap(section => section.points),
      ...route.markers.map(marker => marker.point),
      ...strips.flatMap(strip => [strip.rawThreshold ?? strip.threshold, strip.end]),
    ];
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const width = map.clientWidth;
    const height = map.clientHeight;
    const padding = width < 460 ? 82 : 148;
    // Leave room for the marker radius above the zoom buttons at Fit.
    const verticalPadding = 2 * (controls.in.offsetHeight + 20);
    camera = {
      width,
      height,
      centre: [(minX + maxX) / 2, (minY + maxY) / 2],
      scale: Math.min((width - padding) / (maxX - minX), (height - verticalPadding) / (maxY - minY)),
      zoom: 1,
      pan: [0, 0],
    };
    drag = undefined;
    render();
  }

  function zoomBy(factor) {
    camera.zoom = Math.min(4, Math.max(1, camera.zoom * factor));
    if (camera.zoom === 1) camera.pan = [0, 0];
    render();
  }

  controls.in.addEventListener('click', () => zoomBy(1.4));
  controls.out.addEventListener('click', () => zoomBy(1 / 1.4));
  controls.reset.addEventListener('click', fit);
  map.addEventListener('pointerdown', event => {
    if (camera.zoom <= 1 || event.button !== 0 || drag) return;
    map.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  map.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    camera.pan[0] += event.clientX - drag.x;
    camera.pan[1] += event.clientY - drag.y;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    render();
  });
  map.addEventListener('lostpointercapture', () => { drag = undefined; });
  map.addEventListener('keydown', event => {
    const offsets = { ArrowLeft: [22, 0], ArrowRight: [-22, 0], ArrowUp: [0, 22], ArrowDown: [0, -22] };
    const offset = offsets[event.key];
    if (!offset || camera.zoom <= 1) return;
    event.preventDefault();
    camera.pan = camera.pan.map((position, axis) => position + offset[axis]);
    render();
  });

  new ResizeObserver(() => {
    if (map.clientWidth !== camera?.width || map.clientHeight !== camera?.height) fit();
  }).observe(map);

  return {
    setBackground(mode) {
      background = mode;
      syncImagery();
      render();
    },
    show(nextScene) {
      scene = nextScene;
      syncImagery();
      fit();
    },
  };
}

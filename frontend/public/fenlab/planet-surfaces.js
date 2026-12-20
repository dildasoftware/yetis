// Local equirectangular maps; attribution is in textures/CREDITS.txt.
const planetMaps = {
    earth: '../journey/2k_earth_daymap.jpg',
    mars: '../journey/2k_mars.jpg',
    jupiter: '../journey/2k_jupiter.jpg',
    moon: 'textures/moon.jpg',
    sun: 'textures/sun.jpg',
    mercury: 'textures/mercury.jpg',
    venus: 'textures/venus_atmosphere.jpg',
    saturn: 'textures/saturn.jpg',
    uranus: 'textures/uranus.jpg',
    neptune: 'textures/neptune.jpg'
};
const mapPixels = new Map();
const projections = new Map();
const surfaceFrames = new WeakMap();
const mapWidth = 512;

function loadSurfaceMaps() {
    for (const [id, file] of Object.entries(planetMaps)) {
        const image = new Image();
        image.onload = () => {
            const buffer = document.createElement('canvas');
            buffer.width = mapWidth;
            buffer.height = mapWidth / 2;
            const ctx = buffer.getContext('2d');
            ctx.drawImage(image, 0, 0, buffer.width, buffer.height);
            mapPixels.set(id, ctx.getImageData(0, 0, buffer.width, buffer.height).data);
            paintSurfaces();
        };
        image.src = file;
    }
}

// Project each visible point back to latitude and longitude once per globe size.
function sphereProjection(side) {
    if (projections.has(side)) return projections.get(side);
    const offsets = new Int32Array(side * side).fill(-1);
    for (let y = 0; y < side; y++) {
        const ny = (2 * y + 1) / side - 1;
        const row = Math.floor((0.5 + Math.asin(ny) / Math.PI) * mapWidth / 2);
        for (let x = 0; x < side; x++) {
            const nx = (2 * x + 1) / side - 1;
            const z2 = 1 - nx * nx - ny * ny;
            if (z2 <= 0) continue;
            const column = Math.floor((0.5 + Math.atan2(nx, Math.sqrt(z2)) / (2 * Math.PI)) * mapWidth);
            offsets[y * side + x] = row * mapWidth + column;
        }
    }
    projections.set(side, offsets);
    return offsets;
}

function paintSurfaces() {
    for (const canvas of document.querySelectorAll('canvas[data-surface]')) {
        const pixels = mapPixels.get(canvas.dataset.surface);
        if (!pixels) continue;
        const ctx = canvas.getContext('2d');
        const side = canvas.width;
        let frame = surfaceFrames.get(canvas);
        if (!frame) {
            frame = { image: ctx.createImageData(side, side), shift: -1 };
            surfaceFrames.set(canvas, frame);
        }
        const shift = Math.floor(solarState.angle * 0.65) % mapWidth;
        if (frame.shift === shift) continue;
        frame.shift = shift;
        const offsets = sphereProjection(side);
        for (let i = 0; i < offsets.length; i++) {
            const offset = offsets[i];
            if (offset < 0) continue;
            const column = offset % mapWidth;
            const source = 4 * (offset - column + (column + shift) % mapWidth);
            const dest = 4 * i;
            frame.image.data[dest] = pixels[source];
            frame.image.data[dest + 1] = pixels[source + 1];
            frame.image.data[dest + 2] = pixels[source + 2];
            frame.image.data[dest + 3] = 255;
        }
        ctx.putImageData(frame.image, 0, 0);
    }
}

function surfaceDefs() {
    return `<defs>
        <radialGradient id="globeShade" cx="25%" cy="44%" r="78%">
            <stop stop-color="#fff7d6" stop-opacity=".15"/><stop offset=".43" stop-color="#0d1933" stop-opacity=".03"/>
            <stop offset=".73" stop-color="#050d22" stop-opacity=".53"/><stop offset="1" stop-color="#020613" stop-opacity=".94"/>
        </radialGradient>
        <radialGradient id="starSurface" cx="38%" cy="40%" r="65%">
            <stop stop-color="#fff6b3"/><stop offset=".55" stop-color="#ffc94e"/><stop offset=".94" stop-color="#f18b30"/><stop offset="1" stop-color="#ffca74"/>
        </radialGradient>
        <clipPath id="globeDisc"><circle r="50"/></clipPath>
    </defs>`;
}

function globe(id, x, y, radius, color) {
    const side = radius >= 24 ? 144 : 48;
    const surface = planetMaps[id] ? `<foreignObject x="-50" y="-50" width="100" height="100">
        <canvas xmlns="http://www.w3.org/1999/xhtml" data-surface="${id}" width="${side}" height="${side}" style="display:block;width:100%;height:100%"></canvas>
    </foreignObject>` : '';
    const ring = 'fill="none" stroke="#dbc5a0" stroke-width="8" transform="rotate(-18)"';
    return `<g transform="translate(${x} ${y}) scale(${radius / 50})" pointer-events="none">
        ${id === 'saturn' ? `<ellipse rx="87" ry="19" ${ring}/>` : ''}
        <g clip-path="url(#globeDisc)"><circle r="50" fill="${color}"/>${surface}
            ${id === 'sun' ? '' : `<circle data-shade="${id}" r="50" fill="url(#globeShade)"/>`}
        </g>
        ${id === 'saturn' ? `<path d="M-87 0 A87 19 0 0 0 87 0" ${ring}/>` : ''}
    </g>`;
}

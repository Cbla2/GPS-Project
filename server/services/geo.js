
const EARTH_RADIUS_METERS = 6371000;
const METERS_PER_MILE = 1609.34;

//degree to radians function
function toRadians(degrees) {
    return degrees * Math.PI / 180;
}

function distanceMeters(lat1, lon1, lat2, lon2) {
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon /2) ** 2;

    return 2* EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

function metersToMiles(meters) {
    return meters / METERS_PER_MILE;
}

//Shortest distance from a point to a route line in meters.
function distanceToLineMeters(lat, lon, line) {
    let shortest = Infinity;

    for(let i = 0; i < line.length - 1; i++) {
        const [lon1, lat1] = line[i];
        const [lon2, lat2] = line[i + 1];

        const metersPerDegLat = 111320;
        const metersPerDegLon = 111320 * Math.cos(toRadians(lat));
        const ax = (lon1 - lon) * metersPerDegLon, ay = (lat1 - lat) * metersPerDegLat;
        const bx = (lon2 - lon) * metersPerDegLon, by = (lat2 - lat) * metersPerDegLat;
        const dx = bx - ax, dy = by - ay;
        const lengthSquared = dx * dx + dy * dy;
        let t = lengthSquared === 0 ? 0 : -(ax * dx + ay * dy) / lengthSquared;
        t = Math.max(0, Math.min(1, t));

        const closestX = ax + t * dx, closestY = ay + t * dy;
        shortest = Math.min(shortest, Math.sqrt(closestX * closestX + closestY * closestY));
    }

    return shortest;
}

function boundingBox(line, paddingMeters) {
    const lats = line.map(point => point[1]);
    const lons = line.map(point => point[0]);

    const north = Math.max(...lats);
    const south = Math.min(...lats);

    const padLat = paddingMeters / 111320;
    const padLon = paddingMeters / (111320 * Math.cos(toRadians((north + south) / 2)));

    return {
        north: north + padLat,
        south: south - padLat,
        east: Math.max(...lons) + padLon,
        west: Math.min(...lons) - padLon
    };
}

module.exports = { distanceMeters, metersToMiles, distanceToLineMeters, boundingBox };


//Test
if (require.main === module) {
    const meters = distanceMeters(39.0062, -77.4286, 38.8304, -77.3083);
    console.log("Sterling to GMU:", Math.round(meters), "m =", metersToMiles(meters).toFixed(1), "mi");

    const line = [[-77.40, 38.90], [-77.30, 38.90]];
    console.log("Point to line:", Math.round(distanceToLineMeters(38.901, -77.35, line)), "m");

    console.log("Box around line:", boundingBox(line, 100));
}
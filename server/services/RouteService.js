const { distanceToLineMeters, boundingBox } = require("./geo");

const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";
const CAMERA_DISTANCE_METERS = 50;   // a camera counts if it is this close to the road

class RouteService {
    constructor(routeRepository, cameraRepository) {
        this.routeRepository = routeRepository;
        this.cameraRepository = cameraRepository;
    }

    rankRoutes() {
        const routes = this.routeRepository.getAllRoutes();

        if(routes.length === 0) {
            return { error: "Routes not found", status: 404 };
        }

        const rankedRoutes = routes.map(route => {
            const cameraCount = this.cameraRepository.countInArea(route.north, route.south, route.east, route.west);

            return {
                id: route.id,
                name: route.name,
                minutes: route.minutes,
                road: route.road,
                north: route.north,
                south: route.south,
                east: route.east,
                west: route.west,
                cameraCount: cameraCount
            };
        });

        //Fewest cameras first. Ties go to shorter drive time
        rankedRoutes.sort((a,b) => {
            if(a.cameraCount !== b.cameraCount) {
                return a.cameraCount - b.cameraCount;
            }
            return a.minutes - b.minutes;
        });

        rankedRoutes.forEach((route,index) => {
            route.recommended = index === 0;
        });

        return {
            status: 200,
            routes: rankedRoutes
        };
    }

    getDestinations() {
        return { status: 200, destinations: this.routeRepository.getAllDestinations() };
    }

    async getFewestCameraRoutes(fromLat, fromLon, destinationId) {
        const lat = Number(fromLat);
        const lon = Number(fromLon);

        // Rule 1: the starting location must be real numbers
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            return { error: "Invalid starting location", status: 400 };
        }

        // Rule 2: the destination must exist in the database
        const destination = this.routeRepository.findDestinationById(Number(destinationId));
        if (!destination) {
            return { error: "Destination not found", status: 404 };
        }

        // Get up to 3 real driving routes from OSRM
        const url = `${OSRM_URL}/${lon},${lat};${destination.longitude},${destination.latitude}` +
                    "?alternatives=true&overview=full&geometries=geojson";
        let data;
        try {
            const response = await fetch(url);
            data = await response.json();
        } catch (error) {
            return { error: "Routing service unavailable", status: 502 };
        }

        if (!data.routes || data.routes.length === 0) {
            return { error: "No routes found", status: 404 };
        }

        // Rule 3: count the cameras within 50 m of each route's road
        const routes = data.routes.slice(0, 3).map((osrmRoute, index) => {
            const line = osrmRoute.geometry.coordinates;
            const box = boundingBox(line, 100);
            const nearby = this.cameraRepository.findInArea(box.north, box.south, box.east, box.west, 5000);
            const cameraCount = nearby.filter(camera =>
                distanceToLineMeters(camera.latitude, camera.longitude, line) <= CAMERA_DISTANCE_METERS
            ).length;

            return {
                name: `Route ${index + 1}`,
                minutes: Math.round(osrmRoute.duration / 60),
                miles: Number((osrmRoute.distance / 1609.34).toFixed(1)),
                cameraCount,
                north: box.north,
                south: box.south,
                east: box.east,
                west: box.west
            };
        });

        // Rule 4: fewest cameras first; ties go to the shorter drive time
        routes.sort((a, b) => {
            if (a.cameraCount !== b.cameraCount) {
                return a.cameraCount - b.cameraCount;
            }
            return a.minutes - b.minutes;
        });

        routes.forEach((route, index) => {
            route.recommended = index === 0;
        });

        return { status: 200, destination: destination.name, routes };
    }
}

module.exports = RouteService;
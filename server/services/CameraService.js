
function toCompass(direction) {
  if (!direction) return "Unknown";
  const degrees = parseFloat(direction);
  if (Number.isNaN(degrees)) return direction;   // already text, like "N"
  const names = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return `${names[index]} (${degrees}°)`;
}

const MAX_SPAN = 1.0;
const MAX_MARKERS = 2000;

class CameraService {
    constructor(cameraRepository) {
        this.cameraRepository = cameraRepository;
    }


    getCameraDetails(id) {
        const cameraId = Number(id);

        if(!Number.isInteger(cameraId) || cameraId <= 0) {
            return { error: "Invalid camera ID", status: 400 };
            }

            const camera = this.cameraRepository.findById(cameraId);

            if(!camera) {
                return { error: "Camera not found", status: 404 };
            }

            return {
                status: 200,
                camera: {
                id: camera.id,
                title: camera.manufacturer ? `${camera.manufacturer} ALPR camera` : "ALPR camera",
                operator: camera.operator || "Unknown operator",
                location: `${camera.latitude.toFixed(5)}, ${camera.longitude.toFixed(5)}`,
                facing: toCompass(camera.direction),
                source: camera.source
                }
            };
        }

        getCamerasInArea(north, south, east, west) {
            const n = Number(north), s = Number(south), e = Number(east), w = Number(west);

            if ([n, s, e, w].some(value => Number.isNaN(value))) {
      return { error: "Map area is required", status: 400 };
    }

    if (n <= s || e <= w) {
      return { error: "Invalid map area", status: 400 };
    }

    const count = this.cameraRepository.countInArea(n, s, e, w);


    if (n - s > MAX_SPAN || e - w > MAX_SPAN) {
      return { status: 200, count, cameras: [], message: "Zoom in to see cameras" };
    }

    const cameras = this.cameraRepository.findInArea(n, s, e, w, MAX_MARKERS);
    return { status: 200, count, cameras, message: `${count} cameras in view` };
  }
    
    getNearbyCameras(latitude, longitude, search = "", radius = 5, operator = "all") {

    const lat = Number(latitude);
    const lon = Number(longitude);
    const miles = Number(radius);

    if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
        !Number.isFinite(miles) || miles <= 0) {
        return { error: "Invalid location or radius", status: 400 };
    }

    const latDelta = miles/69;
    const lonDelta = miles / (69 * Math.cos(lat * Math.PI / 180));
    let cameras = this.cameraRepository.findInArea(lat + latDelta, lat - latDelta, lon + lonDelta, lon - lonDelta, 5000);
    // Search by operator or manufacturer
    search = search.toLowerCase().trim();

    cameras = cameras.filter(camera =>
        (camera.operator || "").toLowerCase().includes(search) ||
        (camera.manufacturer || "").toLowerCase().includes(search)
    );

    cameras = cameras.filter(camera => {
    const name = (camera.operator || "").trim().toLowerCase();
    const known = name !== "" &&
                  name !== "unknown" &&
                  name !== "unknown operator";

    if (operator === "known") return known;
    if (operator === "unknown") return !known;

    return true;
});

    
    cameras = cameras.map(camera => {
        const toRad = value => value * Math.PI / 180;

        const dLat = toRad(camera.latitude - lat);
        const dLon = toRad(camera.longitude - lon);

        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat)) *
            Math.cos(toRad(camera.latitude)) *
            Math.sin(dLon / 2) ** 2;

        const distance = 3959 * 2 *
            Math.asin(Math.sqrt(Math.min(1, a)));

        return { ...camera, distance };
    });


    cameras = cameras.filter(camera => camera.distance <= miles);

    cameras.sort((a, b) => a.distance - b.distance);
    const count = cameras.length;
    cameras = cameras.slice(0, 50);

    return {
        status: 200,
        count,
        cameras
    };
}    
        
    getCameraCounts(route) {
        const mapTotal  = this.cameraRepository.countAll();
        const routeTotal = route ? this.cameraRepository.countByRoute(route) : null;            
        return {
                status: 200,
                counts: {
                    mapTotal,
                    route,
                    routeTotal,
                    countLabel: routeTotal != null ? `${routeTotal} cameras on ${route}` : `${mapTotal} cameras on map`
                }
            }
             
        }
    }

    module.exports = CameraService;

    if(require.main === module) {
        const db = require("../db/database");
        const CameraRepository = require("../repositories/CameraRepository");
        const service = new CameraService(new CameraRepository(db));

        console.log(service.getCameraDetails(2));
        console.log(service.getCameraDetails(99));
        console.log(service.getCameraDetails("abc"));
    }

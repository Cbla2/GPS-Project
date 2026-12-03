
const Database = require("better-sqlite3");
const path = require("path");

//Opens the database file inside server
const db = new Database(path.join(__dirname, "flocker.db"));

//If camera tables do no exist, create them.
db.exec(`
    CREATE TABLE IF NOT EXISTS cameras (
        id  INTEGER PRIMARY KEY,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        operator TEXT,
        direction TEXT,
        manufacturer TEXT,
        source TEXT NOT NULL DEFAULT 'OpenStreetMap'
        )
    `);

//Look cameras up by location.
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_cameras_location ON cameras (latitude, longitude)
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
    
    )
`);

//User reports on whether a camera is still there ("present" or "removed")
db.exec(`
    CREATE TABLE IF NOT EXISTS camera_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    camera_id INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present', 'removed')),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

const routeColumns = db.prepare("PRAGMA table_info(routes)").all().map(column => column.name);
if (routeColumns.length > 0 && !routeColumns.includes("north")) {
    db.exec("DROP TABLE routes");
}

db.exec(`

    CREATE TABLE IF NOT EXISTS routes (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    road TEXT NOT NULL,
    north REAL NOT NULL,
    south REAL NOT NULL,
    east REAL NOT NULL,
    west REAL NOT NULL
    )
`);

const routeCount = db.prepare("SELECT COUNT(*) AS n FROM routes").get().n;

if (routeCount === 0) {
  const insertRoute = db.prepare(`
    INSERT INTO routes (id, name, minutes, road, north, south, east, west)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertRoute.run(1, "Route 28", 18, "Route 28", 39.03, 38.84, -77.42, -77.46);
    insertRoute.run(2, "Fairfax County Pkwy", 24, "Fairfax County Pkwy", 39.02, 38.84, -77.33, -77.40);
    insertRoute.run(3, "Route 50", 27, "Route 50", 38.90, 38.85, -77.30, -77.45);
}

//Destinations users can get routes to

db.exec(`

    CREATE TABLE IF NOT EXISTS destinations (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL
    )
`)

const destinationCount = db.prepare("SELECT COUNT(*) AS n FROM destinations").get().n;

if (destinationCount === 0) {
    const insertDestination = db.prepare("INSERT INTO destinations (id, name, latitude, longitude) VALUES (?, ?, ?, ?)");
    insertDestination.run(1, "George Mason University", 38.8304, -77.3083);
    insertDestination.run(2, "Fair Oaks Mall", 38.8615, -77.3570);
    insertDestination.run(3, "Dulles Airport", 38.9531, -77.4565);
}
    module.exports = db;
    

    //For testing. Will only run when you run this file.
    if (require.main === module) {
        console.log("Cameras in database:", db.prepare("SELECT COUNT(*) AS n FROM cameras").get().n);
        console.log("Routes in database:", db.prepare("SELECT COUNT(*) AS n FROM routes").get().n);
    }

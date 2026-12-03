class ReportRepository {
    constructor(db) {
        this.db = db;
    }


save(cameraId, status) {
  const result = this.db.prepare("INSERT INTO camera_reports (camera_id, status) VALUES (?, ?)").run(cameraId, status);
  return this.findById(result.lastInsertRowid);
}

findById(id) {
  return this.db.prepare("SELECT * FROM camera_reports WHERE id = ?").get(id);
}

//find newest report for a camera
findLatest(cameraId) {
  return this.db.prepare("SELECT * FROM camera_reports WHERE camera_id = ? ORDER BY id DESC LIMIT 1").get(cameraId);
}

//how many present + removed reports that a camera has
countByStatus(cameraId) {
  return this.db.prepare("SELECT status, COUNT(*) AS n FROM camera_reports WHERE camera_id = ? GROUP BY status").all(cameraId);
}
}
  

module.exports = ReportRepository;

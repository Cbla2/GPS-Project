const VALID_STATUSES = ["present", "removed"];

class ReportService {
    constructor(reportRepository, cameraRepository) {
        this.reportRepository = reportRepository;
        this.cameraRepository = cameraRepository;
    }

    //checks the camera id and that the camera exists in the first place
    checkCamera(id) {
        const cameraId = Number(id);
        if (!Number.isInteger(cameraId) || cameraId <= 0) {
            return { error: "Invalid camera ID", status: 400 };
        }
        if (!this.cameraRepository.findById(cameraId)) {
            return { error: "Camera not found", status: 404 };
        }
        return { cameraId };
    }

    saveReport(id, status) {
        const cameraId = Number(id);
        if (!Number.isInteger(cameraId) || cameraId <= 0) {
            return { error: "Invalid camera ID", status: 400 };
        }
        if (typeof status !== "string" || !VALID_STATUSES.includes(status)) {
            return { error: 'Status must be "present" or "removed"', status: 400 };
        }
        const check = this.checkCamera(cameraId);
        if (check.error) return check;
        const report = this.reportRepository.save(cameraId, status);
        const result = this.getReports(cameraId);
        return {
            status: 201,
            report: {
                id: report.id,
                cameraId: report.camera_id,
                status: report.status,
                createdAt: report.createdAt,
            },
            cameraId: result.cameraId,
            latest: result.latest,
            counts: result.counts
        };
    }

    //latest status and how many of each kind of report
    getReports(id) {
        const check = this.checkCamera(id);
        if (check.error) return check;

        const cameraId = check.cameraId;
        const latest = this.reportRepository.findLatest(cameraId);
        const counts = { present: 0, removed: 0, total: 0 };
        for (const row of this.reportRepository.countByStatus(cameraId)) {
            counts[row.status] = row.n;
            counts.total += row.n;
        }

        return {
            status: 200,
            cameraId,
            latest: latest ? {id: latest.id, status: latest.status, createdAt: latest.created_at }: null,
            counts
        };
    }
}
        

module.exports = ReportService;

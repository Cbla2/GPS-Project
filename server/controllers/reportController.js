const express = require("express");

function createReportController(reportService) {
  const router = express.Router();

  router.post("/:id/reports", (req, res) => {
    const result = reportService.saveReport(req.params.id, req.body?.status);
  
    if (result.error) {
      return res.status(result.status).json({ error: result.error })
    }
    res.status(result.status).json({ report: result.report, cameraId: result.cameraId, latest: result.latest, counts: result.counts });
  });

  router.get("/:id/reports", (req, res) => {
    const result = reportService.getReports(req.params.id);

    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ cameraId: result.cameraId, latest: result.latest, counts: result.counts });
  });

  return router;
}

module.exports = createReportController;

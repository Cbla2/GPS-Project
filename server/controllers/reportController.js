const express = require("express");

function createReportController(reportService) {
  const router = express.Router();

  router.post("/", (req, res) => {
    const result = reportService.saveReport(req.body.destination);
  
    if (result.error) {
      return res.status(result.status).json({ error: result.error })
    }
    res.json(result.report);
    });

  router.get("/recent", (req, res) => {
    const result = reportService.getRecentReports();

    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json(result.reports);
  });

  return router;
}

module.exports = createReportController;

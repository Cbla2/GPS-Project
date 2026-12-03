class ReportService {
    constructor(reportRepository) {
        this.reportRepository = reportRepository;
    }


    saveReport(destination) {
      if (typeof destination !== "string") {
        return { error: "Destination is required", status: 400 };
      }
      destination = destination.trim();
      
      if (destination === "") {
        return { error: "Destination is required", status: 400 };
      }

      if(destination.length > 400) {
        return { error: "Destination is too long", status: 400 };
      }
      const report = this.reportRepository.save(destination);
      this.reportRepository.deleteOlderThan(5);
      return {
        status: 200,
        report: {
          id: report.id,
          destination: report.destination,
          createdAt: report.created_at
        }
      };
    }

    getRecentReports() {
      const reports = this.reportRepository.findRecent(5);
      return {
        status: 200,
        reports: reports.map(report => ({
          id: report.id,
          destination: report.destination,
          createdAt: report.created_at
        }))
      };
    }
}
        

  module.exports= ReportService;
  
    if(require.main === module) {
        const db = require("../db/database");
        const ReportRepository = require("../repositories/ReportRepository");
        const service = new ReportService(new ReportRepository(db));

        console.log(service.saveReport(""));
        console.log(service.saveReport("somewhere"));
        console.log(service.getRecentReports());
    }

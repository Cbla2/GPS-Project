const express = require("express");

function createRouteController(routeService) {
  const router = express.Router();

  router.get("/", (req, res) => {
    const result = routeService.rankRoutes();

    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json(result.routes);
  });

  router.get("/destinations", (req, res) => {
    res.json(routeService.getDestinations().destinations);
  });

   router.get("/fewest", async (req, res) => {
    const { fromLat, fromLon, destinationId } = req.query;
    const result = await routeService.getFewestCameraRoutes(fromLat, fromLon, destinationId);

    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ destination: result.destination, routes: result.routes });
  });

  return router;
}

module.exports = createRouteController;

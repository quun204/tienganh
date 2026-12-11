const ServiceRegistryModel = require('../models/ServiceRegistryModel');
const ApiResponseView = require('../views/ApiResponseView');

class GatewayController {
  static health(req, res) {
    return ApiResponseView.ok(res, {
      status: 'healthy',
      uptimeSeconds: Math.round(process.uptime()),
    });
  }

  static async servicesStatus(req, res) {
    try {
      const services = await ServiceRegistryModel.getAllStatuses();
      const onlineCount = services.filter((s) => s.status === 'online').length;
      return ApiResponseView.ok(res, {
        gateway: { name: 'api-gateway', status: 'online' },
        onlineCount,
        totalCount: services.length,
        services,
      });
    } catch (err) {
      return ApiResponseView.error(res, err.message, 500);
    }
  }

  static async dashboardSummary(req, res) {
    try {
      const summary = await ServiceRegistryModel.getDashboardSummary();
      return ApiResponseView.ok(res, summary);
    } catch (err) {
      return ApiResponseView.error(res, err.message, 500);
    }
  }
}

module.exports = GatewayController;

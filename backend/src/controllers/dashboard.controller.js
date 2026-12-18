const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const dashboardService = require('../services/dashboard.service');
const reportsService = require('../services/reports.service');

const getOverview = asyncHandler(async (req, res) => {
  const overview = await dashboardService.getOverview(req.user);
  return sendSuccess(res, { data: overview });
});

const getReports = asyncHandler(async (_req, res) => {
  const reports = await reportsService.getAllReports();
  return sendSuccess(res, { data: reports });
});

module.exports = {
  getOverview,
  getReports,
};

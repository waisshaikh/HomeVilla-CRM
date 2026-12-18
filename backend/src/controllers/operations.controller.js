const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const operationsService = require('../services/operations.service');
const { PERMISSIONS, ROLES } = require('../config/permissions');

const listSiteVisits = asyncHandler(async (req, res) => {
  const canViewAll =
    req.user.role === ROLES.SUPER_ADMIN ||
    (req.user.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);
  const filter = canViewAll ? {} : { assignedEmployee: req.user.id };
  const visits = await operationsService.listSiteVisits(filter);
  return sendSuccess(res, { data: visits });
});

const createSiteVisit = asyncHandler(async (req, res) => {
  const visit = await operationsService.createSiteVisit(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Site visit scheduled', data: visit });
});

const updateSiteVisit = asyncHandler(async (req, res) => {
  const visit = await operationsService.updateSiteVisit(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Site visit updated', data: visit });
});

const listTasks = asyncHandler(async (req, res) => {
  const canViewAll =
    req.user.role === ROLES.SUPER_ADMIN ||
    (req.user.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);
  const filter = canViewAll ? {} : { assignedTo: req.user.id };
  const tasks = await operationsService.listTasks(filter);
  return sendSuccess(res, { data: tasks });
});

const createTask = asyncHandler(async (req, res) => {
  const task = await operationsService.createTask(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Task created', data: task });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await operationsService.updateTask(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Task updated', data: task });
});

const listProjects = asyncHandler(async (_req, res) => {
  const [projects, developers] = await Promise.all([
    operationsService.listProjects(),
    operationsService.listDevelopers(),
  ]);
  return sendSuccess(res, { data: { projects, developers } });
});

const createProject = asyncHandler(async (req, res) => {
  const project = await operationsService.createProject(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Project created', data: project });
});

const createDeveloper = asyncHandler(async (req, res) => {
  const developer = await operationsService.createDeveloper(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Developer created', data: developer });
});

const listOwners = asyncHandler(async (_req, res) => {
  const owners = await operationsService.listOwners();
  return sendSuccess(res, { data: owners });
});

const createOwner = asyncHandler(async (req, res) => {
  const owner = await operationsService.createOwner(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Owner profile created', data: owner });
});

const listChannelPartners = asyncHandler(async (_req, res) => {
  const partners = await operationsService.listChannelPartners();
  return sendSuccess(res, { data: partners });
});

const createChannelPartner = asyncHandler(async (req, res) => {
  const partner = await operationsService.createChannelPartner(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Channel partner created', data: partner });
});

const listBookings = asyncHandler(async (_req, res) => {
  const bookings = await operationsService.listBookings();
  return sendSuccess(res, { data: bookings });
});

const createBooking = asyncHandler(async (req, res) => {
  const booking = await operationsService.createBooking(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Booking recorded', data: booking });
});

const updateBooking = asyncHandler(async (req, res) => {
  const booking = await operationsService.updateBooking(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Booking updated', data: booking });
});

const getRentals = asyncHandler(async (_req, res) => {
  const rentals = await operationsService.getRentalsOverview();
  return sendSuccess(res, { data: rentals });
});

const createRentalAgreement = asyncHandler(async (req, res) => {
  const agreement = await operationsService.createRentalAgreement(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Rental agreement recorded', data: agreement });
});

const createMaintenanceTicket = asyncHandler(async (req, res) => {
  const ticket = await operationsService.createMaintenanceTicket(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Maintenance ticket logged', data: ticket });
});

const updateMaintenanceTicket = asyncHandler(async (req, res) => {
  const ticket = await operationsService.updateMaintenanceTicket(req.params.id, req.body);
  return sendSuccess(res, { message: 'Maintenance ticket updated', data: ticket });
});

const listDocuments = asyncHandler(async (req, res) => {
  const docs = await operationsService.listDocuments(req.user);
  return sendSuccess(res, { data: docs });
});

const uploadDocument = asyncHandler(async (req, res) => {
  const doc = await operationsService.createDocument(req.body, req.file, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Document stored securely', data: doc });
});

const downloadDocument = asyncHandler(async (req, res) => {
  const { doc, filePath } = await operationsService.resolveDocumentFilePath(req.params.id, req.user);
  return res.download(filePath, doc.originalName);
});

const getAttendance = asyncHandler(async (req, res) => {
  const data = await operationsService.getAttendanceBoard(req.user);
  return sendSuccess(res, { data });
});

const checkIn = asyncHandler(async (req, res) => {
  const record = await operationsService.checkIn(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Checked in', data: record });
});

const checkOut = asyncHandler(async (req, res) => {
  const record = await operationsService.checkOut(req.user);
  return sendSuccess(res, { message: 'Checked out', data: record });
});

const createLeaveRequest = asyncHandler(async (req, res) => {
  const leave = await operationsService.createLeaveRequest(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Leave request submitted', data: leave });
});

const reviewLeaveRequest = asyncHandler(async (req, res) => {
  const leave = await operationsService.reviewLeaveRequest(req.params.id, req.body.status, req.user);
  return sendSuccess(res, { message: 'Leave request updated', data: leave });
});

const listAuctions = asyncHandler(async (_req, res) => {
  const auctions = await operationsService.listAuctions();
  return sendSuccess(res, { data: auctions });
});

const createAuction = asyncHandler(async (req, res) => {
  const auction = await operationsService.createAuction(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Auction property added', data: auction });
});

const listWhatsApp = asyncHandler(async (_req, res) => {
  const messages = await operationsService.listWhatsAppMessages();
  return sendSuccess(res, { data: messages });
});

const sendWhatsAppMock = asyncHandler(async (req, res) => {
  const msg = await operationsService.sendWhatsAppMock(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Logged in mock inbox (WhatsApp Business API NOT CONFIGURED)',
    data: msg,
  });
});

const listMarketing = asyncHandler(async (_req, res) => {
  const campaigns = await operationsService.listMarketingCampaigns();
  return sendSuccess(res, { data: campaigns });
});

const createMarketing = asyncHandler(async (req, res) => {
  const campaign = await operationsService.createMarketingCampaign(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Campaign created', data: campaign });
});

const listSupportTickets = asyncHandler(async (_req, res) => {
  const tickets = await operationsService.listSupportTickets();
  return sendSuccess(res, { data: tickets });
});

const createSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await operationsService.createSupportTicket(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Support ticket created', data: ticket });
});

module.exports = {
  listSiteVisits,
  createSiteVisit,
  updateSiteVisit,
  listTasks,
  createTask,
  updateTask,
  listProjects,
  createProject,
  createDeveloper,
  listOwners,
  createOwner,
  listChannelPartners,
  createChannelPartner,
  listBookings,
  createBooking,
  updateBooking,
  getRentals,
  createRentalAgreement,
  createMaintenanceTicket,
  updateMaintenanceTicket,
  listDocuments,
  uploadDocument,
  downloadDocument,
  getAttendance,
  checkIn,
  checkOut,
  createLeaveRequest,
  reviewLeaveRequest,
  listAuctions,
  createAuction,
  listWhatsApp,
  sendWhatsAppMock,
  listMarketing,
  createMarketing,
  listSupportTickets,
  createSupportTicket,
};

const express = require('express');
const ops = require('../controllers/operations.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/rbac.middleware');
const { requireFields } = require('../middlewares/validate.middleware');
const { uploadPrivateDocument } = require('../middlewares/upload.middleware');
const { PERMISSIONS } = require('../config/permissions');

const router = express.Router();

// Site Visits
router.get('/site-visits', authenticate, requirePermission(PERMISSIONS.VISITS_VIEW), ops.listSiteVisits);
router.post('/site-visits', authenticate, requirePermission(PERMISSIONS.VISITS_MANAGE), requireFields(['leadId', 'scheduledAt']), ops.createSiteVisit);
router.patch('/site-visits/:id', authenticate, requirePermission(PERMISSIONS.VISITS_MANAGE), ops.updateSiteVisit);

// Tasks
router.get('/tasks', authenticate, requirePermission(PERMISSIONS.TASKS_VIEW), ops.listTasks);
router.post('/tasks', authenticate, requirePermission(PERMISSIONS.TASKS_MANAGE), requireFields(['title']), ops.createTask);
router.patch('/tasks/:id', authenticate, requirePermission(PERMISSIONS.TASKS_MANAGE), ops.updateTask);

// Projects & Developers
router.get('/projects', authenticate, requirePermission(PERMISSIONS.PROJECTS_VIEW), ops.listProjects);
router.post('/projects', authenticate, requirePermission(PERMISSIONS.PROJECTS_MANAGE), requireFields(['name', 'city', 'locality']), ops.createProject);
router.post('/developers', authenticate, requirePermission(PERMISSIONS.PROJECTS_MANAGE), requireFields(['name']), ops.createDeveloper);

// Owners & Channel Partners
router.get('/owners', authenticate, requirePermission(PERMISSIONS.OWNERS_VIEW), ops.listOwners);
router.post('/owners', authenticate, requirePermission(PERMISSIONS.OWNERS_MANAGE), requireFields(['name', 'phone']), ops.createOwner);
router.get('/channel-partners', authenticate, requirePermission(PERMISSIONS.PARTNERS_VIEW), ops.listChannelPartners);
router.post('/channel-partners', authenticate, requirePermission(PERMISSIONS.PARTNERS_MANAGE), requireFields(['firmName', 'contactPerson', 'phone']), ops.createChannelPartner);

// Bookings
router.get('/bookings', authenticate, requirePermission(PERMISSIONS.BOOKINGS_VIEW), ops.listBookings);
router.post('/bookings', authenticate, requirePermission(PERMISSIONS.BOOKINGS_MANAGE), requireFields(['customerName', 'customerPhone', 'propertyId', 'dealValue']), ops.createBooking);
router.patch('/bookings/:id', authenticate, requirePermission(PERMISSIONS.BOOKINGS_MANAGE), ops.updateBooking);

// Rentals & Maintenance
router.get('/rentals', authenticate, requirePermission(PERMISSIONS.RENTALS_VIEW), ops.getRentals);
router.post('/rentals/agreements', authenticate, requirePermission(PERMISSIONS.RENTALS_MANAGE), requireFields(['propertyId', 'startDate', 'endDate', 'monthlyRent']), ops.createRentalAgreement);
router.post('/rentals/tickets', authenticate, requirePermission(PERMISSIONS.RENTALS_MANAGE), requireFields(['propertyId', 'title']), ops.createMaintenanceTicket);
router.patch('/rentals/tickets/:id', authenticate, requirePermission(PERMISSIONS.RENTALS_MANAGE), ops.updateMaintenanceTicket);

// Documents (Private storage gated via auth + permission)
router.get('/documents', authenticate, requirePermission(PERMISSIONS.DOCUMENTS_VIEW), ops.listDocuments);
router.post('/documents', authenticate, requirePermission(PERMISSIONS.DOCUMENTS_UPLOAD), uploadPrivateDocument.single('file'), ops.uploadDocument);
router.get('/documents/:id/download', authenticate, requirePermission(PERMISSIONS.DOCUMENTS_VIEW, PERMISSIONS.DOCUMENTS_PRIVATE), ops.downloadDocument);

// Attendance & Leave
router.get('/attendance', authenticate, requirePermission(PERMISSIONS.ATTENDANCE_SELF, PERMISSIONS.ATTENDANCE_MANAGE), ops.getAttendance);
router.post('/attendance/check-in', authenticate, requirePermission(PERMISSIONS.ATTENDANCE_SELF), ops.checkIn);
router.post('/attendance/check-out', authenticate, requirePermission(PERMISSIONS.ATTENDANCE_SELF), ops.checkOut);
router.post('/attendance/leaves', authenticate, requirePermission(PERMISSIONS.ATTENDANCE_SELF), requireFields(['startDate', 'endDate', 'reason']), ops.createLeaveRequest);
router.patch('/attendance/leaves/:id', authenticate, requirePermission(PERMISSIONS.ATTENDANCE_MANAGE), requireFields(['status']), ops.reviewLeaveRequest);

// Auctions
router.get('/auctions', authenticate, requirePermission(PERMISSIONS.AUCTIONS_VIEW), ops.listAuctions);
router.post('/auctions', authenticate, requirePermission(PERMISSIONS.AUCTIONS_MANAGE), requireFields(['title', 'bankName', 'locality', 'city', 'reservePrice', 'emdAmount', 'auctionDate']), ops.createAuction);

// WhatsApp (Mock / Not Configured)
router.get('/whatsapp/messages', authenticate, requirePermission(PERMISSIONS.WHATSAPP_VIEW), ops.listWhatsApp);
router.post('/whatsapp/messages', authenticate, requirePermission(PERMISSIONS.WHATSAPP_SEND), requireFields(['phone', 'body']), ops.sendWhatsAppMock);

// Marketing
router.get('/marketing/campaigns', authenticate, requirePermission(PERMISSIONS.MARKETING_VIEW), ops.listMarketing);
router.post('/marketing/campaigns', authenticate, requirePermission(PERMISSIONS.MARKETING_MANAGE), requireFields(['name']), ops.createMarketing);

// Support Tickets
router.get('/support/tickets', authenticate, requirePermission(PERMISSIONS.SUPPORT_VIEW), ops.listSupportTickets);
router.post('/support/tickets', authenticate, requirePermission(PERMISSIONS.SUPPORT_MANAGE), requireFields(['customerName', 'customerPhone', 'subject']), ops.createSupportTicket);

module.exports = router;

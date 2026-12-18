const BaseRepository = require('./base.repository');
const Developer = require('../models/Developer.model');
const Project = require('../models/Project.model');
const Owner = require('../models/Owner.model');
const ChannelPartner = require('../models/ChannelPartner.model');
const SiteVisit = require('../models/SiteVisit.model');
const PropertyVisit = require('../models/PropertyVisit.model');
const Task = require('../models/Task.model');
const Booking = require('../models/Booking.model');
const BookingMilestone = require('../models/BookingMilestone.model');
const Tenant = require('../models/Tenant.model');
const RentalAgreement = require('../models/RentalAgreement.model');
const MaintenanceTicket = require('../models/MaintenanceTicket.model');
const Document = require('../models/Document.model');
const Attendance = require('../models/Attendance.model');
const LeaveRequest = require('../models/LeaveRequest.model');
const AuctionProperty = require('../models/AuctionProperty.model');
const WhatsAppMessage = require('../models/WhatsAppMessage.model');
const MarketingCampaign = require('../models/MarketingCampaign.model');
const SupportTicket = require('../models/SupportTicket.model');

module.exports = {
  developerRepo: new BaseRepository(Developer),
  projectRepo: new BaseRepository(Project),
  ownerRepo: new BaseRepository(Owner),
  channelPartnerRepo: new BaseRepository(ChannelPartner),
  siteVisitRepo: new BaseRepository(SiteVisit),
  propertyVisitRepo: new BaseRepository(PropertyVisit),
  taskRepo: new BaseRepository(Task),
  bookingRepo: new BaseRepository(Booking),
  bookingMilestoneRepo: new BaseRepository(BookingMilestone),
  tenantRepo: new BaseRepository(Tenant),
  rentalAgreementRepo: new BaseRepository(RentalAgreement),
  maintenanceTicketRepo: new BaseRepository(MaintenanceTicket),
  documentRepo: new BaseRepository(Document),
  attendanceRepo: new BaseRepository(Attendance),
  leaveRequestRepo: new BaseRepository(LeaveRequest),
  auctionRepo: new BaseRepository(AuctionProperty),
  whatsappRepo: new BaseRepository(WhatsAppMessage),
  marketingRepo: new BaseRepository(MarketingCampaign),
  supportTicketRepo: new BaseRepository(SupportTicket),
};

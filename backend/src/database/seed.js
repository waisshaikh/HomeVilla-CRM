const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { ROLES, ROLE_PERMISSIONS } = require('../config/permissions');
const { PUBLIC_UPLOAD_DIR } = require('../config/upload');

const Role = require('../models/Role.model');
const User = require('../models/User.model');
const Employee = require('../models/Employee.model');
const Developer = require('../models/Developer.model');
const Project = require('../models/Project.model');
const Owner = require('../models/Owner.model');
const ChannelPartner = require('../models/ChannelPartner.model');
const Property = require('../models/Property.model');
const PropertyImage = require('../models/PropertyImage.model');
const Lead = require('../models/Lead.model');
const LeadActivity = require('../models/LeadActivity.model');
const FollowUp = require('../models/FollowUp.model');
const Task = require('../models/Task.model');
const SiteVisit = require('../models/SiteVisit.model');
const PropertyVisit = require('../models/PropertyVisit.model');
const Booking = require('../models/Booking.model');
const BookingMilestone = require('../models/BookingMilestone.model');
const Tenant = require('../models/Tenant.model');
const RentalAgreement = require('../models/RentalAgreement.model');
const MaintenanceTicket = require('../models/MaintenanceTicket.model');
const Document = require('../models/Document.model');
const Attendance = require('../models/Attendance.model');
const LeaveRequest = require('../models/LeaveRequest.model');
const Notification = require('../models/Notification.model');
const AuditLog = require('../models/AuditLog.model');
const WebsiteSyncLog = require('../models/WebsiteSyncLog.model');
const IntegrationConfiguration = require('../models/IntegrationConfiguration.model');
const AuctionProperty = require('../models/AuctionProperty.model');
const WhatsAppMessage = require('../models/WhatsAppMessage.model');
const MarketingCampaign = require('../models/MarketingCampaign.model');
const SupportTicket = require('../models/SupportTicket.model');
const CallLog = require('../models/CallLog.model');
const DialerCampaign = require('../models/DialerCampaign.model');

function ensureSamplePropertySvg(filename, title, subtitle, accent = '#16A085', bg = '#151A21') {
  const filePath = path.join(PUBLIC_UPLOAD_DIR, filename);
  if (fs.existsSync(filePath)) return `/uploads/public/${filename}`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="#0B0D10"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#g)"/>
  <g stroke="${accent}" stroke-opacity="0.22" stroke-width="1.5" fill="none">
    <rect x="80" y="100" width="1040" height="550" rx="16"/>
    <path d="M180 540 L180 280 L380 200 L580 280 L580 540 Z"/>
    <path d="M580 540 L580 230 L840 160 L1020 230 L1020 540 Z"/>
    <line x1="250" y1="340" x2="340" y2="340"/>
    <line x1="250" y1="400" x2="340" y2="400"/>
    <line x1="660" y1="290" x2="780" y2="290"/>
    <line x1="660" y1="350" x2="780" y2="350"/>
    <line x1="660" y1="410" x2="780" y2="410"/>
  </g>
  <circle cx="960" cy="180" r="46" fill="${accent}" fill-opacity="0.18"/>
  <text x="110" y="610" font-family="Inter, Segoe UI, sans-serif" font-size="34" font-weight="600" fill="#F5F7FA">${title}</text>
  <text x="110" y="646" font-family="Inter, Segoe UI, sans-serif" font-size="18" fill="#929BA8">${subtitle} • Homevilla Realty Pvt. Ltd.</text>
</svg>`;
  fs.writeFileSync(filePath, svg, 'utf8');
  return `/uploads/public/${filename}`;
}

async function clearAllCollections() {
  const models = [
    Role, User, Employee, Developer, Project, Owner, ChannelPartner,
    Property, PropertyImage, Lead, LeadActivity, FollowUp, Task,
    SiteVisit, PropertyVisit, Booking, BookingMilestone, Tenant,
    RentalAgreement, MaintenanceTicket, Document, Attendance, LeaveRequest,
    Notification, AuditLog, WebsiteSyncLog, IntegrationConfiguration,
    AuctionProperty, WhatsAppMessage, MarketingCampaign, SupportTicket,
    CallLog, DialerCampaign,
  ];
  await Promise.all(models.map((m) => m.deleteMany({})));
}

async function syncDefaultRolePermissions() {
  await Promise.all(
    Object.entries(ROLE_PERMISSIONS).map(([name, permissions]) =>
      Role.updateOne(
        { name, permissionsCustomized: { $ne: true } },
        { $set: { permissions } }
      ).exec()
    )
  );
}

async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await clearAllCollections();
  }

  const existingUsers = await User.countDocuments({});
  if (existingUsers > 0 && !reset) {
    await syncDefaultRolePermissions();
    return { skipped: true, reason: 'Database already populated' };
  }

  // 1. Roles
  const roleDefs = [
    { name: ROLES.SUPER_ADMIN, label: 'Super Admin', description: 'Full platform control' },
    { name: ROLES.DIRECTOR, label: 'Director', description: 'Executive business & analytics oversight' },
    { name: ROLES.ADMIN, label: 'Office Admin', description: 'Approvals, inventory, users, and integrations' },
    { name: ROLES.SALES_MANAGER, label: 'Sales Manager', description: 'Team lead distribution & visit tracking' },
    { name: ROLES.SALES_EXECUTIVE, label: 'Sales Executive', description: 'Lead conversion & client advisory' },
    { name: ROLES.FIELD_AGENT, label: 'Field Agent', description: 'On-site property capture & visits' },
    { name: ROLES.TELECALLER, label: 'Telecaller', description: 'Initial lead qualification & follow-ups' },
    { name: ROLES.PROPERTY_MANAGER, label: 'Property Manager', description: 'Owners, rentals & maintenance' },
    { name: ROLES.CUSTOMER_SUPPORT, label: 'Customer Support', description: 'Handover & post-booking support' },
  ];

  const rolesMap = {};
  for (const r of roleDefs) {
    const doc = await Role.findOneAndUpdate(
      { name: r.name },
      { ...r, permissions: ROLE_PERMISSIONS[r.name] || [] },
      { upsert: true, returnDocument: 'after' }
    );
    rolesMap[r.name] = doc;
  }

  // 2. Demo Users & Employees
  const passwordHash = await bcrypt.hash('Homevilla@123', 10);
  const demoUsersSeed = [
    { name: 'Vikram Deshmukh', email: 'superadmin@homevilla.in', phone: '+91 98200 10001', roleName: ROLES.SUPER_ADMIN, dept: 'Executive', designation: 'Super Administrator' },
    { name: 'Ananya Kulkarni', email: 'director@homevilla.in', phone: '+91 98200 10002', roleName: ROLES.DIRECTOR, dept: 'Executive', designation: 'Managing Director' },
    { name: 'Rohan Mehta', email: 'admin@homevilla.in', phone: '+91 98200 10003', roleName: ROLES.ADMIN, dept: 'Operations', designation: 'Operations Admin' },
    { name: 'Priya Nair', email: 'manager@homevilla.in', phone: '+91 98200 10004', roleName: ROLES.SALES_MANAGER, dept: 'Sales', designation: 'Senior Sales Manager' },
    { name: 'Kabir Sharma', email: 'sales@homevilla.in', phone: '+91 98200 10005', roleName: ROLES.SALES_EXECUTIVE, dept: 'Sales', designation: 'Sales Executive' },
    { name: 'Arjun Verma', email: 'field@homevilla.in', phone: '+91 98200 10006', roleName: ROLES.FIELD_AGENT, dept: 'Field Operations', designation: 'Field Property Specialist' },
    { name: 'Sneha Joshi', email: 'telecaller@homevilla.in', phone: '+91 98200 10007', roleName: ROLES.TELECALLER, dept: 'Inside Sales', designation: 'Lead Qualifier' },
    { name: 'Devendra Patil', email: 'propertymgr@homevilla.in', phone: '+91 98200 10008', roleName: ROLES.PROPERTY_MANAGER, dept: 'Asset Management', designation: 'Property & Rental Manager' },
    { name: 'Meera Iyer', email: 'support@homevilla.in', phone: '+91 98200 10009', roleName: ROLES.CUSTOMER_SUPPORT, dept: 'Customer Success', designation: 'Handover Support Executive' },
  ];

  const usersMap = {};
  for (let i = 0; i < demoUsersSeed.length; i += 1) {
    const item = demoUsersSeed[i];
    const user = await User.create({
      name: item.name,
      email: item.email,
      phone: item.phone,
      passwordHash,
      role: rolesMap[item.roleName]._id,
      roleName: item.roleName,
      isActive: true,
    });
    await Employee.create({
      employeeCode: `EMP-10${i + 1}`,
      user: user._id,
      department: item.dept,
      designation: item.designation,
      branch: i % 2 === 0 ? 'Mumbai HQ - Bandra' : 'Pune West - Baner',
      locationTrackingConsent: item.roleName === ROLES.FIELD_AGENT,
    });
    usersMap[item.roleName] = user;
  }

  // 3. Developers & Projects
  const dev1 = await Developer.create({
    name: 'Oberoi Crest Realty',
    reraNumber: 'P51800045120',
    contactPerson: 'Suresh Menon',
    phone: '+91 22 4001 8800',
    email: 'partners@oberoicrest.demo',
    headquartersCity: 'Mumbai',
  });
  const dev2 = await Developer.create({
    name: 'Sahyadri Urban Spaces',
    reraNumber: 'P52100038914',
    contactPerson: 'Nikhil Gokhale',
    phone: '+91 20 6712 4400',
    email: 'sales@sahyadrispaces.demo',
    headquartersCity: 'Pune',
  });

  const proj1 = await Project.create({
    projectCode: 'HV-PRJ-101',
    name: 'The Emerald Residences',
    developer: dev1._id,
    city: 'Mumbai',
    locality: 'Bandra West',
    reraNumber: 'P51800045120',
    status: 'READY_TO_MOVE',
    description: 'Boutique sea-facing residences with private sky decks.',
    towers: [
      {
        name: 'Tower A - Horizon',
        totalFloors: 22,
        units: [
          { unitNumber: 'A-1402', floor: 14, configuration: '3 BHK', carpetAreaSqFt: 1480, price: 48500000, availability: 'AVAILABLE' },
          { unitNumber: 'A-1801', floor: 18, configuration: '4 BHK', carpetAreaSqFt: 2150, price: 72000000, availability: 'ON_HOLD' },
          { unitNumber: 'A-0903', floor: 9, configuration: '2 BHK', carpetAreaSqFt: 980, price: 31000000, availability: 'BOOKED' },
        ],
      },
    ],
  });

  const proj2 = await Project.create({
    projectCode: 'HV-PRJ-102',
    name: 'Sahyadri Greens',
    developer: dev2._id,
    city: 'Pune',
    locality: 'Baner',
    reraNumber: 'P52100038914',
    status: 'UNDER_CONSTRUCTION',
    description: 'Low-density hillside community with landscaped podium.',
    towers: [
      {
        name: 'Wing B - Maple',
        totalFloors: 16,
        units: [
          { unitNumber: 'B-704', floor: 7, configuration: '2 BHK', carpetAreaSqFt: 890, price: 11800000, availability: 'AVAILABLE' },
          { unitNumber: 'B-1201', floor: 12, configuration: '3 BHK', carpetAreaSqFt: 1290, price: 16500000, availability: 'AVAILABLE' },
        ],
      },
    ],
  });

  // 4. Owners & Channel Partners
  const owner1 = await Owner.create({
    ownerCode: 'HV-OWN-201',
    name: 'Rajeshwari Kapoor',
    phone: '+91 98211 45601',
    email: 'rajeshwari.kapoor@example.com',
    ownerType: 'INDIVIDUAL',
    listingPermissionGranted: true,
    authorizationNote: 'Signed exclusive mandate for 6 months',
  });
  const owner2 = await Owner.create({
    ownerCode: 'HV-OWN-202',
    name: 'Siddharth Malhotra (NRI)',
    phone: '+91 98211 45602',
    email: 'siddharth.m@example.com',
    ownerType: 'NRI',
    listingPermissionGranted: true,
    authorizationNote: 'POA verified by Homevilla legal desk',
  });

  const partner1 = await ChannelPartner.create({
    partnerCode: 'HV-CP-301',
    firmName: 'PrimeSquare Advisory',
    contactPerson: 'Harshvardhan Rao',
    phone: '+91 98190 77812',
    email: 'harsh@primesquare.demo',
    reraNumber: 'A51800011234',
    city: 'Mumbai',
    commissionPercent: 2,
    relationshipManager: usersMap[ROLES.SALES_MANAGER]._id,
  });

  // 5. Properties (Published, Approved-Not-Published, Pending Approval, Rejected)
  const img1 = ensureSamplePropertySvg('demo-bandra-villa.svg', 'Sea-Breeze Modern Villa', 'Bandra West, Mumbai • 4 BHK', '#16A085');
  const img2 = ensureSamplePropertySvg('demo-worli-skyline.svg', 'Skyline Horizon Residence', 'Worli, Mumbai • 3 BHK', '#12866F');
  const img3 = ensureSamplePropertySvg('demo-baner-penthouse.svg', 'Baner Crest Penthouse (Rent)', 'Baner, Pune • 3 BHK', '#16A085');
  const img4 = ensureSamplePropertySvg('demo-koregaon-suite.svg', 'Koregaon Park Garden Residence', 'Koregaon Park, Pune • 3 BHK', '#2E86DE');
  const img5 = ensureSamplePropertySvg('demo-powai-lakeview.svg', 'Lakeview Terrace Apartment', 'Powai, Mumbai • 2 BHK', '#D97706');

  const prop1 = await Property.create({
    propertyCode: 'HV-PROP-401201',
    slug: 'sea-breeze-modern-villa-bandra-west-1201',
    title: 'Sea-Breeze Modern Villa with Private Deck',
    description: 'Minimalist architectural 4 BHK villa with private courtyard, double-height living room, Italian marble flooring, and concierge access.',
    propertyType: 'VILLA',
    listingType: 'SALE',
    configuration: '4 BHK',
    bedrooms: 4,
    bathrooms: 4,
    carpetAreaSqFt: 2850,
    builtUpAreaSqFt: 3420,
    price: 92500000,
    address: '14 Pali Hill Road, Bandra West',
    locality: 'Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400050',
    amenities: ['Private Garden', 'EV Charging', '24x7 Security', 'Smart Home', 'Covered Parking'],
    furnishingStatus: 'SEMI_FURNISHED',
    owner: owner1._id,
    ownerSnapshot: { name: owner1.name, phone: owner1.phone, email: owner1.email, authorizationConfirmed: true },
    project: proj1._id,
    assignedSalesperson: usersMap[ROLES.SALES_EXECUTIVE]._id,
    submittedBy: usersMap[ROLES.FIELD_AGENT]._id,
    submittedAt: new Date(Date.now() - 86400000 * 6),
    reraNumber: 'P51800045120',
    reraRegistered: true,
    approvalStatus: 'APPROVED',
    approvedBy: usersMap[ROLES.ADMIN]._id,
    approvedAt: new Date(Date.now() - 86400000 * 5),
    availabilityStatus: 'AVAILABLE',
    publishingStatus: 'PUBLISHED',
    wordpressPropertyId: 'SIM-WP-HV-PROP-401201',
    publishedUrl: 'http://localhost:5173/properties/sea-breeze-modern-villa-bandra-west-1201',
    lastSyncAt: new Date(Date.now() - 86400000 * 5),
    lastSyncResult: 'Published via SIMULATED WordPress adapter (Demo Mode).',
    isSimulatedPublish: true,
  });

  const prop2 = await Property.create({
    propertyCode: 'HV-PROP-401202',
    slug: 'skyline-horizon-3bhk-worli-1202',
    title: 'Skyline Horizon 3 BHK Residence',
    description: 'High-floor 3 BHK residence overlooking the Worli sea link with wrap-around balcony, clubhouse privileges, and 2 covered car parks.',
    propertyType: 'APARTMENT',
    listingType: 'SALE',
    configuration: '3 BHK',
    bedrooms: 3,
    bathrooms: 3,
    carpetAreaSqFt: 1520,
    builtUpAreaSqFt: 1890,
    price: 54000000,
    address: 'Worli Sea Face, Tower B',
    locality: 'Worli',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400018',
    amenities: ['Infinity Pool', 'Clubhouse', 'Gymnasium', 'Concierge', 'High-Speed Elevators'],
    furnishingStatus: 'FULLY_FURNISHED',
    owner: owner2._id,
    ownerSnapshot: { name: owner2.name, phone: owner2.phone, email: owner2.email, authorizationConfirmed: true },
    assignedSalesperson: usersMap[ROLES.SALES_EXECUTIVE]._id,
    submittedBy: usersMap[ROLES.FIELD_AGENT]._id,
    submittedAt: new Date(Date.now() - 86400000 * 4),
    reraNumber: 'P51900022910',
    reraRegistered: true,
    approvalStatus: 'APPROVED',
    approvedBy: usersMap[ROLES.ADMIN]._id,
    approvedAt: new Date(Date.now() - 86400000 * 3),
    availabilityStatus: 'AVAILABLE',
    publishingStatus: 'PUBLISHED',
    wordpressPropertyId: 'SIM-WP-HV-PROP-401202',
    publishedUrl: 'http://localhost:5173/properties/skyline-horizon-3bhk-worli-1202',
    lastSyncAt: new Date(Date.now() - 86400000 * 3),
    lastSyncResult: 'Published via SIMULATED WordPress adapter (Demo Mode).',
    isSimulatedPublish: true,
  });

  const prop3 = await Property.create({
    propertyCode: 'HV-PROP-401203',
    slug: 'baner-crest-penthouse-rent-1203',
    title: 'Baner Crest Sky Penthouse',
    description: 'Executive furnished penthouse available for corporate/family lease with 700 sq.ft. private terrace and workspace alcove.',
    propertyType: 'PENTHOUSE',
    listingType: 'RENT',
    configuration: '3 BHK',
    bedrooms: 3,
    bathrooms: 3,
    carpetAreaSqFt: 1850,
    builtUpAreaSqFt: 2240,
    rent: 115000,
    securityDeposit: 400000,
    address: 'High Street Road, Baner',
    locality: 'Baner',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411045',
    amenities: ['Private Terrace', 'Power Backup', 'Clubhouse', 'Modular Kitchen'],
    furnishingStatus: 'FULLY_FURNISHED',
    owner: owner1._id,
    ownerSnapshot: { name: owner1.name, phone: owner1.phone, email: owner1.email, authorizationConfirmed: true },
    project: proj2._id,
    assignedSalesperson: usersMap[ROLES.PROPERTY_MANAGER]._id,
    submittedBy: usersMap[ROLES.FIELD_AGENT]._id,
    submittedAt: new Date(Date.now() - 86400000 * 3),
    approvalStatus: 'APPROVED',
    approvedBy: usersMap[ROLES.ADMIN]._id,
    approvedAt: new Date(Date.now() - 86400000 * 2),
    availabilityStatus: 'AVAILABLE',
    publishingStatus: 'PUBLISHED',
    wordpressPropertyId: 'SIM-WP-HV-PROP-401203',
    publishedUrl: 'http://localhost:5173/properties/baner-crest-penthouse-rent-1203',
    lastSyncAt: new Date(Date.now() - 86400000 * 2),
    lastSyncResult: 'Published via SIMULATED WordPress adapter (Demo Mode).',
    isSimulatedPublish: true,
  });

  const prop4 = await Property.create({
    propertyCode: 'HV-PROP-401204',
    slug: 'koregaon-park-garden-suite-1204',
    title: 'Koregaon Park Garden Residence',
    description: 'Approved luxury 3 BHK ready for one-click website publishing.',
    propertyType: 'APARTMENT',
    listingType: 'SALE',
    configuration: '3 BHK',
    bedrooms: 3,
    bathrooms: 3,
    carpetAreaSqFt: 1410,
    builtUpAreaSqFt: 1750,
    price: 26500000,
    address: 'Lane 7, Koregaon Park',
    locality: 'Koregaon Park',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    amenities: ['Landscaped Garden', 'Gymnasium', '24x7 Security'],
    furnishingStatus: 'SEMI_FURNISHED',
    ownerSnapshot: { name: 'Rustom Irani', phone: '+91 98230 55411', email: 'rustom@example.com', authorizationConfirmed: true },
    assignedSalesperson: usersMap[ROLES.SALES_EXECUTIVE]._id,
    submittedBy: usersMap[ROLES.FIELD_AGENT]._id,
    submittedAt: new Date(Date.now() - 86400000),
    approvalStatus: 'APPROVED',
    approvedBy: usersMap[ROLES.ADMIN]._id,
    approvedAt: new Date(Date.now() - 43200000),
    availabilityStatus: 'AVAILABLE',
    publishingStatus: 'NOT_PUBLISHED',
  });

  const prop5 = await Property.create({
    propertyCode: 'HV-PROP-401205',
    slug: 'powai-lakeview-terrace-1205',
    title: 'Powai Lakeview Terrace 2 BHK',
    description: 'Freshly captured field listing awaiting Admin approval review.',
    propertyType: 'APARTMENT',
    listingType: 'SALE',
    configuration: '2 BHK',
    bedrooms: 2,
    bathrooms: 2,
    carpetAreaSqFt: 960,
    builtUpAreaSqFt: 1180,
    price: 21500000,
    address: 'Hiranandani Gardens, Powai',
    locality: 'Powai',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400076',
    amenities: ['Lake View', 'Clubhouse', 'Swimming Pool', 'Visitor Parking'],
    furnishingStatus: 'SEMI_FURNISHED',
    ownerSnapshot: { name: 'Neha Bhatia', phone: '+91 98204 88112', email: 'neha.bhatia@example.com', authorizationConfirmed: true },
    assignedSalesperson: usersMap[ROLES.FIELD_AGENT]._id,
    submittedBy: usersMap[ROLES.FIELD_AGENT]._id,
    submittedAt: new Date(Date.now() - 3600000 * 3),
    reraNumber: 'P51800051221',
    reraRegistered: true,
    approvalStatus: 'PENDING_APPROVAL',
    availabilityStatus: 'AVAILABLE',
    publishingStatus: 'NOT_PUBLISHED',
  });

  await PropertyImage.insertMany([
    { property: prop1._id, url: img1, filename: 'demo-bandra-villa.svg', isCover: true, sortOrder: 0 },
    { property: prop2._id, url: img2, filename: 'demo-worli-skyline.svg', isCover: true, sortOrder: 0 },
    { property: prop3._id, url: img3, filename: 'demo-baner-penthouse.svg', isCover: true, sortOrder: 0 },
    { property: prop4._id, url: img4, filename: 'demo-koregaon-suite.svg', isCover: true, sortOrder: 0 },
    { property: prop5._id, url: img5, filename: 'demo-powai-lakeview.svg', isCover: true, sortOrder: 0 },
  ]);

  await WebsiteSyncLog.create([
    {
      property: prop1._id,
      adapterMode: 'SIMULATED',
      action: 'PUBLISH',
      status: 'SUCCESS',
      externalId: 'SIM-WP-HV-PROP-401201',
      publicUrl: prop1.publishedUrl,
      message: 'Published via SIMULATED WordPress adapter (Demo Mode).',
      triggeredBy: usersMap[ROLES.ADMIN]._id,
    },
    {
      property: prop2._id,
      adapterMode: 'SIMULATED',
      action: 'PUBLISH',
      status: 'SUCCESS',
      externalId: 'SIM-WP-HV-PROP-401202',
      publicUrl: prop2.publishedUrl,
      message: 'Published via SIMULATED WordPress adapter (Demo Mode).',
      triggeredBy: usersMap[ROLES.ADMIN]._id,
    },
  ]);

  // 6. Leads, Activities, Follow-ups
  const lead1 = await Lead.create({
    leadCode: 'HV-LEAD-501001',
    customerName: 'Aarav Singhania',
    phone: '+91 98201 33445',
    email: 'aarav.singhania@example.com',
    source: 'WEBSITE',
    interestedProperty: prop1._id,
    budgetLabel: '₹8 Cr - ₹10 Cr',
    preferredLocation: 'Bandra West, Mumbai',
    configuration: '4 BHK',
    assignedEmployee: usersMap[ROLES.SALES_EXECUTIVE]._id,
    temperature: 'HOT',
    status: 'SITE_VISIT_SCHEDULED',
    nextFollowUpAt: new Date(Date.now() + 86400000),
    notes: 'Interested in immediate possession villa with EV parking.',
  });

  const lead2 = await Lead.create({
    leadCode: 'HV-LEAD-501002',
    customerName: 'Nandini Rao',
    phone: '+91 98192 66778',
    email: 'nandini.rao@example.com',
    source: 'CHANNEL_PARTNER',
    interestedProperty: prop2._id,
    channelPartner: partner1._id,
    budgetLabel: '₹5 Cr - ₹6 Cr',
    preferredLocation: 'Worli, Mumbai',
    configuration: '3 BHK',
    assignedEmployee: usersMap[ROLES.SALES_EXECUTIVE]._id,
    temperature: 'HOT',
    status: 'NEGOTIATION',
    nextFollowUpAt: new Date(Date.now() + 3600000 * 5),
    notes: 'Requested revised payment schedule.',
  });

  const lead3 = await Lead.create({
    leadCode: 'HV-LEAD-501003',
    customerName: 'Rishabh Jain',
    phone: '+91 97650 11223',
    email: 'rishabh.jain@example.com',
    source: 'PHONE_CALL',
    interestedProperty: prop3._id,
    budgetLabel: '₹1L - ₹1.2L/mo',
    preferredLocation: 'Baner, Pune',
    configuration: '3 BHK',
    assignedEmployee: usersMap[ROLES.FIELD_AGENT]._id,
    temperature: 'WARM',
    status: 'QUALIFIED',
    nextFollowUpAt: new Date(Date.now() + 86400000 * 2),
    notes: 'Relocating to Pune next month.',
  });

  const lead4 = await Lead.create({
    leadCode: 'HV-LEAD-501004',
    customerName: 'Tanvi Deshpande',
    phone: '+91 98811 99001',
    email: 'tanvi.d@example.com',
    source: 'REFERRAL',
    interestedProperty: prop2._id,
    budgetLabel: '₹5.4 Cr',
    preferredLocation: 'Worli, Mumbai',
    configuration: '3 BHK',
    assignedEmployee: usersMap[ROLES.SALES_EXECUTIVE]._id,
    temperature: 'HOT',
    status: 'BOOKED',
    notes: 'Token cheque received.',
  });

  const lead5 = await Lead.create({
    leadCode: 'HV-LEAD-501005',
    customerName: 'Karan Kapoor',
    phone: '+91 99203 44551',
    email: 'karan.kapoor@example.com',
    source: 'WEBSITE',
    interestedProperty: prop1._id,
    budgetLabel: '₹9 Cr',
    preferredLocation: 'Bandra West',
    configuration: '4 BHK',
    assignedEmployee: usersMap[ROLES.TELECALLER]._id,
    temperature: 'WARM',
    status: 'NEW',
    nextFollowUpAt: new Date(Date.now() + 3600000 * 2),
    notes: 'Submitted public portal enquiry.',
  });

  await LeadActivity.insertMany([
    {
      lead: lead1._id,
      property: prop1._id,
      actor: usersMap[ROLES.SALES_EXECUTIVE]._id,
      activityType: 'SITE_VISIT',
      title: 'Site Visit Scheduled',
      description: 'Scheduled walkthrough for Sea-Breeze Modern Villa.',
    },
    {
      lead: lead2._id,
      property: prop2._id,
      actor: usersMap[ROLES.SALES_MANAGER]._id,
      activityType: 'STATUS_CHANGED',
      title: 'Moved to NEGOTIATION',
      description: 'Client submitted initial offer; awaiting owner confirmation.',
    },
    {
      lead: lead5._id,
      property: prop1._id,
      activityType: 'WEBSITE_ENQUIRY',
      title: 'Website Enquiry Lead Created',
      description: 'Karan Kapoor enquired on Sea-Breeze Modern Villa via public portal.',
    },
  ]);

  await FollowUp.insertMany([
    {
      lead: lead1._id,
      assignedTo: usersMap[ROLES.SALES_EXECUTIVE]._id,
      createdBy: usersMap[ROLES.SALES_MANAGER]._id,
      channel: 'CALL',
      nextAction: 'ARRANGE_SITE_VISIT',
      scheduledAt: new Date(Date.now() + 3600000 * 4),
      status: 'PENDING',
      outcome: 'Confirm family visit timing',
    },
    {
      lead: lead3._id,
      assignedTo: usersMap[ROLES.FIELD_AGENT]._id,
      createdBy: usersMap[ROLES.TELECALLER]._id,
      channel: 'CALL',
      nextAction: 'CALL_BACK',
      scheduledAt: new Date(Date.now() - 3600000 * 6),
      status: 'PENDING',
      priority: 'HIGH',
      outcome: 'Share Baner penthouse floor plan & confirm visit',
    },
  ]);

  const dialerCampaign1 = await DialerCampaign.create({
    campaignCode: 'HV-DIAL-101',
    name: 'Mumbai & Pune Warm Leads Follow-up Queue',
    status: 'PAUSED',
    createdBy: usersMap[ROLES.ADMIN]._id,
    assignedAgents: [
      usersMap[ROLES.TELECALLER]._id,
      usersMap[ROLES.SALES_EXECUTIVE]._id,
      usersMap[ROLES.FIELD_AGENT]._id,
    ],
    availableAgents: [usersMap[ROLES.TELECALLER]._id, usersMap[ROLES.FIELD_AGENT]._id],
    queueLeadIds: [lead1._id, lead2._id, lead3._id, lead5._id],
    dailyCallingLimit: 120,
    leadAttemptLimit: 5,
    retryIntervalMinutes: 180,
    callingHoursStart: '09:00',
    callingHoursEnd: '20:30',
    quietHoursEnabled: true,
    callerIdNumber: '+91 22 4001 9900',
    language: 'English / Hindi / Marathi',
    budgetLimitINR: 5000,
    budgetUsedINR: 18,
    totalDialed: 3,
    totalConnected: 2,
    branch: 'Mumbai HQ - Bandra',
  });

  const call1 = await CallLog.create({
    callCode: 'HV-CALL-900101',
    lead: lead1._id,
    agent: usersMap[ROLES.SALES_EXECUTIVE]._id,
    property: prop1._id,
    campaign: dialerCampaign1._id,
    branch: 'Mumbai HQ - Bandra',
    direction: 'OUTBOUND',
    callMode: 'CLOUD_TELEPHONY',
    status: 'COMPLETED',
    outcome: 'INTERESTED',
    verificationStatus: 'PROVIDER_CONFIRMED',
    providerName: 'CLOUD_TELEPHONY_WEBHOOK',
    providerCallId: 'SEED-TEL-900101',
    virtualCallerId: '+91 22 4001 9900',
    startedAt: new Date(Date.now() - 86400000),
    endedAt: new Date(Date.now() - 86400000 + 245000),
    durationSeconds: 245,
    customerRequirements: '4 BHK sea-facing villa with 2 covered EV bays',
    summary: 'Confirmed interest for Bandra West villa; requested weekend walkthrough.',
    nextAction: 'ARRANGE_SITE_VISIT',
    nextFollowUpAt: new Date(Date.now() + 86400000),
  });

  await CallLog.create({
    callCode: 'HV-CALL-900102',
    lead: lead3._id,
    agent: usersMap[ROLES.FIELD_AGENT]._id,
    property: prop3._id,
    branch: 'Pune West - Baner',
    direction: 'OUTBOUND',
    callMode: 'MANUAL_DEVICE',
    status: 'COMPLETED',
    outcome: 'CONNECTED',
    verificationStatus: 'MANUAL_UNVERIFIED',
    providerName: 'NOT_CONFIGURED',
    startedAt: new Date(Date.now() - 3600000 * 12),
    endedAt: new Date(Date.now() - 3600000 * 12 + 130000),
    durationSeconds: 130,
    customerRequirements: 'Furnished 3 BHK penthouse near Baner High Street',
    summary: 'Manual field call logged: client moving next month, wants video tour first.',
    nextAction: 'SHARE_PROPERTY',
    nextFollowUpAt: new Date(Date.now() - 3600000 * 6),
  });

  await CallLog.create({
    callCode: 'HV-CALL-900103',
    lead: lead5._id,
    agent: usersMap[ROLES.TELECALLER]._id,
    property: prop1._id,
    campaign: dialerCampaign1._id,
    branch: 'Mumbai HQ - Bandra',
    direction: 'OUTBOUND',
    callMode: 'POWER_DIALER',
    status: 'NO_ANSWER',
    outcome: 'NO_ANSWER',
    verificationStatus: 'MANUAL_UNVERIFIED',
    providerName: 'NOT_CONFIGURED',
    startedAt: new Date(Date.now() - 3600000 * 4),
    endedAt: new Date(Date.now() - 3600000 * 4),
    durationSeconds: 0,
    summary: 'Did not pick up first call; retry scheduled.',
    nextAction: 'CALL_BACK',
    nextFollowUpAt: new Date(Date.now() + 3600000 * 2),
  });

  await Lead.updateOne(
    { _id: lead1._id },
    { $set: { lastContactedAt: call1.startedAt, callAttemptsCount: 1, connectedCallsCount: 1, nextAction: 'ARRANGE_SITE_VISIT' } }
  );
  await Lead.updateOne(
    { _id: lead3._id },
    { $set: { lastContactedAt: new Date(Date.now() - 3600000 * 12), callAttemptsCount: 1, nextAction: 'SHARE_PROPERTY' } }
  );
  await Lead.updateOne(
    { _id: lead5._id },
    { $set: { lastContactedAt: new Date(Date.now() - 3600000 * 4), callAttemptsCount: 1, nextAction: 'CALL_BACK' } }
  );

  // 7. Site Visits & Property Visits
  const visit1 = await SiteVisit.create({
    visitCode: 'HV-VST-601',
    lead: lead1._id,
    assignedEmployee: usersMap[ROLES.FIELD_AGENT]._id,
    scheduledAt: new Date(Date.now() + 3600000 * 3),
    status: 'SCHEDULED',
    overallFeedback: 'VIP client prefers morning slot',
  });
  await PropertyVisit.create({
    siteVisit: visit1._id,
    property: prop1._id,
    interestLevel: 'HIGH',
  });

  // 8. Tasks
  await Task.insertMany([
    {
      title: 'Verify RERA certificate & owner POA for Powai listing',
      description: 'Check uploaded documents before Admin approval.',
      assignedTo: usersMap[ROLES.ADMIN]._id,
      createdBy: usersMap[ROLES.DIRECTOR]._id,
      relatedProperty: prop5._id,
      priority: 'HIGH',
      status: 'TODO',
      dueDate: new Date(Date.now() + 3600000 * 6),
    },
    {
      title: 'Follow up with Nandini Rao on Worli 3 BHK counter-offer',
      assignedTo: usersMap[ROLES.SALES_EXECUTIVE]._id,
      createdBy: usersMap[ROLES.SALES_MANAGER]._id,
      relatedLead: lead2._id,
      relatedProperty: prop2._id,
      priority: 'URGENT',
      status: 'IN_PROGRESS',
      dueDate: new Date(Date.now() + 3600000 * 2),
    },
  ]);

  // 9. Bookings & Milestones
  const booking1 = await Booking.create({
    bookingCode: 'HV-BKG-701',
    lead: lead4._id,
    customerName: 'Tanvi Deshpande',
    customerPhone: '+91 98811 99001',
    customerEmail: 'tanvi.d@example.com',
    property: prop2._id,
    unitLabel: 'Tower B - 1402',
    closedBy: usersMap[ROLES.SALES_EXECUTIVE]._id,
    dealValue: 53500000,
    tokenAmount: 2500000,
    status: 'AGREEMENT_PENDING',
    notes: 'Booking token verified; agreement drafting underway.',
  });
  await BookingMilestone.insertMany([
    { booking: booking1._id, title: 'Token Amount', dueDate: new Date(Date.now() - 86400000 * 2), amount: 2500000, status: 'PAID', paidAt: new Date() },
    { booking: booking1._id, title: 'Agreement Execution (20%)', dueDate: new Date(Date.now() + 86400000 * 14), amount: 10700000, status: 'PENDING' },
  ]);

  // 10. Rentals & Maintenance
  const tenant1 = await Tenant.create({
    tenantCode: 'HV-TEN-801',
    name: 'Aditya Kulkarni',
    phone: '+91 98220 44110',
    email: 'aditya.k@example.com',
    occupation: 'VP Engineering',
    kycVerified: true,
  });
  const agreement1 = await RentalAgreement.create({
    agreementCode: 'HV-RNT-801',
    property: prop3._id,
    tenant: tenant1._id,
    owner: owner1._id,
    startDate: new Date(Date.now() - 86400000 * 180),
    endDate: new Date(Date.now() + 86400000 * 185),
    renewalDate: new Date(Date.now() + 86400000 * 155),
    monthlyRent: 115000,
    securityDeposit: 400000,
    depositStatus: 'HELD',
    lastRentPaidMonth: '2026-12',
    rentStatus: 'PAID',
    status: 'ACTIVE',
  });
  await MaintenanceTicket.create({
    ticketCode: 'HV-MNT-901',
    property: prop3._id,
    rentalAgreement: agreement1._id,
    title: 'Terrace drainage inspection',
    category: 'PLUMBING',
    priority: 'MEDIUM',
    vendorName: 'Sai Facility Care',
    vendorPhone: '+91 98231 00912',
    estimatedCost: 4500,
    status: 'ASSIGNED',
  });

  // 11. Auctions, Marketing, WhatsApp Mock, Support, Notifications, Integrations
  await AuctionProperty.create({
    auctionCode: 'HV-AUC-101',
    title: 'Commercial Office Floor - Lower Parel',
    bankName: 'State Bank of India (SARFAESI)',
    branchName: 'Fort Corporate Branch',
    locality: 'Lower Parel',
    city: 'Mumbai',
    propertyType: 'COMMERCIAL',
    reservePrice: 68000000,
    emdAmount: 6800000,
    inspectionDate: new Date(Date.now() + 86400000 * 5),
    auctionDate: new Date(Date.now() + 86400000 * 15),
    noticeNumber: 'SBI/SARF/2026/8812',
    reviewStatus: 'UNDER_REVIEW',
  });

  await MarketingCampaign.insertMany([
    { campaignCode: 'HV-MKT-01', name: 'Mumbai Luxury Villas Portal', channel: 'WEBSITE', status: 'ACTIVE', budget: 150000, leadsGenerated: 42, conversions: 4 },
    { campaignCode: 'HV-MKT-02', name: 'Pune Baner Executive Rentals', channel: 'META_ADS', status: 'ACTIVE', budget: 85000, leadsGenerated: 29, conversions: 3 },
  ]);

  await WhatsAppMessage.create({
    lead: lead1._id,
    phone: lead1.phone,
    customerName: lead1.customerName,
    direction: 'OUTBOUND',
    templateName: 'site_visit_confirmation',
    body: 'Hello Aarav, your site visit for Sea-Breeze Modern Villa is scheduled. (Mock preview — WhatsApp Business API not configured)',
    deliveryStatus: 'NOT_CONFIGURED',
    isMock: true,
    sentBy: usersMap[ROLES.SALES_EXECUTIVE]._id,
  });

  await SupportTicket.create({
    ticketCode: 'HV-SUP-301',
    customerName: 'Tanvi Deshpande',
    customerPhone: '+91 98811 99001',
    booking: booking1._id,
    property: prop2._id,
    subject: 'Requesting draft sale agreement copy',
    category: 'DOCUMENTATION',
    status: 'OPEN',
    assignedTo: usersMap[ROLES.CUSTOMER_SUPPORT]._id,
  });

  await Attendance.create({
    user: usersMap[ROLES.FIELD_AGENT]._id,
    dateKey: new Date().toISOString().slice(0, 10),
    checkInAt: new Date(Date.now() - 3600000 * 3),
    workMode: 'FIELD',
    locationNote: 'Powai & Bandra West field inspection',
    locationConsentAcknowledged: true,
    status: 'PRESENT',
  });

  await LeaveRequest.create({
    user: usersMap[ROLES.TELECALLER]._id,
    leaveType: 'CASUAL',
    startDate: new Date(Date.now() + 86400000 * 7),
    endDate: new Date(Date.now() + 86400000 * 8),
    reason: 'Family function',
    status: 'PENDING',
  });

  await Notification.insertMany([
    {
      targetRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DIRECTOR],
      type: 'PROPERTY_SUBMITTED',
      title: 'New Property Pending Approval',
      message: 'Arjun Verma submitted "Powai Lakeview Terrace 2 BHK" for admin approval.',
      linkPath: '/admin/property-approvals',
      relatedEntityType: 'Property',
      relatedEntityId: String(prop5._id),
    },
    {
      targetRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
      type: 'WEBSITE_ENQUIRY',
      title: 'New Website Lead',
      message: 'Karan Kapoor enquired about Sea-Breeze Modern Villa via public website.',
      linkPath: '/admin/leads',
      relatedEntityType: 'Lead',
      relatedEntityId: String(lead5._id),
    },
  ]);

  await IntegrationConfiguration.insertMany([
    {
      key: 'WORDPRESS_PUBLISHING',
      name: 'WordPress / Houzez Publishing Adapter',
      category: 'PUBLISHING',
      status: 'SIMULATED',
      isEnabled: true,
      notes: 'Runs in SIMULATED demo mode. Real WordPress REST API stays disabled until WP URL and Application Password credentials are configured.',
    },
    {
      key: 'WHATSAPP_BUSINESS_API',
      name: 'WhatsApp Business Cloud API',
      category: 'MESSAGING',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      notes: 'MOCK adapter active. Official Meta/BSP credentials required before real message delivery.',
    },
    {
      key: 'N8N_WEBHOOKS',
      name: 'n8n Workflow Automation Webhooks',
      category: 'AUTOMATION',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      notes: 'Modular webhook interface prepared; no outbound calls made without configured webhook URL.',
    },
    {
      key: 'AI_LEAD_ASSISTANT',
      name: 'AI Lead Qualification & Call Summarizer',
      category: 'AI',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      notes: 'Offline reviewable stub active. AI outputs require employee review.',
    },
    {
      key: 'EMAIL_SMTP',
      name: 'Transactional Email (SMTP)',
      category: 'MESSAGING',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      notes: 'SMTP host and credentials not configured.',
    },
    {
      key: 'SMS_GATEWAY',
      name: 'DLT SMS Gateway',
      category: 'MESSAGING',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      notes: 'Provider API key and DLT template IDs not configured.',
    },
    {
      key: 'CLOUD_TELEPHONY',
      name: 'Cloud Telephony Bridge (Virtual Caller ID & Webhooks)',
      category: 'TELEPHONY',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      configPublic: { providerName: 'NOT_CONFIGURED', virtualCallerId: '+91 22 4001 9900' },
      notes: 'Vendor-neutral telephony adapter prepared. Calls remain Manual / Unverified until live Exotel/Knowlarity/Twilio credentials and webhooks are configured.',
    },
    {
      key: 'CALL_RECORDING_STORAGE',
      name: 'Encrypted Private Call Recording Vault',
      category: 'STORAGE',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      notes: 'AES-256-GCM private vault ready; disabled until provider support, lawful recording notice, and approvals are configured.',
    },
    {
      key: 'SAMSUNG_NATIVE_CALL_SYNC',
      name: 'Samsung Native Call Recording Synchronization',
      category: 'TELEPHONY',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      configPublic: { supportedDeviceModels: ['SM-S918B', 'SM-S928B', 'SM-S911B'] },
      notes: 'Disabled until explicit Samsung device model compatibility, lawful notice, and admin approval are enabled. Never assumes universal Samsung support.',
    },
    {
      key: 'AI_CALL_INTELLIGENCE',
      name: 'AI Call Transcription & Quality Intelligence',
      category: 'AI',
      status: 'NOT_CONFIGURED',
      isEnabled: false,
      notes: 'Disabled until transcription/LLM provider credentials and recording consent policies are configured.',
    },
    {
      key: 'CLOUDINARY_MEDIA',
      name: 'Cloudinary Property Media Storage (Max 7 Images / Property)',
      category: 'STORAGE',
      status:
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
          ? 'CONFIGURED'
          : 'NOT_CONFIGURED',
      isEnabled: Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
      ),
      notes:
        'Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env to store property images on Cloudinary. Falls back to backend/uploads/public when unset.',
    },
  ]);

  await AuditLog.create({
    actor: usersMap[ROLES.SUPER_ADMIN]._id,
    actorName: usersMap[ROLES.SUPER_ADMIN].name,
    actorRole: ROLES.SUPER_ADMIN,
    action: 'DEMO_DATA_SEEDED',
    entityType: 'System',
    entityId: 'seed',
    summary: 'Initialized Homevilla CRM demonstration dataset',
  });

  return { skipped: false, usersCreated: demoUsersSeed.length, propertiesCreated: 5, leadsCreated: 5 };
}

async function seedDatabaseIfEmpty() {
  return seedDatabase({ reset: false });
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  connectDatabase()
    .then(() => seedDatabase({ reset }))
    .then((result) => {
      console.log('[Homevilla Seed]', result);
      return disconnectDatabase();
    })
    .catch((err) => {
      console.error('[Homevilla Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
  seedDatabaseIfEmpty,
};


const leadRepository = require('../repositories/lead.repository');
const propertyRepository = require('../repositories/property.repository');
const userRepository = require('../repositories/user.repository');
const {
  siteVisitRepo,
  bookingRepo,
  marketingRepo,
} = require('../repositories/crm.repository');

class ReportsService {
  async getAllReports() {
    const [
      leadSources,
      leadStatuses,
      propertyCounts,
      siteVisits,
      bookings,
      campaigns,
      users,
    ] = await Promise.all([
      leadRepository.getLeadSourceStats({}),
      leadRepository.getLeadStatusStats({}),
      propertyRepository.getStatusCounts(),
      siteVisitRepo.findAll({}),
      bookingRepo.findAll({}),
      marketingRepo.findAll({}),
      userRepository.listUsersWithEmployees({ isActive: true }),
    ]);

    const totalLeads = leadStatuses.reduce((sum, item) => sum + item.count, 0);
    const bookedCount = leadStatuses.find((s) => s.status === 'BOOKED')?.count || 0;

    const salesTeam = users.filter((u) =>
      ['SALES_MANAGER', 'SALES_EXECUTIVE', 'FIELD_AGENT', 'TELECALLER'].includes(u.roleName)
    );

    const employeePerformance = await Promise.all(
      salesTeam.map(async (u) => {
        const [leadsAssigned, leadsBooked, visitsDone] = await Promise.all([
          leadRepository.count({ assignedEmployee: u.id }),
          leadRepository.count({ assignedEmployee: u.id, status: 'BOOKED' }),
          siteVisitRepo.count({ assignedEmployee: u.id, status: 'COMPLETED' }),
        ]);
        return {
          name: u.name,
          role: u.roleName,
          leadsAssigned,
          leadsBooked,
          visitsDone,
          conversionRate: leadsAssigned > 0 ? Number(((leadsBooked / leadsAssigned) * 100).toFixed(1)) : 0,
        };
      })
    );

    const visitSummary = siteVisits.reduce((acc, v) => {
      acc[v.status] = (acc[v.status] || 0) + 1;
      return acc;
    }, {});

    const bookingSummary = {
      totalBookings: bookings.length,
      totalDealValue: bookings
        .filter((b) => b.status !== 'CANCELLED')
        .reduce((sum, b) => sum + (b.dealValue || 0), 0),
      totalTokenCollected: bookings
        .filter((b) => b.status !== 'CANCELLED')
        .reduce((sum, b) => sum + (b.tokenAmount || 0), 0),
      cancelledCount: bookings.filter((b) => b.status === 'CANCELLED').length,
    };

    return {
      leadSourceReport: leadSources,
      leadConversionReport: {
        totalLeads,
        bookedCount,
        conversionRate: totalLeads > 0 ? Number(((bookedCount / totalLeads) * 100).toFixed(1)) : 0,
        byStatus: leadStatuses,
      },
      propertyInventoryReport: propertyCounts,
      employeePerformanceReport: employeePerformance,
      siteVisitReport: {
        total: siteVisits.length,
        byStatus: visitSummary,
      },
      bookingReport: bookingSummary,
      marketingReport: campaigns,
    };
  }
}

module.exports = new ReportsService();

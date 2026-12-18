const mongoose = require('mongoose');
const callRepository = require('../repositories/call.repository');
const leadRepository = require('../repositories/lead.repository');
const userRepository = require('../repositories/user.repository');
const { siteVisitRepo, bookingRepo } = require('../repositories/crm.repository');

class CallReportsService {
  async getTelecallerDashboard(query = {}) {
    const match = {};
    if (query.employeeId && mongoose.Types.ObjectId.isValid(query.employeeId)) {
      match.agent = new mongoose.Types.ObjectId(query.employeeId);
    }
    if (query.campaignId && mongoose.Types.ObjectId.isValid(query.campaignId)) {
      match.campaign = new mongoose.Types.ObjectId(query.campaignId);
    }
    if (query.branch && query.branch !== 'ALL') {
      match.branch = query.branch;
    }
    if (query.dateFrom || query.dateTo) {
      match.startedAt = {};
      if (query.dateFrom) match.startedAt.$gte = new Date(query.dateFrom);
      if (query.dateTo) {
        const end = new Date(query.dateTo);
        end.setHours(23, 59, 59, 999);
        match.startedAt.$lte = end;
      }
    }

    const [aggRows, users, followUps, leadsTotal, leadsContacted, qualifiedLeads, siteVisits, bookings] =
      await Promise.all([
        callRepository.getCallMetricsAggregate(match),
        userRepository.listUsersWithEmployees({ isActive: true }),
        callRepository.listFollowUpsDetailed(
          query.employeeId ? { assignedTo: query.employeeId } : {}
        ),
        leadRepository.count(query.employeeId ? { assignedEmployee: query.employeeId } : {}),
        leadRepository.count({
          ...(query.employeeId ? { assignedEmployee: query.employeeId } : {}),
          lastContactedAt: { $ne: null },
        }),
        leadRepository.count({
          ...(query.employeeId ? { assignedEmployee: query.employeeId } : {}),
          status: { $in: ['QUALIFIED', 'SITE_VISIT_SCHEDULED', 'NEGOTIATION', 'BOOKED'] },
        }),
        siteVisitRepo.findAll(query.employeeId ? { assignedEmployee: query.employeeId } : {}),
        bookingRepo.findAll(query.employeeId ? { closedBy: query.employeeId } : {}),
      ]);

    const agg = aggRows[0] || {
      totalAttempted: 0,
      providerConfirmedConnected: 0,
      manualLoggedCount: 0,
      unansweredCount: 0,
      busyCount: 0,
      failedCount: 0,
      totalTalkSeconds: 0,
      recordingsSynced: 0,
      aiReviewedCount: 0,
    };

    const avgDurationSeconds =
      agg.totalAttempted > 0 ? Math.round(agg.totalTalkSeconds / agg.totalAttempted) : 0;

    const now = Date.now();
    const followUpsCompleted = followUps.filter((f) => f.status === 'COMPLETED').length;
    const followUpsOverdue = followUps.filter(
      (f) => f.status === 'PENDING' && new Date(f.scheduledAt).getTime() < now
    ).length;

    const siteVisitsRequestedOrBooked = siteVisits.length;
    const siteVisitsAttended = siteVisits.filter((v) =>
      ['CHECKED_IN', 'COMPLETED'].includes(v.status)
    ).length;
    const offersOrNegotiation = await leadRepository.count({
      ...(query.employeeId ? { assignedEmployee: query.employeeId } : {}),
      status: 'NEGOTIATION',
    });
    const conversions = bookings.filter((b) => b.status !== 'CANCELLED').length;

    // Per-employee quality & conversion breakdown (never volume-only!)
    const callingRoles = users.filter((u) =>
      ['TELECALLER', 'SALES_EXECUTIVE', 'FIELD_AGENT', 'SALES_MANAGER'].includes(u.roleName)
    );
    const filteredEmployees = query.branch && query.branch !== 'ALL'
      ? callingRoles.filter((u) => u.employee?.branch === query.branch)
      : callingRoles;

    const agentBreakdown = await Promise.all(
      filteredEmployees.map(async (u) => {
        const [uAggRows, uLeads, uQualified, uVisits, uBookings] = await Promise.all([
          callRepository.getCallMetricsAggregate({ ...match, agent: new mongoose.Types.ObjectId(u.id) }),
          leadRepository.count({ assignedEmployee: u.id }),
          leadRepository.count({
            assignedEmployee: u.id,
            status: { $in: ['QUALIFIED', 'SITE_VISIT_SCHEDULED', 'NEGOTIATION', 'BOOKED'] },
          }),
          siteVisitRepo.count({ assignedEmployee: u.id, status: { $in: ['CHECKED_IN', 'COMPLETED'] } }),
          bookingRepo.count({ closedBy: u.id, status: { $ne: 'CANCELLED' } }),
        ]);
        const uAgg = uAggRows[0] || {
          totalAttempted: 0,
          providerConfirmedConnected: 0,
          manualLoggedCount: 0,
          totalTalkSeconds: 0,
        };
        return {
          userId: u.id,
          name: u.name,
          role: u.roleName,
          branch: u.employee?.branch || 'Mumbai HQ - Bandra',
          totalAttempted: uAgg.totalAttempted,
          providerConfirmedConnected: uAgg.providerConfirmedConnected,
          manualLoggedCount: uAgg.manualLoggedCount,
          totalTalkSeconds: uAgg.totalTalkSeconds,
          leadsAssigned: uLeads,
          qualifiedLeads: uQualified,
          visitsAttended: uVisits,
          conversions: uBookings,
        };
      })
    );

    return {
      summary: {
        totalAttempted: agg.totalAttempted,
        providerConfirmedConnected: agg.providerConfirmedConnected,
        manualLoggedCount: agg.manualLoggedCount,
        unansweredCount: agg.unansweredCount,
        busyCount: agg.busyCount,
        failedCount: agg.failedCount,
        totalTalkSeconds: agg.totalTalkSeconds,
        avgDurationSeconds,
        leadsContacted,
        leadsNotContacted: Math.max(0, leadsTotal - leadsContacted),
        followUpsCompleted,
        followUpsOverdue,
        qualifiedLeads,
        siteVisitsRequestedOrBooked,
        siteVisitsAttended,
        offersOrNegotiation,
        conversions,
        recordingsSynced: agg.recordingsSynced,
        aiReviewedCount: agg.aiReviewedCount,
      },
      agentBreakdown,
      branches: Array.from(new Set(users.map((u) => u.employee?.branch).filter(Boolean))),
    };
  }
}

module.exports = new CallReportsService();

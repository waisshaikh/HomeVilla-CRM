const { PERMISSIONS, ROLES } = require('../config/permissions');
const leadRepository = require('../repositories/lead.repository');
const propertyRepository = require('../repositories/property.repository');
const userRepository = require('../repositories/user.repository');
const {
  siteVisitRepo,
  taskRepo,
  bookingRepo,
  rentalAgreementRepo,
  maintenanceTicketRepo,
  supportTicketRepo,
} = require('../repositories/crm.repository');

class DashboardService {
  async getOverview(actor) {
    const perms = new Set(actor.permissions || []);
    const has = (p) => actor.role === ROLES.SUPER_ADMIN || perms.has(p);

    const canViewAllLeads = has(PERMISSIONS.LEADS_VIEW_ALL);
    const canViewAssignedLeads = canViewAllLeads || has(PERMISSIONS.LEADS_VIEW_ASSIGNED);
    const canViewProperties = has(PERMISSIONS.PROPERTIES_VIEW);
    const canApproveProperties = has(PERMISSIONS.PROPERTIES_APPROVE);
    const canViewVisits = has(PERMISSIONS.VISITS_VIEW);
    const canViewBookings = has(PERMISSIONS.BOOKINGS_VIEW);
    const canViewTasks = has(PERMISSIONS.TASKS_VIEW);
    const canViewRentals = has(PERMISSIONS.RENTALS_VIEW);
    const canViewSupport = has(PERMISSIONS.SUPPORT_VIEW);
    const canViewTeamPerf =
      has(PERMISSIONS.DASHBOARD_EXEC) ||
      (has(PERMISSIONS.REPORTS_VIEW) && canViewAllLeads) ||
      (has(PERMISSIONS.USERS_VIEW) && canViewAllLeads);

    const leadScope = canViewAllLeads ? {} : { assignedEmployee: actor.id };
    const visitScope = canViewAllLeads ? {} : { assignedEmployee: actor.id };
    const taskScope = canViewAllLeads ? {} : { assignedTo: actor.id };

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const [
      totalLeads,
      newLeads,
      hotLeads,
      bookedLeads,
      pendingFollowUps,
      propertyCounts,
      todaysSiteVisits,
      totalBookings,
      leadSources,
      leadStatuses,
      pendingApprovalsList,
      pendingTasksList,
      activeAgreements,
      openMaintenanceTickets,
      openSupportTickets,
    ] = await Promise.all([
      canViewAssignedLeads ? leadRepository.count(leadScope) : 0,
      canViewAssignedLeads ? leadRepository.count({ ...leadScope, status: 'NEW' }) : 0,
      canViewAssignedLeads ? leadRepository.count({ ...leadScope, temperature: 'HOT' }) : 0,
      canViewAssignedLeads ? leadRepository.count({ ...leadScope, status: 'BOOKED' }) : 0,
      canViewAssignedLeads
        ? leadRepository.count({
            ...leadScope,
            nextFollowUpAt: { $ne: null, $lte: endOfToday },
            status: { $nin: ['BOOKED', 'LOST'] },
          })
        : 0,
      canViewProperties ? propertyRepository.getStatusCounts() : null,
      canViewVisits
        ? siteVisitRepo.count({
            ...visitScope,
            scheduledAt: { $gte: startOfToday, $lte: endOfToday },
            status: { $ne: 'CANCELLED' },
          })
        : null,
      canViewBookings ? bookingRepo.count({ status: { $ne: 'CANCELLED' } }) : null,
      canViewAssignedLeads ? leadRepository.getLeadSourceStats(leadScope) : [],
      canViewAssignedLeads ? leadRepository.getLeadStatusStats(leadScope) : [],
      canApproveProperties
        ? propertyRepository.listProperties({ approvalStatus: 'PENDING_APPROVAL' }, { limit: 5 })
        : { items: [] },
      canViewTasks
        ? taskRepo.findAll(
            { ...taskScope, status: { $in: ['TODO', 'IN_PROGRESS'] } },
            { sort: { dueDate: 1 }, populate: 'assignedTo relatedLead', limit: 6 }
          )
        : [],
      canViewRentals ? rentalAgreementRepo.count({ status: 'ACTIVE' }) : null,
      canViewRentals ? maintenanceTicketRepo.count({ status: { $nin: ['RESOLVED', 'CLOSED'] } }) : null,
      canViewSupport ? supportTicketRepo.count({ status: { $nin: ['RESOLVED', 'CLOSED'] } }) : null,
    ]);

    let recentActivities = [];
    if (canViewAllLeads) {
      recentActivities = await leadRepository.listRecentActivities(10, {});
    } else if (canViewAssignedLeads) {
      const assignedLeads = await leadRepository.listLeads({ assignedEmployee: actor.id }, { limit: 50 });
      const leadIds = (assignedLeads.items || []).map((l) => l.id);
      if (leadIds.length > 0) {
        recentActivities = await leadRepository.listRecentActivities(10, { lead: { $in: leadIds } });
      }
    }

    let employeePerformance = [];
    if (canViewTeamPerf) {
      const teamUsers = await userRepository.listUsersWithEmployees({ isActive: true });
      const salesUsers = teamUsers.filter((u) =>
        ['SALES_MANAGER', 'SALES_EXECUTIVE', 'FIELD_AGENT', 'TELECALLER'].includes(u.roleName)
      );
      employeePerformance = await Promise.all(
        salesUsers.slice(0, 6).map(async (u) => {
          const [assignedCount, bookedCount, visitsCount] = await Promise.all([
            leadRepository.count({ assignedEmployee: u.id }),
            leadRepository.count({ assignedEmployee: u.id, status: 'BOOKED' }),
            siteVisitRepo.count({ assignedEmployee: u.id }),
          ]);
          return {
            userId: u.id,
            name: u.name,
            role: u.roleName,
            assignedLeads: assignedCount,
            bookings: bookedCount,
            siteVisits: visitsCount,
            conversionRate: assignedCount > 0 ? Number(((bookedCount / assignedCount) * 100).toFixed(1)) : 0,
          };
        })
      );
    }

    const conversionRate =
      canViewAssignedLeads && totalLeads > 0 ? Number(((bookedLeads / totalLeads) * 100).toFixed(1)) : 0;

    const pendingActions = [
      ...(canApproveProperties
        ? pendingApprovalsList.items.map((p) => ({
            id: `prop-${p.id}`,
            type: 'PROPERTY_APPROVAL',
            title: `Review: ${p.title}`,
            subtitle: `${p.locality}, ${p.city} • ${p.submittedBy?.name || 'Field Agent'}`,
            linkPath: '/admin/property-approvals',
            createdAt: p.submittedAt || p.createdAt,
          }))
        : []),
      ...(canViewTasks
        ? pendingTasksList.map((t) => ({
            id: `task-${t.id}`,
            type: 'TASK',
            title: t.title,
            subtitle: `Due ${new Date(t.dueDate).toLocaleDateString()} • ${t.priority}`,
            linkPath: '/admin/tasks',
            createdAt: t.dueDate,
          }))
        : []),
    ].slice(0, 8);

    return {
      metrics: {
        ...(canViewAssignedLeads ? { totalLeads, newLeads, hotLeads, pendingFollowUps, conversionRate } : {}),
        ...(canViewProperties && propertyCounts
          ? {
              totalProperties: propertyCounts.total,
              availableProperties: propertyCounts.available,
              ...(canApproveProperties
                ? {
                    pendingPropertyApprovals: propertyCounts.pendingApproval,
                    publishedProperties: propertyCounts.published,
                  }
                : {}),
            }
          : {}),
        ...(canViewVisits ? { todaysSiteVisits } : {}),
        ...(canViewBookings ? { totalBookings } : {}),
        ...(canViewRentals ? { activeAgreements, openMaintenanceTickets } : {}),
        ...(canViewSupport ? { openSupportTickets } : {}),
      },
      leadSources,
      leadStatuses,
      recentActivities,
      employeePerformance,
      pendingActions,
    };
  }
}

module.exports = new DashboardService();

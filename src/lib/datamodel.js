// ── DEFAULT PERMISSIONS (Settings থেকে বদলানো যাবে) ────────────
export const DEFAULT_PERMISSIONS = {
  admin: {
    dashboard:true, leads:true, clients:true, tasks:true, team:true, branches:true,
    scholarships:true, marketing:true, coursefinder:true, appointments:true,
    payments:true, accounts:true, chat:true, blog:true, settings:true,
    seeAllBranches:true, manageSalary:true, manageCommission:true,
    approveDocuments:true, manageRoles:true, viewAgreements:true, manageAggregators:true,
  },
  branch_manager: {
    dashboard:true, leads:true, clients:true, tasks:true, team:true, branches:true,
    scholarships:true, marketing:true, coursefinder:true, appointments:true,
    payments:true, accounts:true, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:true, manageCommission:false,
    approveDocuments:true, manageRoles:false, viewAgreements:true, manageAggregators:false,
  },
  team_member: {
    dashboard:true, leads:true, clients:true, tasks:true, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:true,
    payments:false, accounts:true, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:true, manageRoles:false, viewAgreements:true,
  },
  intern: {
    dashboard:true, leads:true, clients:true, tasks:true, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:true,
    payments:false, accounts:false, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:false,
  },
  partner: {
    dashboard:true, leads:true, clients:false, tasks:false, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:false,
    payments:false, accounts:false, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:false, seeReferralStatus:true,
  },
  aggregator: {
    dashboard:true, leads:false, clients:true, tasks:false, team:false, branches:false,
    scholarships:false, marketing:false, coursefinder:false, appointments:false,
    payments:false, accounts:false, chat:false, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:false,
  },
  student: {
    dashboard:true, leads:false, clients:true, tasks:false, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:true,
    payments:true, accounts:false, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:true,
  },
};

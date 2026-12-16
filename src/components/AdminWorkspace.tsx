import React, { useMemo, useState } from 'react';
import { Check, Flag, ShieldBan, ShieldCheck, X } from 'lucide-react';
import {
  AppNotification,
  DonationRequest,
  FoodDonation,
  User,
  VerificationStatus,
} from '../types';
import { WorkspaceShell } from './WorkspaceShell';
import {
  downloadCsv,
  formatDateTime,
  getDonationStatusDisplay,
  getPickupStatusDisplay,
  getRequestStatusDisplay,
  getVerificationDisplay,
} from '../utils/formatters';

interface AdminWorkspaceProps {
  user: User;
  allUsers: User[];
  donations: FoodDonation[];
  requests: DonationRequest[];
  notifications: AppNotification[];
  onVerifyNgo: (
    ngoUserId: string,
    status: Extract<VerificationStatus, 'APPROVED' | 'REJECTED'>,
    notes: string
  ) => void;
  onToggleSuspension: (userId: string) => void;
  onModerateDonation: (
    donationId: string,
    action: 'FLAG' | 'RESTORE' | 'EXPIRE',
    reason?: string
  ) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSwitchUser: (userId: string) => void;
  onLogout: () => void;
  onResetDemo: () => void;
}

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({
  user,
  allUsers,
  donations,
  requests,
  notifications,
  onVerifyNgo,
  onToggleSuspension,
  onModerateDonation,
  onMarkNotificationRead,
  onMarkAllRead,
  onSwitchUser,
  onLogout,
  onResetDemo,
}) => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'DONOR' | 'NGO'>('ALL');
  const [donationFilter, setDonationFilter] = useState<string>('ALL');
  const [flagModalId, setFlagModalId] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState('');

  const donors = useMemo(() => allUsers.filter((u) => u.role === 'DONOR'), [allUsers]);
  const ngos = useMemo(() => allUsers.filter((u) => u.role === 'NGO'), [allUsers]);
  const pendingNgos = useMemo(
    () => ngos.filter((u) => u.verificationStatus === 'PENDING'),
    [ngos]
  );

  const completedDonationsCount = donations.filter(
    (d) => d.status === 'COMPLETED'
  ).length;
  const expiredDonationsCount = donations.filter(
    (d) => d.status === 'EXPIRED'
  ).length;
  const totalRescuedUnits = requests
    .filter((r) => r.status === 'COMPLETED')
    .reduce((sum, r) => sum + r.requestedQuantity, 0);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { batches: number; totalUnits: number; remainingUnits: number }>();
    donations.forEach((d) => {
      const existing = map.get(d.category) ?? {
        batches: 0,
        totalUnits: 0,
        remainingUnits: 0,
      };
      map.set(d.category, {
        batches: existing.batches + 1,
        totalUnits: existing.totalUnits + d.totalQuantity,
        remainingUnits: existing.remainingUnits + d.remainingQuantity,
      });
    });
    return Array.from(map.entries());
  }, [donations]);

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      if (u.role === 'ADMIN') return false;
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      return true;
    });
  }, [allUsers, userRoleFilter]);

  const filteredDonations = useMemo(() => {
    if (donationFilter === 'ALL') return donations;
    return donations.filter((d) => d.status === donationFilter);
  }, [donations, donationFilter]);

  const handleExportReport = () => {
    downloadCsv(
      'foodbridge-platform-report.csv',
      donations.map((d) => ({
        DonationID: d.id,
        FoodName: d.foodName,
        Category: d.category,
        Donor: d.organizationName,
        City: d.city,
        TotalQty: `${d.totalQuantity} ${d.unit}`,
        RemainingQty: `${d.remainingQuantity} ${d.unit}`,
        Storage: d.storageConditions,
        Status: d.status,
        CreatedAt: formatDateTime(d.createdAt),
      }))
    );
    setFeedback('Platform donation report exported to CSV.');
  };

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagModalId) return;
    onModerateDonation(
      flagModalId,
      'FLAG',
      flagReason.trim() || 'Flagged by admin for safety verification.'
    );
    setFlagModalId(null);
    setFlagReason('');
    setFeedback('Donation listing flagged and donor notified.');
  };

  return (
    <WorkspaceShell
      user={user}
      allUsers={allUsers}
      navItems={[
        { id: 'overview', label: 'Platform Overview' },
        { id: 'verification', label: 'NGO Verification', badgeCount: pendingNgos.length },
        { id: 'donations', label: 'Donations Monitor', badgeCount: donations.length },
        { id: 'requests', label: 'Requests & Pickups', badgeCount: requests.length },
        { id: 'users', label: 'User Accounts', badgeCount: donors.length + ngos.length },
      ]}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      notifications={notifications}
      onMarkNotificationRead={onMarkNotificationRead}
      onMarkAllRead={onMarkAllRead}
      onSwitchUser={onSwitchUser}
      onLogout={onLogout}
      onResetDemo={onResetDemo}
      primaryAction={{
        label: 'Download CSV Report',
        onClick: handleExportReport,
      }}
    >
      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200 mb-6">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Registered Donors</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {donors.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Registered NGOs</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {ngos.length}{' '}
            <span className="text-xs font-sans font-medium text-amber-700">
              ({pendingNgos.length} pending)
            </span>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Total Donations</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {donations.length}{' '}
            <span className="text-xs font-sans font-medium text-rose-700">
              ({expiredDonationsCount} expired)
            </span>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Completed Donations</div>
          <div className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums mt-1">
            {completedDonationsCount}{' '}
            <span className="text-xs font-sans font-medium text-slate-500">
              ({totalRescuedUnits} units)
            </span>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between gap-4">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW & REPORTS */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Surplus Volume by Food Category
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Live distribution across active, reserved, and completed batches.
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 px-4 text-right">Batches</th>
                      <th className="py-2.5 px-4 text-right">Listed Units</th>
                      <th className="py-2.5 pl-4 text-right">Unreserved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {categoryBreakdown.map(([cat, stats]) => (
                      <tr key={cat}>
                        <td className="py-3 pr-4 font-medium text-slate-900">{cat}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {stats.batches}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                          {stats.totalUnits}
                        </td>
                        <td className="py-3 pl-4 text-right font-mono tabular-nums text-emerald-700">
                          {stats.remainingUnits}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Pending NGO Verifications
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('verification')}
                  className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
                >
                  View Queue →
                </button>
              </div>
              {pendingNgos.length === 0 ? (
                <p className="text-sm text-slate-600 py-4">
                  All registered NGOs have been reviewed.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingNgos.map((ngo) => (
                    <div key={ngo.id} className="py-3.5 space-y-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {ngo.organizationName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {ngo.city} · Doc{' '}
                          <span className="font-mono text-slate-700">
                            {ngo.registrationDocNumber}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onVerifyNgo(ngo.id, 'APPROVED', 'Verified by Admin Console.');
                            setFeedback(`${ngo.organizationName} approved for food pickup requests.`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 cursor-pointer"
                        >
                          Approve NGO
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onVerifyNgo(ngo.id, 'REJECTED', 'Registration document mismatch.');
                            setFeedback(`${ngo.organizationName} verification rejected.`);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NGO VERIFICATION QUEUE */}
      {activeTab === 'verification' && (
        <section className="space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              NGO Verification Management
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Review organization registration documents before granting donation request permissions.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {ngos.map((ngo) => {
              const vInfo = getVerificationDisplay(ngo.verificationStatus);
              return (
                <div
                  key={ngo.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-semibold ${vInfo.textColor}`}>{vInfo.label}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-700">
                        Doc: {ngo.registrationDocNumber || 'None provided'}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {ngo.organizationName} ({ngo.organizationType})
                    </h2>
                    <div className="text-xs text-slate-600">
                      Coordinator: {ngo.fullName} · {ngo.email} ·{' '}
                      <span className="font-mono">{ngo.phone}</span> · {ngo.address}, {ngo.city}
                    </div>
                    {ngo.verificationNotes && (
                      <p className="text-xs text-slate-500">Notes: {ngo.verificationNotes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {ngo.verificationStatus !== 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => {
                          onVerifyNgo(ngo.id, 'APPROVED', 'Verified registration credentials.');
                          setFeedback(`${ngo.organizationName} is now a verified NGO.`);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {ngo.verificationStatus !== 'REJECTED' && (
                      <button
                        type="button"
                        onClick={() => {
                          onVerifyNgo(
                            ngo.id,
                            'REJECTED',
                            'Additional registration verification required.'
                          );
                          setFeedback(`${ngo.organizationName} marked as Rejected.`);
                        }}
                        className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: DONATIONS MONITOR */}
      {activeTab === 'donations' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Donations & Safety Moderation
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Monitor active, expired, and flagged food listings across all donor kitchens.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
              {['ALL', 'AVAILABLE', 'PARTIALLY_RESERVED', 'EXPIRED', 'FLAGGED', 'COMPLETED'].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setDonationFilter(st)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      donationFilter === st
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st === 'ALL'
                      ? 'All'
                      : st === 'PARTIALLY_RESERVED'
                      ? 'Partial'
                      : st.charAt(0) + st.slice(1).toLowerCase()}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Food Item</th>
                  <th className="py-3 px-4">Donor</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4 text-right">Remaining / Total</th>
                  <th className="py-3 px-4">Storage</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredDonations.map((d) => {
                  const st = getDonationStatusDisplay(d.status);
                  return (
                    <tr key={d.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">{d.foodName}</td>
                      <td className="py-3 px-4 text-slate-600">{d.organizationName}</td>
                      <td className="py-3 px-4 text-slate-600">{d.city}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {d.remainingQuantity} / {d.totalQuantity} {d.unit}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{d.storageConditions}</td>
                      <td className={`py-3 px-4 text-xs font-semibold ${st.textColor}`}>
                        {st.label}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        {d.status !== 'FLAGGED' && d.status !== 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setFlagModalId(d.id);
                              setFlagReason('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Flag className="w-3 h-3" />
                            <span>Flag</span>
                          </button>
                        )}
                        {d.status === 'FLAGGED' && (
                          <button
                            type="button"
                            onClick={() => {
                              onModerateDonation(d.id, 'RESTORE');
                              setFeedback(`Listing "${d.foodName}" restored.`);
                            }}
                            className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            Restore
                          </button>
                        )}
                        {(d.status === 'AVAILABLE' || d.status === 'PARTIALLY_RESERVED') && (
                          <button
                            type="button"
                            onClick={() => {
                              onModerateDonation(d.id, 'EXPIRE');
                              setFeedback(`Listing "${d.foodName}" marked as Expired.`);
                            }}
                            className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Expire
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: REQUESTS & PICKUPS */}
      {activeTab === 'requests' && (
        <section className="space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Platform Requests & Pickup Ledger
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Central audit log of every request, reservation, and pickup handover.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Food Item</th>
                  <th className="py-3 px-4">Donor</th>
                  <th className="py-3 px-4">NGO</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4">Request Status</th>
                  <th className="py-3 px-4">Pickup Status</th>
                  <th className="py-3 px-4">Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {requests.map((r) => {
                  const rSt = getRequestStatusDisplay(r.status);
                  const pSt = r.pickup ? getPickupStatusDisplay(r.pickup.status) : null;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">{r.foodName}</td>
                      <td className="py-3 px-4 text-slate-600">{r.donorOrganization}</td>
                      <td className="py-3 px-4 text-slate-600">{r.ngoOrganization}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {r.requestedQuantity} {r.unit}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${rSt.textColor}`}>
                        {rSt.label}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${pSt?.textColor ?? 'text-slate-400'}`}>
                        {pSt ? pSt.label : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {r.pickup?.pickupCode ?? '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: USER ACCOUNTS */}
      {activeTab === 'users' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Registered Users & Organizations
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Suspend or restore Donor and NGO accounts as needed.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
              {(['ALL', 'DONOR', 'NGO'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setUserRoleFilter(r)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    userRoleFilter === r
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r === 'ALL' ? 'All Accounts' : r === 'DONOR' ? 'Donors' : 'NGOs'}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((u) => {
                  const isSuspended = u.accountStatus === 'SUSPENDED';
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{u.organizationName}</div>
                        <div className="text-xs text-slate-500">{u.organizationType}</div>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-700">{u.role}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{u.fullName}</div>
                        <div className="font-mono text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{u.city}</td>
                      <td
                        className={`py-3 px-4 text-xs font-semibold ${
                          isSuspended ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {isSuspended ? 'Suspended' : 'Active'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            onToggleSuspension(u.id);
                            setFeedback(
                              `${u.organizationName} ${
                                isSuspended ? 'reactivated' : 'suspended'
                              }.`
                            );
                          }}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                            isSuspended
                              ? 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                              : 'border-slate-300 text-rose-700 hover:bg-rose-50'
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Reactivate</span>
                            </>
                          ) : (
                            <>
                              <ShieldBan className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* FLAG DONATION MODAL */}
      {flagModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Flag Listing for Review
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Flagging hides this listing from NGO discovery and notifies the donor.
            </p>
            <form onSubmit={handleFlagSubmit} className="mt-4 space-y-4">
              <textarea
                rows={3}
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                placeholder="e.g. Unclear preparation timestamp or missing allergen info."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFlagModalId(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-medium hover:bg-rose-800 cursor-pointer"
                >
                  Flag Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};

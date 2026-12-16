import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Search, ShieldAlert, X } from 'lucide-react';
import {
  AppNotification,
  DonationRequest,
  FoodCategory,
  FoodDonation,
  PickupStatus,
  User,
} from '../types';
import { SafeImage } from './SafeImage';
import { WorkspaceShell } from './WorkspaceShell';
import {
  downloadCsv,
  formatDateTime,
  formatTimeRemaining,
  getDonationStatusDisplay,
  getPickupStatusDisplay,
  getRequestStatusDisplay,
  getVerificationDisplay,
} from '../utils/formatters';

interface NgoWorkspaceProps {
  user: User;
  allUsers: User[];
  donations: FoodDonation[];
  requests: DonationRequest[];
  notifications: AppNotification[];
  onSubmitRequest: (
    ngo: User,
    donation: FoodDonation,
    payload: {
      requestedQuantity: number;
      expectedPickupTime: string;
      peopleToServe: number;
      message: string;
    }
  ) => { ok: true; request: DonationRequest } | { ok: false; error: string };
  onAdvancePickup: (
    requestId: string,
    nextStatus: PickupStatus,
    actorRole: 'DONOR' | 'NGO'
  ) => void;
  onUpdateProfile: (
    userId: string,
    updates: Pick<
      User,
      'fullName' | 'phone' | 'organizationName' | 'organizationType' | 'address' | 'city'
    >
  ) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSwitchUser: (userId: string) => void;
  onLogout: () => void;
  onResetDemo: () => void;
}

const CATEGORIES: ('All' | FoodCategory)[] = [
  'All',
  'Cooked Food',
  'Bakery & Bread',
  'Fresh Produce',
  'Packaged Dry Goods',
  'Dairy & Beverages',
];

export const NgoWorkspace: React.FC<NgoWorkspaceProps> = ({
  user,
  allUsers,
  donations,
  requests,
  notifications,
  onSubmitRequest,
  onAdvancePickup,
  onUpdateProfile,
  onMarkNotificationRead,
  onMarkAllRead,
  onSwitchUser,
  onLogout,
  onResetDemo,
}) => {
  const [activeTab, setActiveTab] = useState<string>('discover');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FoodCategory>('All');
  const [minQty, setMinQty] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>('ALL');
  const [selectedDonation, setSelectedDonation] = useState<FoodDonation | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Request Form State
  const [reqQty, setReqQty] = useState('30');
  const [expectedPickupTime, setExpectedPickupTime] = useState('Today, 08:00 PM');
  const [peopleToServe, setPeopleToServe] = useState('30');
  const [reqMessage, setReqMessage] = useState('');
  const [reqError, setReqError] = useState<string | null>(null);

  // Food Suitability Collection Confirmation Modal
  const [collectConfirmReq, setCollectConfirmReq] = useState<DonationRequest | null>(null);
  const [suitabilityChecked, setSuitabilityChecked] = useState(false);

  // Profile Edit
  const [profName, setProfName] = useState(user.fullName);
  const [profPhone, setProfPhone] = useState(user.phone);
  const [profOrgName, setProfOrgName] = useState(user.organizationName);
  const [profOrgType, setProfOrgType] = useState(user.organizationType);
  const [profAddress, setProfAddress] = useState(user.address);
  const [profCity, setProfCity] = useState(user.city);

  const isApproved = user.verificationStatus === 'APPROVED';
  const verificationInfo = getVerificationDisplay(user.verificationStatus);

  const availableCities = useMemo(() => {
    const set = new Set(donations.map((d) => d.city));
    return ['All', ...Array.from(set).sort()];
  }, [donations]);

  const filteredDonations = useMemo(() => {
    return donations.filter((d) => {
      if (d.status !== 'AVAILABLE' && d.status !== 'PARTIALLY_RESERVED') return false;
      if (d.remainingQuantity <= 0) return false;
      if (cityFilter !== 'All' && d.city !== cityFilter) return false;
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      if (minQty && d.remainingQuantity < Number(minQty)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const match =
          d.foodName.toLowerCase().includes(q) ||
          d.organizationName.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [donations, cityFilter, categoryFilter, minQty, searchQuery]);

  const myRequests = useMemo(
    () => requests.filter((r) => r.ngoId === user.id),
    [requests, user.id]
  );

  const visibleRequests = useMemo(() => {
    if (requestStatusFilter === 'ALL') return myRequests;
    return myRequests.filter((r) => r.status === requestStatusFilter);
  }, [myRequests, requestStatusFilter]);

  const activePickups = myRequests.filter(
    (r) => r.status === 'APPROVED' && r.pickup && r.pickup.status !== 'COLLECTED'
  );
  const completedRequests = myRequests.filter((r) => r.status === 'COMPLETED');
  const totalMealsCollected = completedRequests.reduce(
    (sum, r) => sum + r.peopleToServe,
    0
  );

  const openDetailModal = (donation: FoodDonation) => {
    setSelectedDonation(donation);
    const defaultQty = Math.min(30, donation.remainingQuantity);
    setReqQty(String(defaultQty));
    setPeopleToServe(String(defaultQty));
    setExpectedPickupTime('Today, 08:00 PM');
    setReqMessage('');
    setReqError(null);
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDonation) return;
    setReqError(null);

    const qty = Number(reqQty);
    const people = Number(peopleToServe);
    if (Number.isNaN(qty) || qty <= 0) {
      setReqError('Enter a valid quantity greater than zero.');
      return;
    }
    if (Number.isNaN(people) || people <= 0) {
      setReqError('Enter the number of people to be served.');
      return;
    }

    const res = onSubmitRequest(user, selectedDonation, {
      requestedQuantity: qty,
      expectedPickupTime,
      peopleToServe: people,
      message: reqMessage,
    });

    if (!res.ok) {
      setReqError(res.error);
      return;
    }

    setSelectedDonation(null);
    setFeedback(
      `Donation request submitted for ${qty} ${selectedDonation.unit} of ${selectedDonation.foodName}. Donor notified.`
    );
    setActiveTab('requests');
  };

  const handleConfirmCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectConfirmReq || !suitabilityChecked) return;
    onAdvancePickup(collectConfirmReq.id, 'COLLECTED', 'NGO');
    setFeedback(
      `Collection confirmed for ${collectConfirmReq.foodName}. Record added to completed history.`
    );
    setCollectConfirmReq(null);
    setSuitabilityChecked(false);
  };

  const handleExportHistory = () => {
    downloadCsv(
      `foodbridge-ngo-collections-${user.city.toLowerCase()}.csv`,
      myRequests.map((r) => ({
        RequestID: r.id,
        FoodItem: r.foodName,
        Donor: r.donorOrganization,
        RequestedQty: `${r.requestedQuantity} ${r.unit}`,
        PeopleServed: r.peopleToServe,
        Status: r.status,
        PickupStatus: r.pickup?.status ?? 'N/A',
        PickupCode: r.pickup?.pickupCode ?? 'N/A',
        UpdatedAt: formatDateTime(r.updatedAt),
      }))
    );
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(user.id, {
      fullName: profName,
      phone: profPhone,
      organizationName: profOrgName,
      organizationType: profOrgType,
      address: profAddress,
      city: profCity,
    });
    setFeedback('NGO organization details updated.');
  };

  return (
    <WorkspaceShell
      user={user}
      allUsers={allUsers}
      navItems={[
        { id: 'discover', label: 'Available Food', badgeCount: filteredDonations.length },
        { id: 'requests', label: 'My Requests', badgeCount: myRequests.length },
        { id: 'pickups', label: 'Pickup Schedule', badgeCount: activePickups.length },
        { id: 'history', label: 'Collection History', badgeCount: completedRequests.length },
        { id: 'profile', label: 'NGO Profile' },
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
        label: 'Browse Available Food',
        onClick: () => setActiveTab('discover'),
      }}
    >
      {/* NGO Verification Banner if Pending or Rejected */}
      {!isApproved && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-amber-950">
                Verification Status: {verificationInfo.label}
              </div>
              <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                Registration Document:{' '}
                <span className="font-mono font-semibold">{user.registrationDocNumber}</span>.
                Only admin-approved NGOs can submit pickup requests. Switch to the Admin Console via the sidebar to approve this organization immediately and test the gate.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSwitchUser('usr_admin_1')}
            className="px-4 py-2 rounded-lg bg-amber-900 text-white text-xs font-medium hover:bg-amber-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Review in Admin Console
          </button>
        </div>
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200 mb-6">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Verification State</div>
          <div className={`text-sm font-semibold mt-1.5 ${verificationInfo.textColor}`}>
            {verificationInfo.label}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Live Food Batches</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {filteredDonations.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Scheduled Pickups</div>
          <div className="font-mono text-2xl font-semibold text-sky-700 tabular-nums mt-1">
            {activePickups.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">People Served</div>
          <div className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums mt-1">
            {totalMealsCollected}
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

      {/* TAB 1: DISCOVER AVAILABLE FOOD */}
      {activeTab === 'discover' && (
        <section className="space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Discover Available Food Donations
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Filter surplus batches by location, category, and minimum servings before the pickup deadline.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search food name, kitchen, or city..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="lg:col-span-3">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                aria-label="Filter by city"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {availableCities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Cities' : c}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | FoodCategory)}
                aria-label="Filter by category"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <input
                type="number"
                min={0}
                value={minQty}
                onChange={(e) => setMinQty(e.target.value)}
                placeholder="Min qty"
                aria-label="Minimum quantity"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          {filteredDonations.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                No matching donations available
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Try clearing your city or quantity filters to view all active batches.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCityFilter('All');
                  setCategoryFilter('All');
                  setMinQty('');
                }}
                className="mt-4 px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDonations.map((d) => {
                const statusInfo = getDonationStatusDisplay(d.status);
                const deadline = formatTimeRemaining(d.pickupDeadline);
                return (
                  <article
                    key={d.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-slate-100">
                      <SafeImage
                        src={d.imageUrl}
                        alt={d.foodName}
                        fallbackTitle={d.foodName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500 truncate">
                          {d.category} · {d.city}
                        </span>
                        <span className={`font-semibold shrink-0 ${statusInfo.textColor}`}>
                          {statusInfo.label}
                        </span>
                      </div>

                      <h2 className="font-display text-lg font-semibold text-slate-900 mt-1.5 leading-snug">
                        {d.foodName}
                      </h2>
                      <p className="text-xs text-slate-600 mt-1">
                        {d.organizationName} ({d.organizationType})
                      </p>

                      <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <div className="text-slate-500">Available</div>
                          <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                            {d.remainingQuantity} {d.unit}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Cutoff</div>
                          <div
                            className={`font-mono font-semibold tabular-nums mt-0.5 ${
                              deadline.isUrgent ? 'text-amber-700' : 'text-slate-900'
                            }`}
                          >
                            {deadline.label}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 text-xs text-slate-600 space-y-1">
                        <div>
                          Storage: <span className="font-medium text-slate-800">{d.storageConditions}</span>
                        </div>
                        <div>
                          Allergens: <span className="font-medium text-slate-800">{d.allergens.join(', ')}</span>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-500">{d.dietaryType}</span>
                        <button
                          type="button"
                          onClick={() => openDetailModal(d)}
                          className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          View Details & Request
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: MY REQUESTS */}
      {activeTab === 'requests' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Submitted Donation Requests
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Track approval status, pickup codes, and donor feedback.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
              {(['ALL', 'PENDING', 'APPROVED', 'COMPLETED', 'REJECTED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRequestStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    requestStatusFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {visibleRequests.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              No requests in this status view.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {visibleRequests.map((req) => {
                const st = getRequestStatusDisplay(req.status);
                return (
                  <div
                    key={req.id}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold ${st.textColor}`}>{st.label}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">
                          {req.donorOrganization}
                        </span>
                        {req.pickup && (
                          <>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono font-semibold text-slate-900">
                              Pickup Code {req.pickup.pickupCode}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-semibold text-slate-900">
                        {req.foodName}
                      </h2>
                      <div className="text-xs text-slate-600 flex flex-wrap gap-x-5 gap-y-1">
                        <span>
                          Requested:{' '}
                          <strong className="font-mono text-slate-900 tabular-nums">
                            {req.requestedQuantity} {req.unit}
                          </strong>
                        </span>
                        <span>
                          Expected Pickup:{' '}
                          <strong className="text-slate-900">{req.expectedPickupTime}</strong>
                        </span>
                        <span>
                          People to Serve:{' '}
                          <strong className="font-mono text-slate-900 tabular-nums">
                            {req.peopleToServe}
                          </strong>
                        </span>
                      </div>
                      {req.status === 'REJECTED' && req.rejectionReason && (
                        <div className="text-xs text-rose-700 mt-1">
                          Reason: {req.rejectionReason}
                        </div>
                      )}
                    </div>

                    {req.status === 'APPROVED' && req.pickup && req.pickup.status !== 'COLLECTED' && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('pickups')}
                        className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Manage Pickup
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: SCHEDULED PICKUPS */}
      {activeTab === 'pickups' && (
        <section className="space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Pickup Schedule & Collection Confirmation
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Present your pickup code at the donor kitchen, inspect food suitability, and confirm collection.
            </p>
          </div>

          {activePickups.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              No active pickups scheduled right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activePickups.map((req) => {
                const pickup = req.pickup!;
                const pStatus = getPickupStatusDisplay(pickup.status);
                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        Pickup Code: {pickup.pickupCode}
                      </span>
                      <span className={`text-xs font-semibold ${pStatus.textColor}`}>
                        {pStatus.label}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-lg font-semibold text-slate-900">
                        {req.foodName}
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Donor: {req.donorOrganization} ·{' '}
                        <span className="font-mono">{req.requestedQuantity} {req.unit}</span>
                      </p>
                    </div>

                    <div className="space-y-2 text-xs border-t border-b border-slate-100 py-3">
                      <div>
                        <span className="text-slate-500">Pickup Location: </span>
                        <span className="font-medium text-slate-900">{pickup.pickupLocation}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-6 gap-y-1">
                        <span>
                          <span className="text-slate-500">Window: </span>
                          <span className="font-medium text-slate-900">
                            {pickup.scheduledDate} · {pickup.scheduledTime}
                          </span>
                        </span>
                        <span>
                          <span className="text-slate-500">Donor Phone: </span>
                          <span className="font-mono font-medium text-slate-900">
                            {pickup.donorContact}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-end gap-3">
                      {pickup.status === 'SCHEDULED' && (
                        <button
                          type="button"
                          onClick={() => onAdvancePickup(req.id, 'IN_PROGRESS', 'NGO')}
                          className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          Mark En Route (In Progress)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCollectConfirmReq(req);
                          setSuitabilityChecked(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm Food Collected</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: HISTORY */}
      {activeTab === 'history' && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Collection History
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Complete log of collected donations and community distributions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportHistory}
              disabled={myRequests.length === 0}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Download CSV
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Food Batch</th>
                  <th className="py-3 px-4">Donor Kitchen</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4 text-right">People Served</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {myRequests.map((r) => {
                  const st = getRequestStatusDisplay(r.status);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">{r.foodName}</td>
                      <td className="py-3 px-4 text-slate-600">{r.donorOrganization}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {r.requestedQuantity} {r.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {r.peopleToServe}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${st.textColor}`}>
                        {st.label}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-500">
                        {formatDateTime(r.updatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: PROFILE */}
      {activeTab === 'profile' && (
        <section className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                NGO Organization Profile
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Registration Document:{' '}
                <span className="font-mono font-semibold text-slate-800">
                  {user.registrationDocNumber || 'N/A'}
                </span>
              </p>
            </div>
            <span className={`text-xs font-semibold ${verificationInfo.textColor}`}>
              {verificationInfo.label}
            </span>
          </div>

          <form onSubmit={handleProfileSave} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Coordinator Name
                </label>
                <input
                  type="text"
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  NGO Name
                </label>
                <input
                  type="text"
                  value={profOrgName}
                  onChange={(e) => setProfOrgName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Organization Category
                </label>
                <input
                  type="text"
                  value={profOrgType}
                  onChange={(e) => setProfOrgType(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Address
                </label>
                <input
                  type="text"
                  value={profAddress}
                  onChange={(e) => setProfAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={profCity}
                  onChange={(e) => setProfCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </section>
      )}

      {/* VIEW DETAILS & REQUEST MODAL */}
      {selectedDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
              <div>
                <div className="text-xs text-slate-500">
                  {selectedDonation.category} · {selectedDonation.dietaryType} ·{' '}
                  {selectedDonation.city}
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {selectedDonation.foodName}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Donated by {selectedDonation.organizationName} ({selectedDonation.organizationType})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDonation(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs mb-5">
              <div>
                <div className="text-slate-500">Remaining Quantity</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">
                  {selectedDonation.remainingQuantity} of {selectedDonation.totalQuantity}{' '}
                  {selectedDonation.unit}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Storage Conditions</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {selectedDonation.storageConditions}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Prepared At</div>
                <div className="font-mono text-slate-900 mt-0.5">
                  {formatDateTime(selectedDonation.preparationTime)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Pickup Deadline</div>
                <div className="font-mono font-semibold text-amber-800 mt-0.5">
                  {formatDateTime(selectedDonation.pickupDeadline)}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-slate-500">Allergens Declared</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {selectedDonation.allergens.join(', ')}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-slate-500">Pickup Address & Phone</div>
                <div className="text-slate-900 mt-0.5">
                  {selectedDonation.pickupAddress}, {selectedDonation.city} ·{' '}
                  <span className="font-mono">{selectedDonation.contactPhone}</span>
                </div>
              </div>
              {selectedDonation.notes && (
                <div className="sm:col-span-2">
                  <div className="text-slate-500">Kitchen Notes</div>
                  <div className="text-slate-800 mt-0.5">{selectedDonation.notes}</div>
                </div>
              )}
            </div>

            {!isApproved ? (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  Your organization must be approved by a FoodBridge administrator before submitting pickup requests.
                </div>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="space-y-4">
                {reqError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                    {reqError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Requested Quantity ({selectedDonation.unit})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={selectedDonation.remainingQuantity}
                      value={reqQty}
                      onChange={(e) => setReqQty(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      People to be Served
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={peopleToServe}
                      onChange={(e) => setPeopleToServe(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Expected Pickup Time
                    </label>
                    <input
                      type="text"
                      value={expectedPickupTime}
                      onChange={(e) => setExpectedPickupTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pickup & Transport Message
                  </label>
                  <textarea
                    rows={2}
                    value={reqMessage}
                    onChange={(e) => setReqMessage(e.target.value)}
                    placeholder="Share vehicle details, insulated carrier readiness, or community distribution plan..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedDonation(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 cursor-pointer"
                  >
                    Submit Donation Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* FOOD SUITABILITY COLLECTION MODAL */}
      {collectConfirmReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Confirm Food Inspection & Collection
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Batch: <strong className="text-slate-900">{collectConfirmReq.foodName}</strong> (
              {collectConfirmReq.requestedQuantity} {collectConfirmReq.unit})
            </p>
            <form onSubmit={handleConfirmCollection} className="mt-4 space-y-4">
              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={suitabilityChecked}
                  onChange={(e) => setSuitabilityChecked(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-700"
                />
                <span>
                  I have visually and thermally checked the food batch at pickup, verified packaging integrity, and confirm it is suitable for community distribution.
                </span>
              </label>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCollectConfirmReq(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!suitabilityChecked}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 disabled:opacity-40 cursor-pointer"
                >
                  Complete Collection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};

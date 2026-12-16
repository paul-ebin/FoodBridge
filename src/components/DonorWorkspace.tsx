import React, { useMemo, useState } from 'react';
import { Check, Plus, Upload, X } from 'lucide-react';
import {
  AppNotification,
  DietaryType,
  DonationRequest,
  FoodCategory,
  FoodDonation,
  PickupStatus,
  StorageCondition,
  User,
} from '../types';
import { PRESET_FOOD_IMAGES } from '../store/foodBridgeStore';
import { SafeImage } from './SafeImage';
import { WorkspaceShell } from './WorkspaceShell';
import {
  downloadCsv,
  formatDateTime,
  formatTimeRemaining,
  getDonationStatusDisplay,
  getPickupStatusDisplay,
  getRequestStatusDisplay,
} from '../utils/formatters';

interface DonorWorkspaceProps {
  user: User;
  allUsers: User[];
  donations: FoodDonation[];
  requests: DonationRequest[];
  notifications: AppNotification[];
  onCreateDonation: (
    donor: User,
    payload: Omit<
      FoodDonation,
      | 'id'
      | 'donorId'
      | 'donorName'
      | 'organizationName'
      | 'organizationType'
      | 'remainingQuantity'
      | 'status'
      | 'createdAt'
    >
  ) => void;
  onApproveRequest: (
    requestId: string,
    pickupOverrides?: { scheduledDate: string; scheduledTime: string }
  ) => { ok: true } | { ok: false; error: string };
  onRejectRequest: (requestId: string, reason: string) => void;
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

const FOOD_CATEGORIES: FoodCategory[] = [
  'Cooked Food',
  'Bakery & Bread',
  'Fresh Produce',
  'Packaged Dry Goods',
  'Dairy & Beverages',
];

const STORAGE_OPTIONS: StorageCondition[] = [
  'Hot Holding (>60°C)',
  'Refrigerated (≤4°C)',
  'Room Temperature',
  'Frozen (-18°C)',
];

const ALLERGEN_OPTIONS = [
  'Peanuts',
  'Cashews / Tree Nuts',
  'Dairy',
  'Wheat / Gluten',
  'Soy',
  'Mustard',
];

export const DonorWorkspace: React.FC<DonorWorkspaceProps> = ({
  user,
  allUsers,
  donations,
  requests,
  notifications,
  onCreateDonation,
  onApproveRequest,
  onRejectRequest,
  onAdvancePickup,
  onUpdateProfile,
  onMarkNotificationRead,
  onMarkAllRead,
  onSwitchUser,
  onLogout,
  onResetDemo,
}) => {
  const [activeTab, setActiveTab] = useState<string>('listings');
  const [showAddModal, setShowAddModal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rejectModalId, setRejectModalId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Add Donation Form State
  const [foodName, setFoodName] = useState('');
  const [category, setCategory] = useState<FoodCategory>('Cooked Food');
  const [dietaryType, setDietaryType] = useState<DietaryType>('Vegetarian');
  const [totalQuantity, setTotalQuantity] = useState('40');
  const [unit, setUnit] = useState<'servings' | 'kg' | 'boxes'>('servings');
  const [prepHoursAgo, setPrepHoursAgo] = useState('1');
  const [pickupHoursFromNow, setPickupHoursFromNow] = useState('4');
  const [storageConditions, setStorageConditions] = useState<StorageCondition>('Hot Holding (>60°C)');
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [pickupAddress, setPickupAddress] = useState(user.address);
  const [city, setCity] = useState(user.city);
  const [contactPhone, setContactPhone] = useState(user.phone);
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState(PRESET_FOOD_IMAGES[0].url);
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Profile edit state
  const [profName, setProfName] = useState(user.fullName);
  const [profPhone, setProfPhone] = useState(user.phone);
  const [profOrgName, setProfOrgName] = useState(user.organizationName);
  const [profOrgType, setProfOrgType] = useState(user.organizationType);
  const [profAddress, setProfAddress] = useState(user.address);
  const [profCity, setProfCity] = useState(user.city);

  const myDonations = useMemo(
    () => donations.filter((d) => d.donorId === user.id),
    [donations, user.id]
  );

  const myRequests = useMemo(
    () => requests.filter((r) => r.donorId === user.id),
    [requests, user.id]
  );

  const pendingRequests = myRequests.filter((r) => r.status === 'PENDING');
  const activePickups = myRequests.filter(
    (r) => r.status === 'APPROVED' && r.pickup && r.pickup.status !== 'COLLECTED'
  );
  const completedHistory = myRequests.filter((r) => r.status === 'COMPLETED');

  const totalServingsShared = completedHistory.reduce(
    (sum, r) => sum + r.requestedQuantity,
    0
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleAllergen = (allergen: string) => {
    setSelectedAllergens((prev) =>
      prev.includes(allergen) ? prev.filter((a) => a !== allergen) : [...prev, allergen]
    );
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const qty = Number(totalQuantity);
    if (!foodName.trim() || Number.isNaN(qty) || qty <= 0) {
      setFormError('Please provide a food name and a valid quantity greater than zero.');
      return;
    }
    if (!pickupAddress.trim() || !city.trim() || !contactPhone.trim()) {
      setFormError('Please provide pickup address, city, and contact phone.');
      return;
    }
    if (!safetyConfirmed) {
      setFormError('Please confirm the food safety and hygienic storage declaration.');
      return;
    }

    const prepIso = new Date(
      Date.now() - Number(prepHoursAgo || 1) * 3600 * 1000
    ).toISOString();
    const deadlineIso = new Date(
      Date.now() + Number(pickupHoursFromNow || 4) * 3600 * 1000
    ).toISOString();

    onCreateDonation(user, {
      foodName: foodName.trim(),
      category,
      dietaryType,
      totalQuantity: qty,
      unit,
      preparationTime: prepIso,
      pickupDeadline: deadlineIso,
      storageConditions,
      allergens: selectedAllergens.length > 0 ? selectedAllergens : ['None Declared'],
      safetyChecklistConfirmed: true,
      pickupAddress: pickupAddress.trim(),
      city: city.trim(),
      contactPhone: contactPhone.trim(),
      notes: notes.trim(),
      imageUrl,
    });

    setShowAddModal(false);
    setFoodName('');
    setNotes('');
    setSelectedAllergens([]);
    setSafetyConfirmed(false);
    setFeedback('Surplus food batch published and visible to verified NGOs.');
    setActiveTab('listings');
  };

  const handleApprove = (reqId: string) => {
    const res = onApproveRequest(reqId);
    if (!res.ok) {
      setFeedback(res.error);
    } else {
      setFeedback('Request approved, quantity reserved, and pickup code issued to the NGO.');
    }
  };

  const handleRejectConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalId) return;
    onRejectRequest(rejectModalId, rejectReason);
    setRejectModalId(null);
    setRejectReason('');
    setFeedback('Request declined and NGO notified.');
  };

  const handleExportHistory = () => {
    downloadCsv(
      `foodbridge-donor-history-${user.city.toLowerCase()}.csv`,
      myRequests.map((r) => ({
        RequestID: r.id,
        FoodItem: r.foodName,
        NGO: r.ngoOrganization,
        Quantity: `${r.requestedQuantity} ${r.unit}`,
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
    setFeedback('Organization profile updated.');
  };

  return (
    <WorkspaceShell
      user={user}
      allUsers={allUsers}
      navItems={[
        { id: 'listings', label: 'My Food Listings', badgeCount: myDonations.length },
        { id: 'requests', label: 'NGO Requests', badgeCount: pendingRequests.length },
        { id: 'pickups', label: 'Scheduled Pickups', badgeCount: activePickups.length },
        { id: 'history', label: 'Donation History', badgeCount: completedHistory.length },
        { id: 'profile', label: 'Organization Profile' },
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
        label: '+ Add Surplus Food',
        onClick: () => {
          setFormError(null);
          setShowAddModal(true);
        },
      }}
    >
      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200 mb-6">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Active Batches</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {myDonations.filter((d) => d.status === 'AVAILABLE' || d.status === 'PARTIALLY_RESERVED').length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Pending NGO Requests</div>
          <div className="font-mono text-2xl font-semibold text-amber-700 tabular-nums mt-1">
            {pendingRequests.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Pickups in Queue</div>
          <div className="font-mono text-2xl font-semibold text-sky-700 tabular-nums mt-1">
            {activePickups.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500">Units Successfully Shared</div>
          <div className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums mt-1">
            {totalServingsShared}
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

      {/* TAB 1: MY FOOD LISTINGS */}
      {activeTab === 'listings' && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Surplus Food Listings
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Track remaining servings, storage conditions, and collection deadlines across your batches.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Batch</span>
            </button>
          </div>

          {myDonations.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                No surplus batches posted yet
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                Publish your first surplus food listing with preparation time, storage details, and pickup cutoff so nearby verified NGOs can claim it.
              </p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="mt-5 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 cursor-pointer"
              >
                Add First Donation
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myDonations.map((d) => {
                const statusInfo = getDonationStatusDisplay(d.status);
                const deadline = formatTimeRemaining(d.pickupDeadline);
                const pctReserved = Math.round(
                  ((d.totalQuantity - d.remainingQuantity) / Math.max(1, d.totalQuantity)) * 100
                );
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
                          {d.category} · {d.dietaryType}
                        </span>
                        <span className={`font-semibold shrink-0 ${statusInfo.textColor}`}>
                          {statusInfo.label}
                        </span>
                      </div>

                      <h2 className="font-display text-lg font-semibold text-slate-900 mt-1.5">
                        {d.foodName}
                      </h2>

                      <div className="mt-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Remaining Quantity</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {d.remainingQuantity} / {d.totalQuantity} {d.unit}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all"
                            style={{ width: `${100 - pctReserved}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                        <div>
                          Storage: <span className="font-medium text-slate-800">{d.storageConditions}</span>
                        </div>
                        <div>
                          Allergens: <span className="font-medium text-slate-800">{d.allergens.join(', ')}</span>
                        </div>
                        <div>
                          Pickup Cutoff:{' '}
                          <span
                            className={`font-mono font-medium ${
                              deadline.isUrgent ? 'text-amber-700' : 'text-slate-800'
                            }`}
                          >
                            {deadline.label}
                          </span>
                        </div>
                      </div>

                      {d.status === 'FLAGGED' && d.flaggedReason && (
                        <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                          Admin Note: {d.flaggedReason}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: INCOMING NGO REQUESTS */}
      {activeTab === 'requests' && (
        <section className="space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Incoming NGO Requests
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Approving a request immediately reserves the requested quantity and schedules pickup coordination.
            </p>
          </div>

          {myRequests.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              No donation requests received yet.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {myRequests.map((req) => {
                const parent = donations.find((d) => d.id === req.donationId);
                const reqStatus = getRequestStatusDisplay(req.status);
                return (
                  <div
                    key={req.id}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold ${reqStatus.textColor}`}>
                          {reqStatus.label}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">
                          Requested {formatDateTime(req.createdAt)}
                        </span>
                        {req.pickup && (
                          <>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono font-semibold text-slate-900">
                              Code {req.pickup.pickupCode}
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="font-display text-lg font-semibold text-slate-900">
                        {req.ngoOrganization} ({req.ngoCity}) → {req.foodName}
                      </h2>

                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
                        <span>
                          Requested:{' '}
                          <strong className="font-mono text-slate-900 tabular-nums">
                            {req.requestedQuantity} {req.unit}
                          </strong>
                        </span>
                        <span>
                          People to serve:{' '}
                          <strong className="font-mono text-slate-900 tabular-nums">
                            {req.peopleToServe}
                          </strong>
                        </span>
                        <span>
                          Expected Pickup:{' '}
                          <strong className="text-slate-900">{req.expectedPickupTime}</strong>
                        </span>
                        <span>
                          NGO Contact:{' '}
                          <strong className="font-mono text-slate-900">{req.ngoPhone}</strong>
                        </span>
                      </div>

                      {req.message && (
                        <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                          “{req.message}”
                        </p>
                      )}

                      {req.status === 'PENDING' && parent && (
                        <div className="text-xs text-slate-600">
                          Inventory check:{' '}
                          <span className="font-mono font-medium text-slate-900 tabular-nums">
                            {parent.remainingQuantity} {parent.unit} currently unreserved
                          </span>
                          {parent.remainingQuantity >= req.requestedQuantity
                            ? ` → ${parent.remainingQuantity - req.requestedQuantity} ${parent.unit} will remain open after approval.`
                            : ' → Insufficient remaining quantity.'}
                        </div>
                      )}
                    </div>

                    {req.status === 'PENDING' && (
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectModalId(req.id);
                            setRejectReason('');
                          }}
                          className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprove(req.id)}
                          className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                        >
                          Approve & Reserve
                        </button>
                      </div>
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
              Scheduled Pickups & Handover
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Verify the NGO pickup code on arrival and confirm handover once food leaves your kitchen.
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
                        Collector: {req.ngoOrganization} ·{' '}
                        <span className="font-mono">{req.requestedQuantity} {req.unit}</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs border-t border-b border-slate-100 py-3">
                      <div>
                        <div className="text-slate-500">Scheduled Window</div>
                        <div className="font-medium text-slate-900 mt-0.5">
                          {pickup.scheduledDate} · {pickup.scheduledTime}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">NGO Phone</div>
                        <div className="font-mono font-medium text-slate-900 mt-0.5">
                          {pickup.ngoContact}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3">
                      {pickup.status === 'SCHEDULED' && (
                        <button
                          type="button"
                          onClick={() => onAdvancePickup(req.id, 'IN_PROGRESS', 'DONOR')}
                          className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          Mark Handover Ready
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onAdvancePickup(req.id, 'COLLECTED', 'DONOR');
                          setFeedback(
                            `Handover confirmed for ${req.foodName}. Donation moved to history.`
                          );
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
                Donation History
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Audit log of all completed, approved, and declined donation requests.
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
                  <th className="py-3 px-4">Food Item</th>
                  <th className="py-3 px-4">NGO</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Pickup Code</th>
                  <th className="py-3 px-4">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {myRequests.map((r) => {
                  const st = getRequestStatusDisplay(r.status);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">{r.foodName}</td>
                      <td className="py-3 px-4 text-slate-600">{r.ngoOrganization}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {r.requestedQuantity} {r.unit}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${st.textColor}`}>
                        {st.label}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {r.pickup?.pickupCode ?? '—'}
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
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Donor Organization Profile
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Keep your kitchen address and coordinator phone current for seamless NGO pickups.
          </p>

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
                  Contact Phone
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
                  Organization Name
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
                  Establishment Type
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
                  Pickup Address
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

      {/* ADD DONATION MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Publish Surplus Food Batch
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Include accurate preparation time, storage temperature, and allergens for safe collection.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Food Name
                  </label>
                  <input
                    type="text"
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="e.g. Vegetable Rice"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Food Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FoodCategory)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {FOOD_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={totalQuantity}
                    onChange={(e) => setTotalQuantity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as 'servings' | 'kg' | 'boxes')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="servings">Servings</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="boxes">Sealed Boxes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dietary Profile
                  </label>
                  <select
                    value={dietaryType}
                    onChange={(e) => setDietaryType(e.target.value as DietaryType)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Non-Vegetarian">Non-Vegetarian</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Prepared (hours ago)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step={0.5}
                    value={prepHoursAgo}
                    onChange={(e) => setPrepHoursAgo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pickup Deadline (in hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={48}
                    step={0.5}
                    value={pickupHoursFromNow}
                    onChange={(e) => setPickupHoursFromNow(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Storage Conditions
                  </label>
                  <select
                    value={storageConditions}
                    onChange={(e) => setStorageConditions(e.target.value as StorageCondition)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {STORAGE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Allergens Present (leave unchecked if none)
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALLERGEN_OPTIONS.map((a) => {
                    const active = selectedAllergens.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAllergen(a)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pickup Location
                  </label>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Coordinator Phone
                  </label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Handling Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Bring insulated carriers, Gate B"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Food Image (upload photo or select batch visual)
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <select
                    value={
                      PRESET_FOOD_IMAGES.some((p) => p.url === imageUrl) ? imageUrl : ''
                    }
                    onChange={(e) => e.target.value && setImageUrl(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white text-slate-700"
                  >
                    <option value="">Custom Uploaded Image</option>
                    {PRESET_FOOD_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={safetyConfirmed}
                  onChange={(e) => setSafetyConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>
                  I confirm this surplus food is unserved, hygienically packed, held under the declared storage condition, and safe for human consumption within the stated pickup deadline.
                </span>
              </label>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 cursor-pointer"
                >
                  Publish Donation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REJECT REASON MODAL */}
      {rejectModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Decline Donation Request
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Provide a brief reason so the NGO can plan alternative collection.
            </p>
            <form onSubmit={handleRejectConfirm} className="mt-4 space-y-4">
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Another NGO is already collecting at that time."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRejectModalId(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-medium hover:bg-rose-800 cursor-pointer"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};

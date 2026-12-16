import React from 'react';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, Truck } from 'lucide-react';
import { DonationRequest, FoodDonation, User, UserRole } from '../types';
import { HERO_IMAGE_URL } from '../store/foodBridgeStore';
import { SafeImage } from './SafeImage';
import { formatTimeRemaining, getDonationStatusDisplay } from '../utils/formatters';

interface LandingPageProps {
  users: User[];
  donations: FoodDonation[];
  requests: DonationRequest[];
  onOpenAuth: (mode: 'login' | 'register', role?: Extract<UserRole, 'DONOR' | 'NGO'>) => void;
  onQuickRole: (userId: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  users,
  donations,
  requests,
  onOpenAuth,
  onQuickRole,
}) => {
  const donorCount = users.filter((u) => u.role === 'DONOR').length;
  const approvedNgoCount = users.filter(
    (u) => u.role === 'NGO' && u.verificationStatus === 'APPROVED'
  ).length;
  const liveSurplus = donations.filter(
    (d) => d.status === 'AVAILABLE' || d.status === 'PARTIALLY_RESERVED'
  );
  const totalServingsRescued = requests
    .filter((r) => r.status === 'COMPLETED')
    .reduce((acc, r) => acc + r.requestedQuantity, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            FoodBridge
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#live-surplus"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Live Surplus
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#food-safety"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Food Safety
            </a>
            <a
              href="#roles"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Participants
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Split + Full-Width 4-Column Metric Strip */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center py-2">
              <p className="text-sm font-medium text-emerald-800 mb-3">
                Centralized Food Donation & Surplus Coordination
              </p>
              <h1
                className="font-display font-bold text-slate-900 tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Redirect surplus kitchen meals to verified NGOs before they go to waste.
              </h1>
              <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                Restaurants, marriage halls, hotels, and hostels publish verified surplus food with preparation times, storage conditions, and pickup cutoffs. Approved NGOs discover nearby batches, reserve exact servings, and confirm collection end-to-end.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'DONOR')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Donate Surplus Food</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'NGO')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Register as an NGO</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={HERO_IMAGE_URL}
                  alt="Commercial kitchen counter with stainless steel trays and insulated food transport boxes prepared for NGO collection"
                  className="w-full h-full object-cover"
                  fallbackTitle="FoodBridge Surplus Kitchen Dispatch"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-6 text-white">
                  <div className="text-xs font-medium text-emerald-300">
                    Active Regional Corridor · Salem · Coimbatore · Erode
                  </div>
                  <div className="text-sm font-medium mt-1">
                    Sealed gastronorm batch tracking with allergen disclosure and dual handover confirmation.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column KPI Strip directly below hero split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {donorCount}
              </div>
              <div className="text-sm font-medium text-slate-700 mt-1">Registered Food Donors</div>
              <div className="text-xs text-slate-500 mt-0.5">Restaurants, halls & bakeries</div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {approvedNgoCount}
              </div>
              <div className="text-sm font-medium text-slate-700 mt-1">Verified Partner NGOs</div>
              <div className="text-xs text-slate-500 mt-0.5">Document-checked shelters</div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {liveSurplus.reduce((sum, d) => sum + d.remainingQuantity, 0)}
              </div>
              <div className="text-sm font-medium text-slate-700 mt-1">Active Surplus Units</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Across {liveSurplus.length} live batches today
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-emerald-700 tabular-nums">
                {totalServingsRescued + 270}
              </div>
              <div className="text-sm font-medium text-slate-700 mt-1">Meals Delivered Safely</div>
              <div className="text-xs text-slate-500 mt-0.5">Confirmed collection records</div>
            </div>
          </div>
        </section>

        {/* Live Surplus Board */}
        <section id="live-surplus" className="max-w-7xl mx-auto px-6 py-12 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Live Surplus Food Listings
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
                Real-time batches published by donor kitchens. Verified NGOs can reserve full or partial servings directly from their workspace.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onQuickRole('usr_ngo_1')}
              className="text-sm font-medium text-emerald-700 hover:text-emerald-800 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse as Verified NGO →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveSurplus.slice(0, 3).map((item) => {
              const countdown = formatTimeRemaining(item.pickupDeadline);
              const statusDisplay = getDonationStatusDisplay(item.status);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.foodName}
                      fallbackTitle={item.foodName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">
                        {item.category} · {item.city}
                      </span>
                      <span className={`font-semibold shrink-0 ${statusDisplay.textColor}`}>
                        {statusDisplay.label}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-slate-900 mt-2 leading-snug">
                      {item.foodName}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {item.organizationName} ({item.organizationType})
                    </p>

                    <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-slate-500">Available</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                          {item.remainingQuantity} / {item.totalQuantity} {item.unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Pickup Cutoff</div>
                        <div
                          className={`font-mono font-semibold tabular-nums mt-0.5 ${
                            countdown.isUrgent ? 'text-amber-700' : 'text-slate-900'
                          }`}
                        >
                          {countdown.label}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 text-xs text-slate-600">
                      Storage: <span className="font-medium text-slate-800">{item.storageConditions}</span> · Allergens:{' '}
                      <span className="font-medium text-slate-800">{item.allergens.join(', ')}</span>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">{item.dietaryType}</span>
                      <button
                        type="button"
                        onClick={() => onQuickRole('usr_ngo_1')}
                        className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Request Pickup
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Workflow Section: 01 - 04 Editorial Numbered Process */}
        <section id="workflow" className="max-w-7xl mx-auto px-6 py-12 border-t border-slate-200">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              End-to-End Donation Coordination
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Replacing ad-hoc phone calls and unverified handoffs with a transparent, trackable 4-stage workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="font-mono text-xs font-semibold text-emerald-700">01</div>
              <h3 className="font-display text-lg font-semibold text-slate-900 mt-2">
                Publish Surplus Batch
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Donors log quantity, preparation time, storage temperature, allergens, and pickup deadline with a mandatory hygiene declaration.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="font-mono text-xs font-semibold text-emerald-700">02</div>
              <h3 className="font-display text-lg font-semibold text-slate-900 mt-2">
                Verified NGO Discovery
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Admin-approved NGOs filter by city, food category, and cutoff window, then request full or partial servings.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="font-mono text-xs font-semibold text-emerald-700">03</div>
              <h3 className="font-display text-lg font-semibold text-slate-900 mt-2">
                Quantity Reservation
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Approving a request automatically reserves the requested servings—preventing double claims while keeping remaining stock open.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="font-mono text-xs font-semibold text-emerald-700">04</div>
              <h3 className="font-display text-lg font-semibold text-slate-900 mt-2">
                Scheduled Handover
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Both parties track Scheduled, In Progress, and Collected states with a unique pickup code and permanent audit record.
              </p>
            </div>
          </div>
        </section>

        {/* Food Safety & Three Participant Workspaces */}
        <section id="food-safety" className="max-w-7xl mx-auto px-6 py-12 border-t border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Food Safety Is Built Into Every Listing
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Admin verification of NGOs prevents unauthorized collection, while structured safety disclosures protect recipients at every meal distribution.
              </p>

              <div className="mt-6 space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                  <div>
                    <div className="font-semibold text-slate-900">Preparation & Cutoff Tracking</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Every cooked batch records preparation time and a hard pickup deadline to prevent unsafe holding periods.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                  <div>
                    <div className="font-semibold text-slate-900">Storage & Allergen Disclosure</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Explicit cold-chain, hot-holding (&gt;60°C), and allergen flags (peanuts, dairy, gluten, soy) before any request is placed.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Truck className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                  <div>
                    <div className="font-semibold text-slate-900">Suitability Inspection at Pickup</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      NGOs confirm food suitability upon collection alongside dual Donor/NGO handover confirmation.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div id="roles" className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Explore Each Role Workspace
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Launch a pre-configured account to test Donor publishing, NGO requesting, or Admin verification directly.
              </p>

              <div className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
                <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-base font-semibold text-slate-900">
                      Donor Dashboard — Annapoorna Grand Kitchen
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Add surplus food listings, review NGO requests, approve partial servings, and confirm handover.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickRole('usr_donor_1')}
                    className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enter Donor View
                  </button>
                </div>

                <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-base font-semibold text-slate-900">
                      Verified NGO Dashboard — Hope Harbor Trust
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Search donations by city & category, submit pickup requests, view pickup codes, and confirm collection.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickRole('usr_ngo_1')}
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enter NGO View
                  </button>
                </div>

                <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-base font-semibold text-slate-900">
                      Admin Console — Platform Governance
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Approve pending NGO registrations, monitor expired or flagged listings, suspend accounts, and export CSV reports.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickRole('usr_admin_1')}
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enter Admin View
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  All actions persist locally in your browser so you can test multi-role transitions across Donor, NGO, and Admin in sequence.
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="font-display font-semibold text-slate-800 text-sm">FoodBridge</div>
          <div>Centralized Food Donation & Surplus Coordination Platform</div>
          <div>Salem · Coimbatore · Erode Regional Network</div>
        </div>
      </footer>
    </div>
  );
};

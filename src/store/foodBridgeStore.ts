import { useCallback, useEffect, useState } from 'react';
import {
  AppNotification,
  DonationRequest,
  DonationStatus,
  FoodBridgeState,
  FoodDonation,
  PickupStatus,
  User,
  UserRole,
  VerificationStatus,
} from '../types';

const STORAGE_KEY = 'foodbridge_platform_state_v1';

export const PRESET_FOOD_IMAGES = [
  {
    label: 'Cooked Vegetable Rice Tray',
    url: '/src/assets/images/food_vegetable_rice_1797394786383.jpg',
  },
  {
    label: 'Catering Dal, Rice & Vegetables',
    url: '/src/assets/images/food_catering_curry_1797394790572.jpg',
  },
  {
    label: 'Bakery Bread & Pastries',
    url: '/src/assets/images/food_bakery_bread_1797394791915.jpg',
  },
  {
    label: 'Fresh Farm Produce Crates',
    url: '/src/assets/images/food_produce_crates_1797394792734.jpg',
  },
];

export const HERO_IMAGE_URL = '/src/assets/images/hero_foodbridge_kitchen_1797394790649.jpg';

function isoOffset(hoursOffset: number): string {
  return new Date(Date.now() + hoursOffset * 3600 * 1000).toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

function createInitialState(): FoodBridgeState {
  const users: User[] = [
    {
      id: 'usr_donor_1',
      fullName: 'Lakshmi Narayanan',
      email: 'donor@foodbridge.org',
      phone: '+91 98422 41108',
      password: 'password123',
      role: 'DONOR',
      organizationName: 'Annapoorna Grand Kitchen',
      organizationType: 'Restaurant',
      address: '42 Omalur Main Road, Five Roads',
      city: 'Salem',
      verificationStatus: 'APPROVED',
      accountStatus: 'ACTIVE',
      createdAt: isoOffset(-240),
    },
    {
      id: 'usr_donor_2',
      fullName: 'Karthik Subramanian',
      email: 'hall@foodbridge.org',
      phone: '+91 94431 77290',
      password: 'password123',
      role: 'DONOR',
      organizationName: 'Sri Lakshmi Marriage Hall',
      organizationType: 'Marriage Hall',
      address: '118 Junction Main Road, Fairlands',
      city: 'Salem',
      verificationStatus: 'APPROVED',
      accountStatus: 'ACTIVE',
      createdAt: isoOffset(-190),
    },
    {
      id: 'usr_donor_3',
      fullName: 'Deepak Menon',
      email: 'bakery@foodbridge.org',
      phone: '+91 98940 31562',
      password: 'password123',
      role: 'DONOR',
      organizationName: 'Hearthstone Artisanal Bakery',
      organizationType: 'Bakery & Cafe',
      address: '14 Race Course Road',
      city: 'Coimbatore',
      verificationStatus: 'APPROVED',
      accountStatus: 'ACTIVE',
      createdAt: isoOffset(-160),
    },
    {
      id: 'usr_ngo_1',
      fullName: 'Meenakshi Sundaram',
      email: 'ngo@foodbridge.org',
      phone: '+91 97894 55310',
      password: 'password123',
      role: 'NGO',
      organizationName: 'Hope Harbor Trust',
      organizationType: 'Community Shelter & Kitchen',
      address: '27 Hasthampatti Cross Street',
      city: 'Salem',
      registrationDocNumber: 'TN-NGO-2021-4812',
      verificationStatus: 'APPROVED',
      verificationNotes: '80G & Trust Deed verified by regional coordinator.',
      accountStatus: 'ACTIVE',
      createdAt: isoOffset(-210),
    },
    {
      id: 'usr_ngo_2',
      fullName: 'Arjun Raghavan',
      email: 'pending@foodbridge.org',
      phone: '+91 96009 84211',
      password: 'password123',
      role: 'NGO',
      organizationName: 'Grace Meals Foundation',
      organizationType: 'Orphanage & Outreach',
      address: '9 Perundurai Road, Sampath Nagar',
      city: 'Erode',
      registrationDocNumber: 'TN-NGO-2024-9034',
      verificationStatus: 'PENDING',
      verificationNotes: 'Submitted trust certificate and FSSAI distribution declaration.',
      accountStatus: 'ACTIVE',
      createdAt: isoOffset(-18),
    },
    {
      id: 'usr_ngo_3',
      fullName: 'Nadia Fernandez',
      email: 'shelter@foodbridge.org',
      phone: '+91 98401 66423',
      password: 'password123',
      role: 'NGO',
      organizationName: 'Mercy Care Collective',
      organizationType: 'Elder Care & Night Shelter',
      address: '63 Avinashi Road, Peelamedu',
      city: 'Coimbatore',
      registrationDocNumber: 'TN-NGO-2020-3109',
      verificationStatus: 'APPROVED',
      verificationNotes: 'Verified shelter kitchen & refrigerated transport.',
      accountStatus: 'ACTIVE',
      createdAt: isoOffset(-320),
    },
    {
      id: 'usr_admin_1',
      fullName: 'Priya Dharshini',
      email: 'admin@foodbridge.org',
      phone: '+91 94421 10099',
      password: 'password123',
      role: 'ADMIN',
      organizationName: 'FoodBridge Operations',
      organizationType: 'Platform Governance',
      address: 'Central Stewardship Desk',
      city: 'Salem',
      verificationStatus: 'APPROVED',
      accountStatus: 'ACTIVE',
      createdAt: isoOffset(-480),
    },
  ];

  const donations: FoodDonation[] = [
    {
      id: 'don_101',
      donorId: 'usr_donor_1',
      donorName: 'Lakshmi Narayanan',
      organizationName: 'Annapoorna Grand Kitchen',
      organizationType: 'Restaurant',
      foodName: 'Vegetable Pulao Rice',
      category: 'Cooked Food',
      dietaryType: 'Vegetarian',
      totalQuantity: 40,
      remainingQuantity: 40,
      unit: 'servings',
      preparationTime: isoOffset(-1),
      pickupDeadline: isoOffset(3.5),
      storageConditions: 'Hot Holding (>60°C)',
      allergens: ['Cashews / Tree Nuts'],
      safetyChecklistConfirmed: true,
      pickupAddress: '42 Omalur Main Road, Five Roads',
      city: 'Salem',
      contactPhone: '+91 98422 41108',
      notes: 'Packed in two covered stainless gastronorm trays. Please bring insulated carriers.',
      imageUrl: '/src/assets/images/food_vegetable_rice_1797394786383.jpg',
      status: 'AVAILABLE',
      createdAt: isoOffset(-0.8),
    },
    {
      id: 'don_102',
      donorId: 'usr_donor_2',
      donorName: 'Karthik Subramanian',
      organizationName: 'Sri Lakshmi Marriage Hall',
      organizationType: 'Marriage Hall',
      foodName: 'Wedding Banquet Surplus — Dal, Basmati Rice & Roasted Veg',
      category: 'Cooked Food',
      dietaryType: 'Vegan',
      totalQuantity: 150,
      remainingQuantity: 50,
      unit: 'servings',
      preparationTime: isoOffset(-1.5),
      pickupDeadline: isoOffset(4.5),
      storageConditions: 'Hot Holding (>60°C)',
      allergens: ['None Declared'],
      safetyChecklistConfirmed: true,
      pickupAddress: '118 Junction Main Road, Fairlands (Service Gate B)',
      city: 'Salem',
      contactPhone: '+91 94431 77290',
      notes: 'Prepared for 500 guests; 350 attended. Untouched buffet backup cambros kept sealed at >65°C.',
      imageUrl: '/src/assets/images/food_catering_curry_1797394790572.jpg',
      status: 'PARTIALLY_RESERVED',
      createdAt: isoOffset(-1.2),
    },
    {
      id: 'don_103',
      donorId: 'usr_donor_3',
      donorName: 'Deepak Menon',
      organizationName: 'Hearthstone Artisanal Bakery',
      organizationType: 'Bakery & Cafe',
      foodName: 'Assorted Sourdough Loaves, Whole Grain Rolls & Croissants',
      category: 'Bakery & Bread',
      dietaryType: 'Vegetarian',
      totalQuantity: 45,
      remainingQuantity: 45,
      unit: 'boxes',
      preparationTime: isoOffset(-4),
      pickupDeadline: isoOffset(7),
      storageConditions: 'Room Temperature',
      allergens: ['Wheat / Gluten', 'Dairy'],
      safetyChecklistConfirmed: true,
      pickupAddress: '14 Race Course Road',
      city: 'Coimbatore',
      contactPhone: '+91 98940 31562',
      notes: 'End-of-day bake in food-grade kraft cartons. Ideal for morning shelter breakfast.',
      imageUrl: '/src/assets/images/food_bakery_bread_1797394791915.jpg',
      status: 'AVAILABLE',
      createdAt: isoOffset(-2),
    },
    {
      id: 'don_104',
      donorId: 'usr_donor_1',
      donorName: 'Lakshmi Narayanan',
      organizationName: 'Annapoorna Grand Kitchen',
      organizationType: 'Restaurant',
      foodName: 'Fresh Produce Crates — Tomatoes, Carrots, Greens & Bananas',
      category: 'Fresh Produce',
      dietaryType: 'Vegan',
      totalQuantity: 32,
      remainingQuantity: 32,
      unit: 'kg',
      preparationTime: isoOffset(-6),
      pickupDeadline: isoOffset(16),
      storageConditions: 'Refrigerated (≤4°C)',
      allergens: ['None Declared'],
      safetyChecklistConfirmed: true,
      pickupAddress: '42 Omalur Main Road, Five Roads',
      city: 'Salem',
      contactPhone: '+91 98422 41108',
      notes: 'Surplus weekly cold-room stock before menu rotation. Crisp and ready to cook.',
      imageUrl: '/src/assets/images/food_produce_crates_1797394792734.jpg',
      status: 'AVAILABLE',
      createdAt: isoOffset(-3),
    },
    {
      id: 'don_105',
      donorId: 'usr_donor_2',
      donorName: 'Karthik Subramanian',
      organizationName: 'Sri Lakshmi Marriage Hall',
      organizationType: 'Marriage Hall',
      foodName: 'Evening Reception Mini Idli & Sambar',
      category: 'Cooked Food',
      dietaryType: 'Vegetarian',
      totalQuantity: 60,
      remainingQuantity: 0,
      unit: 'servings',
      preparationTime: isoOffset(-28),
      pickupDeadline: isoOffset(-23),
      storageConditions: 'Hot Holding (>60°C)',
      allergens: ['Mustard'],
      safetyChecklistConfirmed: true,
      pickupAddress: '118 Junction Main Road, Fairlands',
      city: 'Salem',
      contactPhone: '+91 94431 77290',
      notes: 'Collected on schedule and distributed across two night shelters.',
      imageUrl: '/src/assets/images/food_catering_curry_1797394790572.jpg',
      status: 'COMPLETED',
      createdAt: isoOffset(-27),
    },
    {
      id: 'don_106',
      donorId: 'usr_donor_3',
      donorName: 'Deepak Menon',
      organizationName: 'Hearthstone Artisanal Bakery',
      organizationType: 'Bakery & Cafe',
      foodName: 'Chilled Sandwich Platters',
      category: 'Cooked Food',
      dietaryType: 'Vegetarian',
      totalQuantity: 25,
      remainingQuantity: 25,
      unit: 'servings',
      preparationTime: isoOffset(-10),
      pickupDeadline: isoOffset(-2),
      storageConditions: 'Refrigerated (≤4°C)',
      allergens: ['Wheat / Gluten', 'Dairy'],
      safetyChecklistConfirmed: true,
      pickupAddress: '14 Race Course Road',
      city: 'Coimbatore',
      contactPhone: '+91 98940 31562',
      notes: 'Past collection window; flagged for safe disposal tracking.',
      imageUrl: '/src/assets/images/food_bakery_bread_1797394791915.jpg',
      status: 'EXPIRED',
      createdAt: isoOffset(-9),
    },
  ];

  const requests: DonationRequest[] = [
    {
      id: 'req_201',
      donationId: 'don_102',
      foodName: 'Wedding Banquet Surplus — Dal, Basmati Rice & Roasted Veg',
      foodCategory: 'Cooked Food',
      unit: 'servings',
      donorId: 'usr_donor_2',
      donorOrganization: 'Sri Lakshmi Marriage Hall',
      ngoId: 'usr_ngo_1',
      ngoOrganization: 'Hope Harbor Trust',
      ngoPhone: '+91 97894 55310',
      ngoCity: 'Salem',
      requestedQuantity: 100,
      expectedPickupTime: 'Today, 07:30 PM',
      peopleToServe: 100,
      message: 'Our community van has insulated cambros and can reach Service Gate B in 20 minutes.',
      status: 'APPROVED',
      pickup: {
        scheduledDate: new Date().toISOString().slice(0, 10),
        scheduledTime: '07:30 PM',
        pickupLocation: '118 Junction Main Road, Fairlands (Service Gate B)',
        donorContact: '+91 94431 77290',
        ngoContact: '+91 97894 55310',
        pickupCode: 'FB-8421',
        status: 'SCHEDULED',
      },
      createdAt: isoOffset(-0.9),
      updatedAt: isoOffset(-0.5),
    },
    {
      id: 'req_202',
      donationId: 'don_101',
      foodName: 'Vegetable Pulao Rice',
      foodCategory: 'Cooked Food',
      unit: 'servings',
      donorId: 'usr_donor_1',
      donorOrganization: 'Annapoorna Grand Kitchen',
      ngoId: 'usr_ngo_1',
      ngoOrganization: 'Hope Harbor Trust',
      ngoPhone: '+91 97894 55310',
      ngoCity: 'Salem',
      requestedQuantity: 30,
      expectedPickupTime: 'Today, 08:15 PM',
      peopleToServe: 30,
      message: 'Requesting 30 servings for our Hasthampatti evening shelter meal.',
      status: 'PENDING',
      createdAt: isoOffset(-0.3),
      updatedAt: isoOffset(-0.3),
    },
    {
      id: 'req_203',
      donationId: 'don_105',
      foodName: 'Evening Reception Mini Idli & Sambar',
      foodCategory: 'Cooked Food',
      unit: 'servings',
      donorId: 'usr_donor_2',
      donorOrganization: 'Sri Lakshmi Marriage Hall',
      ngoId: 'usr_ngo_1',
      ngoOrganization: 'Hope Harbor Trust',
      ngoPhone: '+91 97894 55310',
      ngoCity: 'Salem',
      requestedQuantity: 60,
      expectedPickupTime: 'Yesterday, 09:00 PM',
      peopleToServe: 60,
      message: 'Full batch requested for Salem Railway Station night outreach.',
      status: 'COMPLETED',
      pickup: {
        scheduledDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
        scheduledTime: '09:00 PM',
        pickupLocation: '118 Junction Main Road, Fairlands',
        donorContact: '+91 94431 77290',
        ngoContact: '+91 97894 55310',
        pickupCode: 'FB-5190',
        status: 'COLLECTED',
        ngoConfirmedAt: isoOffset(-24),
        donorConfirmedAt: isoOffset(-23.8),
      },
      createdAt: isoOffset(-26),
      updatedAt: isoOffset(-23.8),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'notif_1',
      recipientUserId: 'usr_donor_1',
      title: 'New Food Donation Request',
      message:
        'You have received a new food donation request from Hope Harbor Trust (30 servings of Vegetable Pulao Rice).',
      type: 'REQUEST_RECEIVED',
      read: false,
      createdAt: isoOffset(-0.3),
    },
    {
      id: 'notif_2',
      recipientUserId: 'usr_ngo_1',
      title: 'Pickup Approved — Code FB-8421',
      message:
        'Sri Lakshmi Marriage Hall approved 100 servings of Wedding Banquet Surplus. Pickup scheduled for 07:30 PM.',
      type: 'REQUEST_APPROVED',
      read: false,
      createdAt: isoOffset(-0.5),
    },
    {
      id: 'notif_3',
      recipientUserId: 'usr_admin_1',
      title: 'NGO Verification Pending',
      message:
        'Grace Meals Foundation (Erode) submitted registration document TN-NGO-2024-9034 for review.',
      type: 'VERIFICATION_UPDATE',
      read: false,
      createdAt: isoOffset(-18),
    },
  ];

  return {
    users,
    donations,
    requests,
    notifications,
    currentUserId: null,
  };
}

function loadState(): FoodBridgeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as FoodBridgeState;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.donations)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function useFoodBridgeStore() {
  const [state, setState] = useState<FoodBridgeState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? null;

  const registerUser = useCallback(
    (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      role: Extract<UserRole, 'DONOR' | 'NGO'>;
      organizationName: string;
      organizationType: string;
      address: string;
      city: string;
      registrationDocNumber?: string;
    }): { ok: true; user: User } | { ok: false; error: string } => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'An account with this email address already exists.' };
      }
      const newUser: User = {
        id: makeId('usr'),
        fullName: payload.fullName.trim(),
        email: normalizedEmail,
        phone: payload.phone.trim(),
        password: payload.password,
        role: payload.role,
        organizationName: payload.organizationName.trim(),
        organizationType: payload.organizationType.trim(),
        address: payload.address.trim(),
        city: payload.city.trim(),
        registrationDocNumber:
          payload.role === 'NGO' ? payload.registrationDocNumber?.trim() || 'PENDING-DOC' : undefined,
        verificationStatus: payload.role === 'NGO' ? 'PENDING' : 'APPROVED',
        verificationNotes:
          payload.role === 'NGO'
            ? 'Awaiting administrator verification of organization credentials.'
            : undefined,
        accountStatus: 'ACTIVE',
        createdAt: new Date().toISOString(),
      };

      const adminUsers = state.users.filter((u) => u.role === 'ADMIN');
      const adminAlerts: AppNotification[] =
        payload.role === 'NGO'
          ? adminUsers.map((admin) => ({
              id: makeId('notif'),
              recipientUserId: admin.id,
              title: 'New NGO Registration Pending',
              message: `${newUser.organizationName} (${newUser.city}) submitted verification details.`,
              type: 'VERIFICATION_UPDATE',
              read: false,
              createdAt: new Date().toISOString(),
            }))
          : [];

      setState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        notifications: [...adminAlerts, ...prev.notifications],
        currentUserId: newUser.id,
      }));

      return { ok: true, user: newUser };
    },
    [state.users]
  );

  const loginUser = useCallback(
    (email: string, password: string): { ok: true; user: User } | { ok: false; error: string } => {
      const normalized = email.trim().toLowerCase();
      const found = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!found || found.password !== password) {
        return { ok: false, error: 'Invalid email address or password.' };
      }
      if (found.accountStatus === 'SUSPENDED') {
        return {
          ok: false,
          error: 'This account has been suspended by a platform administrator.',
        };
      }
      setState((prev) => ({ ...prev, currentUserId: found.id }));
      return { ok: true, user: found };
    },
    [state.users]
  );

  const loginDemoUser = useCallback((userId: string) => {
    setState((prev) => {
      const target = prev.users.find((u) => u.id === userId);
      if (!target || target.accountStatus === 'SUSPENDED') return prev;
      return { ...prev, currentUserId: target.id };
    });
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const updateProfile = useCallback(
    (
      userId: string,
      updates: Pick<
        User,
        'fullName' | 'phone' | 'organizationName' | 'organizationType' | 'address' | 'city'
      >
    ) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
      }));
    },
    []
  );

  const createDonation = useCallback(
    (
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
    ) => {
      const newDonation: FoodDonation = {
        ...payload,
        id: makeId('don'),
        donorId: donor.id,
        donorName: donor.fullName,
        organizationName: donor.organizationName,
        organizationType: donor.organizationType,
        remainingQuantity: payload.totalQuantity,
        status: 'AVAILABLE',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        donations: [newDonation, ...prev.donations],
      }));
      return newDonation;
    },
    []
  );

  const updateDonationStatus = useCallback(
    (donationId: string, status: DonationStatus, flaggedReason?: string) => {
      setState((prev) => ({
        ...prev,
        donations: prev.donations.map((d) =>
          d.id === donationId
            ? { ...d, status, flaggedReason: flaggedReason ?? d.flaggedReason }
            : d
        ),
      }));
    },
    []
  );

  const submitRequest = useCallback(
    (
      ngo: User,
      donation: FoodDonation,
      payload: {
        requestedQuantity: number;
        expectedPickupTime: string;
        peopleToServe: number;
        message: string;
      }
    ): { ok: true; request: DonationRequest } | { ok: false; error: string } => {
      if (ngo.verificationStatus !== 'APPROVED') {
        return {
          ok: false,
          error: 'Only admin-approved NGOs can submit food pickup requests.',
        };
      }
      if (
        payload.requestedQuantity <= 0 ||
        payload.requestedQuantity > donation.remainingQuantity
      ) {
        return {
          ok: false,
          error: `Requested quantity must be between 1 and ${donation.remainingQuantity} ${donation.unit}.`,
        };
      }

      const now = new Date().toISOString();
      const newRequest: DonationRequest = {
        id: makeId('req'),
        donationId: donation.id,
        foodName: donation.foodName,
        foodCategory: donation.category,
        unit: donation.unit,
        donorId: donation.donorId,
        donorOrganization: donation.organizationName,
        ngoId: ngo.id,
        ngoOrganization: ngo.organizationName,
        ngoPhone: ngo.phone,
        ngoCity: ngo.city,
        requestedQuantity: payload.requestedQuantity,
        expectedPickupTime: payload.expectedPickupTime,
        peopleToServe: payload.peopleToServe,
        message: payload.message.trim(),
        status: 'PENDING',
        createdAt: now,
        updatedAt: now,
      };

      const donorNotification: AppNotification = {
        id: makeId('notif'),
        recipientUserId: donation.donorId,
        title: 'New Food Donation Request',
        message: `You have received a new food donation request from ${ngo.organizationName} (${payload.requestedQuantity} ${donation.unit} of ${donation.foodName}).`,
        type: 'REQUEST_RECEIVED',
        read: false,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        requests: [newRequest, ...prev.requests],
        notifications: [donorNotification, ...prev.notifications],
      }));

      return { ok: true, request: newRequest };
    },
    []
  );

  const approveRequest = useCallback(
    (
      requestId: string,
      pickupOverrides?: { scheduledDate: string; scheduledTime: string }
    ): { ok: true } | { ok: false; error: string } => {
      const targetReq = state.requests.find((r) => r.id === requestId);
      if (!targetReq) return { ok: false, error: 'Request not found.' };
      const targetDonation = state.donations.find((d) => d.id === targetReq.donationId);
      if (!targetDonation) return { ok: false, error: 'Donation listing not found.' };

      if (targetReq.requestedQuantity > targetDonation.remainingQuantity) {
        return {
          ok: false,
          error: `Only ${targetDonation.remainingQuantity} ${targetDonation.unit} remaining on this donation.`,
        };
      }

      const nextRemaining = targetDonation.remainingQuantity - targetReq.requestedQuantity;
      const nextDonationStatus: DonationStatus =
        nextRemaining === 0 ? 'RESERVED' : 'PARTIALLY_RESERVED';
      const now = new Date().toISOString();
      const pickupCode = `FB-${Math.floor(1000 + Math.random() * 9000)}`;

      const ngoNotification: AppNotification = {
        id: makeId('notif'),
        recipientUserId: targetReq.ngoId,
        title: `Request Approved — Code ${pickupCode}`,
        message: `${targetReq.donorOrganization} approved ${targetReq.requestedQuantity} ${targetReq.unit} of ${targetReq.foodName}.`,
        type: 'REQUEST_APPROVED',
        read: false,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        donations: prev.donations.map((d) =>
          d.id === targetDonation.id
            ? { ...d, remainingQuantity: nextRemaining, status: nextDonationStatus }
            : d
        ),
        requests: prev.requests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'APPROVED',
                updatedAt: now,
                pickup: {
                  scheduledDate:
                    pickupOverrides?.scheduledDate ?? new Date().toISOString().slice(0, 10),
                  scheduledTime:
                    pickupOverrides?.scheduledTime ?? targetReq.expectedPickupTime,
                  pickupLocation: `${targetDonation.pickupAddress}, ${targetDonation.city}`,
                  donorContact: targetDonation.contactPhone,
                  ngoContact: targetReq.ngoPhone,
                  pickupCode,
                  status: 'SCHEDULED',
                },
              }
            : r
        ),
        notifications: [ngoNotification, ...prev.notifications],
      }));

      return { ok: true };
    },
    [state.donations, state.requests]
  );

  const rejectRequest = useCallback(
    (requestId: string, rejectionReason: string) => {
      const targetReq = state.requests.find((r) => r.id === requestId);
      if (!targetReq) return;
      const now = new Date().toISOString();
      const ngoNotification: AppNotification = {
        id: makeId('notif'),
        recipientUserId: targetReq.ngoId,
        title: 'Donation Request Declined',
        message: `${targetReq.donorOrganization} declined your request for ${targetReq.foodName}. ${
          rejectionReason ? `Reason: ${rejectionReason}` : ''
        }`,
        type: 'REQUEST_REJECTED',
        read: false,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'REJECTED',
                rejectionReason: rejectionReason.trim() || 'Unavailable for requested slot',
                updatedAt: now,
              }
            : r
        ),
        notifications: [ngoNotification, ...prev.notifications],
      }));
    },
    [state.requests]
  );

  const advancePickupStatus = useCallback(
    (
      requestId: string,
      nextPickupStatus: PickupStatus,
      actorRole: 'DONOR' | 'NGO'
    ) => {
      setState((prev) => {
        const req = prev.requests.find((r) => r.id === requestId);
        if (!req || !req.pickup) return prev;
        const now = new Date().toISOString();

        const updatedPickup = {
          ...req.pickup,
          status: nextPickupStatus,
          ngoConfirmedAt:
            actorRole === 'NGO' && nextPickupStatus === 'COLLECTED'
              ? now
              : req.pickup.ngoConfirmedAt,
          donorConfirmedAt:
            actorRole === 'DONOR' && nextPickupStatus === 'COLLECTED'
              ? now
              : req.pickup.donorConfirmedAt,
        };

        const isCompleted = nextPickupStatus === 'COLLECTED';
        const nextRequests = prev.requests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: isCompleted ? ('COMPLETED' as const) : r.status,
                pickup: updatedPickup,
                updatedAt: now,
              }
            : r
        );

        // Check if parent donation should become COMPLETED
        const siblingRequests = nextRequests.filter(
          (r) => r.donationId === req.donationId
        );
        const parentDonation = prev.donations.find((d) => d.id === req.donationId);
        const anyActiveApproved = siblingRequests.some(
          (r) => r.status === 'APPROVED'
        );
        const shouldCompleteDonation =
          isCompleted &&
          parentDonation &&
          parentDonation.remainingQuantity === 0 &&
          !anyActiveApproved;

        const nextDonations = prev.donations.map((d) =>
          d.id === req.donationId && shouldCompleteDonation
            ? { ...d, status: 'COMPLETED' as const }
            : d
        );

        const recipientId = actorRole === 'NGO' ? req.donorId : req.ngoId;
        const actorName =
          actorRole === 'NGO' ? req.ngoOrganization : req.donorOrganization;
        const statusLabel =
          nextPickupStatus === 'IN_PROGRESS' ? 'In Progress (En Route)' : 'Collected & Completed';

        const notif: AppNotification = {
          id: makeId('notif'),
          recipientUserId: recipientId,
          title: `Pickup Status: ${statusLabel}`,
          message: `${actorName} updated pickup ${req.pickup.pickupCode} for ${req.foodName} to ${statusLabel}.`,
          type: 'PICKUP_UPDATE',
          read: false,
          createdAt: now,
        };

        return {
          ...prev,
          donations: nextDonations,
          requests: nextRequests,
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    []
  );

  const verifyNgo = useCallback(
    (ngoUserId: string, status: Extract<VerificationStatus, 'APPROVED' | 'REJECTED'>, notes: string) => {
      const now = new Date().toISOString();
      const notif: AppNotification = {
        id: makeId('notif'),
        recipientUserId: ngoUserId,
        title:
          status === 'APPROVED'
            ? 'Organization Verification Approved'
            : 'Organization Verification Rejected',
        message:
          status === 'APPROVED'
            ? 'Your NGO credentials have been verified. You can now submit food pickup requests.'
            : `Your NGO verification was declined. ${notes || 'Please contact FoodBridge support.'}`,
        type: 'VERIFICATION_UPDATE',
        read: false,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === ngoUserId
            ? { ...u, verificationStatus: status, verificationNotes: notes.trim() || u.verificationNotes }
            : u
        ),
        notifications: [notif, ...prev.notifications],
      }));
    },
    []
  );

  const toggleAccountSuspension = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId && u.role !== 'ADMIN'
          ? {
              ...u,
              accountStatus: u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
            }
          : u
      ),
    }));
  }, []);

  const flagOrRestoreDonation = useCallback(
    (donationId: string, action: 'FLAG' | 'RESTORE' | 'EXPIRE', reason?: string) => {
      setState((prev) => {
        const target = prev.donations.find((d) => d.id === donationId);
        if (!target) return prev;
        const nextStatus: DonationStatus =
          action === 'FLAG'
            ? 'FLAGGED'
            : action === 'EXPIRE'
            ? 'EXPIRED'
            : target.remainingQuantity < target.totalQuantity
            ? 'PARTIALLY_RESERVED'
            : 'AVAILABLE';

        const notif: AppNotification | null =
          action === 'FLAG'
            ? {
                id: makeId('notif'),
                recipientUserId: target.donorId,
                title: 'Donation Listing Flagged',
                message: `Listing "${target.foodName}" was flagged by Admin: ${
                  reason || 'Safety or policy review required.'
                }`,
                type: 'MODERATION',
                read: false,
                createdAt: new Date().toISOString(),
              }
            : null;

        return {
          ...prev,
          donations: prev.donations.map((d) =>
            d.id === donationId
              ? {
                  ...d,
                  status: nextStatus,
                  flaggedReason: action === 'FLAG' ? reason : undefined,
                }
              : d
          ),
          notifications: notif ? [notif, ...prev.notifications] : prev.notifications,
        };
      });
    },
    []
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipientUserId === userId ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
  }, []);

  return {
    state,
    currentUser,
    registerUser,
    loginUser,
    loginDemoUser,
    logout,
    updateProfile,
    createDonation,
    updateDonationStatus,
    submitRequest,
    approveRequest,
    rejectRequest,
    advancePickupStatus,
    verifyNgo,
    toggleAccountSuspension,
    flagOrRestoreDonation,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  };
}

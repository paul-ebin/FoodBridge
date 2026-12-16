export type UserRole = 'DONOR' | 'NGO' | 'ADMIN';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';

export type FoodCategory =
  | 'Cooked Food'
  | 'Bakery & Bread'
  | 'Fresh Produce'
  | 'Packaged Dry Goods'
  | 'Dairy & Beverages';

export type StorageCondition =
  | 'Hot Holding (>60°C)'
  | 'Refrigerated (≤4°C)'
  | 'Room Temperature'
  | 'Frozen (-18°C)';

export type DietaryType = 'Vegetarian' | 'Vegan' | 'Non-Vegetarian' | 'Mixed';

export type DonationStatus =
  | 'AVAILABLE'
  | 'PARTIALLY_RESERVED'
  | 'RESERVED'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'FLAGGED';

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

export type PickupStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COLLECTED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  organizationName: string;
  organizationType: string;
  address: string;
  city: string;
  registrationDocNumber?: string;
  verificationStatus: VerificationStatus;
  verificationNotes?: string;
  accountStatus: AccountStatus;
  createdAt: string;
}

export interface FoodDonation {
  id: string;
  donorId: string;
  donorName: string;
  organizationName: string;
  organizationType: string;
  foodName: string;
  category: FoodCategory;
  dietaryType: DietaryType;
  totalQuantity: number;
  remainingQuantity: number;
  unit: 'servings' | 'kg' | 'boxes';
  preparationTime: string;
  pickupDeadline: string;
  storageConditions: StorageCondition;
  allergens: string[];
  safetyChecklistConfirmed: boolean;
  pickupAddress: string;
  city: string;
  contactPhone: string;
  notes: string;
  imageUrl: string;
  status: DonationStatus;
  flaggedReason?: string;
  createdAt: string;
}

export interface PickupDetails {
  scheduledDate: string;
  scheduledTime: string;
  pickupLocation: string;
  donorContact: string;
  ngoContact: string;
  pickupCode: string;
  status: PickupStatus;
  ngoConfirmedAt?: string;
  donorConfirmedAt?: string;
}

export interface DonationRequest {
  id: string;
  donationId: string;
  foodName: string;
  foodCategory: FoodCategory;
  unit: 'servings' | 'kg' | 'boxes';
  donorId: string;
  donorOrganization: string;
  ngoId: string;
  ngoOrganization: string;
  ngoPhone: string;
  ngoCity: string;
  requestedQuantity: number;
  expectedPickupTime: string;
  peopleToServe: number;
  message: string;
  status: RequestStatus;
  rejectionReason?: string;
  pickup?: PickupDetails;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  recipientUserId: string;
  title: string;
  message: string;
  type: 'REQUEST_RECEIVED' | 'REQUEST_APPROVED' | 'REQUEST_REJECTED' | 'PICKUP_UPDATE' | 'VERIFICATION_UPDATE' | 'MODERATION';
  read: boolean;
  createdAt: string;
}

export interface FoodBridgeState {
  users: User[];
  donations: FoodDonation[];
  requests: DonationRequest[];
  notifications: AppNotification[];
  currentUserId: string | null;
}

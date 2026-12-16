import { DonationStatus, PickupStatus, RequestStatus, VerificationStatus } from '../types';

export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatTimeRemaining(deadlineIso: string): {
  label: string;
  isUrgent: boolean;
  isExpired: boolean;
} {
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  if (Number.isNaN(diffMs)) {
    return { label: 'Window open', isUrgent: false, isExpired: false };
  }
  if (diffMs <= 0) {
    return { label: 'Window elapsed', isUrgent: true, isExpired: true };
  }
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return {
      label: `${days}d ${hours % 24}h left`,
      isUrgent: false,
      isExpired: false,
    };
  }
  if (hours > 0) {
    return {
      label: `${hours}h ${mins}m left`,
      isUrgent: hours < 2,
      isExpired: false,
    };
  }
  return {
    label: `${mins}m left`,
    isUrgent: true,
    isExpired: false,
  };
}

export function getDonationStatusDisplay(status: DonationStatus): {
  label: string;
  textColor: string;
} {
  switch (status) {
    case 'AVAILABLE':
      return { label: 'Available', textColor: 'text-emerald-700' };
    case 'PARTIALLY_RESERVED':
      return { label: 'Partially Reserved', textColor: 'text-sky-700' };
    case 'RESERVED':
      return { label: 'Fully Reserved', textColor: 'text-amber-700' };
    case 'COMPLETED':
      return { label: 'Completed', textColor: 'text-slate-700' };
    case 'EXPIRED':
      return { label: 'Expired', textColor: 'text-rose-700' };
    case 'FLAGGED':
      return { label: 'Flagged for Review', textColor: 'text-rose-700' };
  }
}

export function getRequestStatusDisplay(status: RequestStatus): {
  label: string;
  textColor: string;
} {
  switch (status) {
    case 'PENDING':
      return { label: 'Pending Approval', textColor: 'text-amber-700' };
    case 'APPROVED':
      return { label: 'Approved', textColor: 'text-emerald-700' };
    case 'REJECTED':
      return { label: 'Rejected', textColor: 'text-rose-700' };
    case 'COMPLETED':
      return { label: 'Completed', textColor: 'text-slate-700' };
  }
}

export function getPickupStatusDisplay(status: PickupStatus): {
  label: string;
  textColor: string;
} {
  switch (status) {
    case 'SCHEDULED':
      return { label: 'Scheduled', textColor: 'text-amber-700' };
    case 'IN_PROGRESS':
      return { label: 'In Progress', textColor: 'text-sky-700' };
    case 'COLLECTED':
      return { label: 'Collected', textColor: 'text-emerald-700' };
  }
}

export function getVerificationDisplay(status: VerificationStatus): {
  label: string;
  textColor: string;
} {
  switch (status) {
    case 'APPROVED':
      return { label: 'Verified NGO', textColor: 'text-emerald-700' };
    case 'PENDING':
      return { label: 'Pending Verification', textColor: 'text-amber-700' };
    case 'REJECTED':
      return { label: 'Verification Rejected', textColor: 'text-rose-700' };
  }
}

export function downloadCsv(filename: string, rows: Record<string, string | number>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: string | number) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

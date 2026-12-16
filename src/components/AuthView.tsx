import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { User, UserRole } from '../types';

interface AuthViewProps {
  users: User[];
  initialMode?: 'login' | 'register';
  initialRole?: Extract<UserRole, 'DONOR' | 'NGO'>;
  onLogin: (email: string, password: string) => { ok: true; user: User } | { ok: false; error: string };
  onRegister: (payload: {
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
  }) => { ok: true; user: User } | { ok: false; error: string };
  onDemoLogin: (userId: string) => void;
  onBack: () => void;
}

const DONOR_ORG_TYPES = [
  'Restaurant',
  'Hotel',
  'Marriage Hall',
  'College Hostel',
  'Catering Service',
  'Supermarket',
  'Event Organizer',
];

const NGO_ORG_TYPES = [
  'Community Shelter & Kitchen',
  'Orphanage & Outreach',
  'Elder Care & Night Shelter',
  'Charitable Food Bank',
  'Relief & Welfare Trust',
];

export const AuthView: React.FC<AuthViewProps> = ({
  users,
  initialMode = 'login',
  initialRole = 'DONOR',
  onLogin,
  onRegister,
  onDemoLogin,
  onBack,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<Extract<UserRole, 'DONOR' | 'NGO'>>(initialRole);
  const [error, setError] = useState<string | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState(
    initialRole === 'DONOR' ? DONOR_ORG_TYPES[0] : NGO_ORG_TYPES[0]
  );
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [registrationDocNumber, setRegistrationDocNumber] = useState('');

  const handleRoleSwitch = (nextRole: Extract<UserRole, 'DONOR' | 'NGO'>) => {
    setRole(nextRole);
    setOrganizationType(nextRole === 'DONOR' ? DONOR_ORG_TYPES[0] : NGO_ORG_TYPES[0]);
    setError(null);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter both your email address and password.');
      return;
    }
    const res = onLogin(loginEmail, loginPassword);
    if (!res.ok) {
      setError(res.error);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      password.length < 6 ||
      !organizationName.trim() ||
      !address.trim() ||
      !city.trim()
    ) {
      setError('Please complete all required fields. Password must be at least 6 characters.');
      return;
    }
    if (role === 'NGO' && !registrationDocNumber.trim()) {
      setError('Please provide your NGO registration or trust certificate number for admin verification.');
      return;
    }
    const res = onRegister({
      fullName,
      email,
      phone,
      password,
      role,
      organizationName,
      organizationType,
      address,
      city,
      registrationDocNumber,
    });
    if (!res.ok) {
      setError(res.error);
    }
  };

  const demoAccounts = [
    {
      user: users.find((u) => u.id === 'usr_donor_1'),
      label: 'Donor Workspace',
      note: 'Annapoorna Grand Kitchen (Salem)',
    },
    {
      user: users.find((u) => u.id === 'usr_ngo_1'),
      label: 'Verified NGO Workspace',
      note: 'Hope Harbor Trust (Approved)',
    },
    {
      user: users.find((u) => u.id === 'usr_ngo_2'),
      label: 'Pending NGO Account',
      note: 'Grace Meals Foundation (Awaiting Admin)',
    },
    {
      user: users.find((u) => u.id === 'usr_admin_1'),
      label: 'Admin Operations',
      note: 'Platform Governance & Verification',
    },
  ].filter((item): item is { user: User; label: string; note: string } => Boolean(item.user));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to FoodBridge</span>
          </button>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            FoodBridge
          </span>
          <div className="text-xs text-slate-500 whitespace-nowrap shrink-0 hidden sm:block">
            Role-Based Access Portal
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                {mode === 'login' ? 'Sign in to your account' : 'Register an organization'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {mode === 'login'
                  ? 'Access your Donor, NGO, or Administrator workspace.'
                  : 'Select Donor or NGO to join the centralized surplus coordination network.'}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@organization.org"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Role-verified session</span>
                </span>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Account type
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('DONOR')}
                    className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      role === 'DONOR'
                        ? 'border-emerald-700 bg-emerald-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900">Food Donor</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Restaurants, hotels, halls, hostels, catering
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('NGO')}
                    className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      role === 'NGO'
                        ? 'border-emerald-700 bg-emerald-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900">NGO / Charity</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Shelters, orphanages, food banks (Admin verified)
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-fullname" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Full name
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contact person name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Phone number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98422 00000"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@org.org"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-orgname" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Organization name
                  </label>
                  <input
                    id="reg-orgname"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder={role === 'DONOR' ? 'e.g. Grand Palace Hall' : 'e.g. Salem Care Trust'}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-orgtype" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Organization category
                  </label>
                  <select
                    id="reg-orgtype"
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  >
                    {(role === 'DONOR' ? DONOR_ORG_TYPES : NGO_ORG_TYPES).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="reg-address" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Street address
                  </label>
                  <input
                    id="reg-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Building, street, landmark"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-city" className="block text-sm font-medium text-slate-700 mb-1.5">
                    City
                  </label>
                  <input
                    id="reg-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Salem"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              {role === 'NGO' && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <label htmlFor="reg-doc" className="block text-sm font-medium text-slate-800">
                    Charity Registration / Trust Deed Number
                  </label>
                  <input
                    id="reg-doc"
                    type="text"
                    value={registrationDocNumber}
                    onChange={(e) => setRegistrationDocNumber(e.target.value)}
                    placeholder="e.g. TN-NGO-2024-8821"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                  <p className="text-xs text-slate-600">
                    New NGO accounts enter Pending Verification status until approved by a platform administrator. Only approved NGOs may submit pickup requests.
                  </p>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create {role === 'DONOR' ? 'Donor' : 'NGO'} Account
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Quick Role Access (Seeded Accounts)</span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Sign directly into any role below to walk through the complete donation, NGO verification, request approval, and pickup confirmation lifecycle.
            </p>

            <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
              {demoAccounts.map(({ user, label, note }) => (
                <div key={user.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{label}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {note} · <span className="font-mono">{user.email}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDemoLogin(user.id)}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Platform Verification & Safety Policy
            </h2>
            <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  Every NGO is vetted by an administrator before gaining request permissions.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  Donors log preparation time, storage temperature, allergens, and pickup cutoffs.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  Partial quantity approvals reserve exact servings so multiple NGOs can share large batches.
                </span>
              </li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
};

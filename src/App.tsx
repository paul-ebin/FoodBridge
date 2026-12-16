import { useState } from 'react';
import { AdminWorkspace } from './components/AdminWorkspace';
import { AuthView } from './components/AuthView';
import { DonorWorkspace } from './components/DonorWorkspace';
import { LandingPage } from './components/LandingPage';
import { NgoWorkspace } from './components/NgoWorkspace';
import { useFoodBridgeStore } from './store/foodBridgeStore';
import { UserRole } from './types';

export default function App() {
  const {
    state,
    currentUser,
    registerUser,
    loginUser,
    loginDemoUser,
    logout,
    updateProfile,
    createDonation,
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
  } = useFoodBridgeStore();

  const [authScreen, setAuthScreen] = useState<{
    open: boolean;
    mode: 'login' | 'register';
    role: Extract<UserRole, 'DONOR' | 'NGO'>;
  }>({
    open: false,
    mode: 'login',
    role: 'DONOR',
  });

  if (currentUser) {
    const userNotifications = state.notifications.filter(
      (n) => n.recipientUserId === currentUser.id
    );

    if (currentUser.role === 'DONOR') {
      return (
        <DonorWorkspace
          user={currentUser}
          allUsers={state.users}
          donations={state.donations}
          requests={state.requests}
          notifications={userNotifications}
          onCreateDonation={createDonation}
          onApproveRequest={approveRequest}
          onRejectRequest={rejectRequest}
          onAdvancePickup={advancePickupStatus}
          onUpdateProfile={updateProfile}
          onMarkNotificationRead={markNotificationRead}
          onMarkAllRead={() => markAllNotificationsRead(currentUser.id)}
          onSwitchUser={loginDemoUser}
          onLogout={() => {
            logout();
            setAuthScreen((prev) => ({ ...prev, open: false }));
          }}
          onResetDemo={resetDemoData}
        />
      );
    }

    if (currentUser.role === 'NGO') {
      return (
        <NgoWorkspace
          user={currentUser}
          allUsers={state.users}
          donations={state.donations}
          requests={state.requests}
          notifications={userNotifications}
          onSubmitRequest={submitRequest}
          onAdvancePickup={advancePickupStatus}
          onUpdateProfile={updateProfile}
          onMarkNotificationRead={markNotificationRead}
          onMarkAllRead={() => markAllNotificationsRead(currentUser.id)}
          onSwitchUser={loginDemoUser}
          onLogout={() => {
            logout();
            setAuthScreen((prev) => ({ ...prev, open: false }));
          }}
          onResetDemo={resetDemoData}
        />
      );
    }

    return (
      <AdminWorkspace
        user={currentUser}
        allUsers={state.users}
        donations={state.donations}
        requests={state.requests}
        notifications={userNotifications}
        onVerifyNgo={verifyNgo}
        onToggleSuspension={toggleAccountSuspension}
        onModerateDonation={flagOrRestoreDonation}
        onMarkNotificationRead={markNotificationRead}
        onMarkAllRead={() => markAllNotificationsRead(currentUser.id)}
        onSwitchUser={loginDemoUser}
        onLogout={() => {
          logout();
          setAuthScreen((prev) => ({ ...prev, open: false }));
        }}
        onResetDemo={resetDemoData}
      />
    );
  }

  if (authScreen.open) {
    return (
      <AuthView
        users={state.users}
        initialMode={authScreen.mode}
        initialRole={authScreen.role}
        onLogin={loginUser}
        onRegister={registerUser}
        onDemoLogin={loginDemoUser}
        onBack={() => setAuthScreen((prev) => ({ ...prev, open: false }))}
      />
    );
  }

  return (
    <LandingPage
      users={state.users}
      donations={state.donations}
      requests={state.requests}
      onOpenAuth={(mode, role = 'DONOR') =>
        setAuthScreen({ open: true, mode, role })
      }
      onQuickRole={loginDemoUser}
    />
  );
}

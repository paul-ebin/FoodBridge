const API_BASE = '/api';

const state = {
  token: localStorage.getItem('fb_java_token') || null,
  user: JSON.parse(localStorage.getItem('fb_java_user') || 'null'),
  notifications: [],
  activeTab: 'overview',
};

const appRoot = document.getElementById('app-root');
const headerActions = document.getElementById('header-actions');
const publicNav = document.getElementById('public-nav');
const authErrorEl = document.getElementById('auth-error');
let authModal = null;

function esc(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}

async function apiFetch(path, options = {}) {
  const STORE_KEY = 'foodbridge_html_demo_v1';
  const body = options.body instanceof FormData
    ? null
    : (options.body ? JSON.parse(options.body) : {});

  const initialStore = {
    users: [
      { id: 1, fullName: 'Lakshmi Narayanan', email: 'donor@foodbridge.org', phone: '+91 98422 41108', password: 'password123', role: 'DONOR', organizationName: 'Annapoorna Grand Kitchen', city: 'Salem', address: '42 Omalur Main Road', verificationStatus: 'APPROVED' },
      { id: 2, fullName: 'Meenakshi Sundaram', email: 'ngo@foodbridge.org', phone: '+91 97894 55310', password: 'password123', role: 'NGO', organizationName: 'Hope Harbor Trust', city: 'Salem', address: '27 Hasthampatti Cross Street', registrationDocNumber: 'TN-NGO-2021-4812', verificationStatus: 'APPROVED' },
      { id: 3, fullName: 'Arjun Raghavan', email: 'pending@foodbridge.org', phone: '+91 96009 84211', password: 'password123', role: 'NGO', organizationName: 'Grace Meals Foundation', city: 'Erode', address: '9 Perundurai Road', registrationDocNumber: 'TN-NGO-2024-9034', verificationStatus: 'PENDING' },
      { id: 4, fullName: 'FoodBridge Admin', email: 'admin@foodbridge.org', phone: '+91 90000 00000', password: 'password123', role: 'ADMIN', organizationName: 'FoodBridge Operations', city: 'Salem', address: 'Central Office', verificationStatus: 'APPROVED' },
    ],
    donations: [
      { id: 1, donorId: 1, foodName: 'Cooked Vegetable Rice', category: 'COOKED_FOOD', dietaryType: 'Vegetarian', totalQuantity: 40, remainingQuantity: 40, unit: 'servings', preparationTime: 'Today, 12:30 PM', pickupDeadline: 'Today, 08:00 PM', storageConditions: 'HOT_HOLDING', allergens: 'None Declared', donorOrganization: 'Annapoorna Grand Kitchen', city: 'Salem', pickupAddress: '42 Omalur Main Road', contactPhone: '+91 98422 41108', status: 'AVAILABLE' },
      { id: 2, donorId: 1, foodName: 'Fresh Bakery Bread', category: 'BAKERY_BREAD', dietaryType: 'Vegetarian', totalQuantity: 25, remainingQuantity: 25, unit: 'packs', preparationTime: 'Today, 09:00 AM', pickupDeadline: 'Today, 06:00 PM', storageConditions: 'ROOM_TEMPERATURE', allergens: 'Gluten', donorOrganization: 'Annapoorna Grand Kitchen', city: 'Salem', pickupAddress: '42 Omalur Main Road', contactPhone: '+91 98422 41108', status: 'AVAILABLE' },
    ],
    requests: [],
    notifications: [],
  };

  let store = JSON.parse(localStorage.getItem(STORE_KEY) || 'null') || initialStore;
  const saveStore = () => localStorage.setItem(STORE_KEY, JSON.stringify(store));
  const getUser = () => store.users.find((user) => user.id === state.user?.id);

  if (path === '/auth/login') {
    const user = store.users.find((item) => item.email.toLowerCase() === body.email.toLowerCase() && item.password === body.password);
    if (!user) throw new Error('Invalid email or password');
    return { token: `demo-token-${user.id}`, user: { ...user } };
  }

  if (path === '/auth/register') {
    if (store.users.some((user) => user.email.toLowerCase() === body.email.toLowerCase())) {
      throw new Error('An account already exists with this email');
    }
    const user = {
      id: Date.now(),
      ...body,
      verificationStatus: body.role === 'NGO' ? 'PENDING' : 'APPROVED',
    };
    store.users.push(user);
    saveStore();
    return { token: `demo-token-${user.id}`, user: { ...user } };
  }

  if (path === '/public/surplus') {
    return store.donations.filter((donation) => donation.status !== 'FLAGGED' && donation.remainingQuantity > 0);
  }

  if (path === '/public/stats') {
    return {
      registeredDonors: store.users.filter((user) => user.role === 'DONOR').length,
      registeredNgos: store.users.filter((user) => user.role === 'NGO').length,
      totalDonations: store.donations.length,
      completedDonations: store.requests.filter((request) => request.pickup?.status === 'COLLECTED').length,
    };
  }

  if (path === '/notifications') {
    return store.notifications.filter((notification) => notification.recipientId === state.user?.id);
  }

  if (path === '/donor/uploads') return { imageUrl: null };

  if (path === '/donor/donations' && options.method === 'POST') {
    const user = getUser();
    const donation = {
      id: Date.now(),
      donorId: user.id,
      donorOrganization: user.organizationName,
      remainingQuantity: body.totalQuantity,
      status: 'AVAILABLE',
      imageUrl: body.imageUrl,
      ...body,
    };
    store.donations.push(donation);
    saveStore();
    return donation;
  }

  if (path === '/donor/donations') {
    return store.donations.filter((donation) => donation.donorId === state.user.id);
  }

  if (path === '/donor/requests') {
    return store.requests.filter((request) => {
      const donation = store.donations.find((item) => item.id === request.donationId);
      return donation?.donorId === state.user.id;
    });
  }

  if (path.startsWith('/donor/requests/') && options.method === 'POST') {
    const id = Number(path.split('/')[3]);
    const request = store.requests.find((item) => item.id === id);
    if (!request) throw new Error('Request not found');
    if (path.endsWith('/approve')) {
      request.status = 'APPROVED';
      request.pickup = { pickupCode: `FB${String(request.id).padStart(4, '0')}`, status: 'SCHEDULED' };
    } else if (path.endsWith('/reject')) {
      request.status = 'REJECTED';
    }
    saveStore();
    return request;
  }

  if (path.startsWith('/donor/pickups/') && options.method === 'POST') {
    const id = Number(path.split('/')[3]);
    const request = store.requests.find((item) => item.id === id);
    if (request?.pickup) request.pickup.status = 'COLLECTED';
    saveStore();
    return request;
  }

  if (path === '/ngo/donations') {
    return store.donations.filter((donation) => donation.status !== 'FLAGGED' && donation.remainingQuantity > 0);
  }

  if (path === '/ngo/requests' && options.method === 'POST') {
    const user = getUser();
    if (!user || user.verificationStatus !== 'APPROVED') throw new Error('Your NGO account is not approved');
    const donation = store.donations.find((item) => item.id === body.donationId);
    if (!donation) throw new Error('Donation not found');
    if (body.requestedQuantity > donation.remainingQuantity) throw new Error('Requested quantity exceeds available quantity');
    const request = {
      id: Date.now(),
      donationId: donation.id,
      ngoId: user.id,
      ngoOrganization: user.organizationName,
      foodName: donation.foodName,
      donorOrganization: donation.donorOrganization,
      requestedQuantity: body.requestedQuantity,
      unit: donation.unit,
      expectedPickupTime: body.expectedPickupTime,
      status: 'PENDING',
      pickup: null,
    };
    store.requests.push(request);
    saveStore();
    return request;
  }

  if (path === '/ngo/requests') {
    return store.requests.filter((request) => request.ngoId === state.user.id);
  }

  if (path.startsWith('/ngo/pickups/') && options.method === 'POST') {
    const id = Number(path.split('/')[3]);
    const request = store.requests.find((item) => item.id === id);
    if (request?.pickup) request.pickup.status = 'COLLECTED';
    saveStore();
    return request;
  }

  if (path === '/admin/stats') {
    return {
      registeredDonors: store.users.filter((user) => user.role === 'DONOR').length,
      registeredNgos: store.users.filter((user) => user.role === 'NGO').length,
      pendingNgos: store.users.filter((user) => user.role === 'NGO' && user.verificationStatus === 'PENDING').length,
      totalDonations: store.donations.length,
      completedDonations: store.requests.filter((request) => request.pickup?.status === 'COLLECTED').length,
    };
  }

  if (path === '/admin/ngos') {
    return store.users.filter((user) => user.role === 'NGO');
  }

  if (path.match(/^\/admin\/ngos\/\d+\/verify$/) && options.method === 'POST') {
    const id = Number(path.split('/')[3]);
    const ngo = store.users.find((user) => user.id === id);
    if (!ngo) throw new Error('NGO not found');
    ngo.verificationStatus = body.status;
    saveStore();
    return ngo;
  }

  if (path === '/admin/donations') return store.donations;

  if (path.match(/^\/admin\/donations\/\d+\/moderate$/) && options.method === 'POST') {
    const id = Number(path.split('/')[3]);
    const donation = store.donations.find((item) => item.id === id);
    if (!donation) throw new Error('Donation not found');
    donation.status = body.action === 'FLAG' ? 'FLAGGED' : 'AVAILABLE';
    saveStore();
    return donation;
  }

  throw new Error(`Unsupported demo action: ${path}`);
}

function saveSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('fb_java_token', token);
  localStorage.setItem('fb_java_user', JSON.stringify(user));
}

function clearSession() {
  state.token = null;
  state.user = null;
  state.notifications = [];
  localStorage.removeItem('fb_java_token');
  localStorage.removeItem('fb_java_user');
}

function showAuthError(msg) {
  authErrorEl.textContent = msg;
  authErrorEl.classList.remove('d-none');
}

function hideAuthError() {
  authErrorEl.classList.add('d-none');
  authErrorEl.textContent = '';
}

function initAuthListeners() {
  const modalEl = document.getElementById('authModal');
  authModal = new bootstrap.Modal(modalEl);

  document.querySelectorAll('.public-nav-link').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const target = document.getElementById(link.dataset.section);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', `#${link.dataset.section}`);
      }
    });
  });

  document.getElementById('open-auth-btn').addEventListener('click', () => {
    hideAuthError();
    authModal.show();
  });

  document.getElementById('reg-role').addEventListener('change', (e) => {
    const docGroup = document.getElementById('reg-ngo-doc-group');
    if (e.target.value === 'NGO') {
      docGroup.classList.remove('d-none');
    } else {
      docGroup.classList.add('d-none');
    }
  });

  document.querySelectorAll('.demo-fill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('login-email').value = btn.dataset.email;
      document.getElementById('login-password').value = 'password123';
    });
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthError();
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('login-email').value,
          password: document.getElementById('login-password').value,
        }),
      });
      saveSession(data.token, data.user);
      authModal.hide();
      renderApp();
    } catch (err) {
      showAuthError(err.message);
    }
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthError();
    try {
      const role = document.getElementById('reg-role').value;
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          role,
          fullName: document.getElementById('reg-fullname').value,
          email: document.getElementById('reg-email').value,
          phone: document.getElementById('reg-phone').value,
          password: document.getElementById('reg-password').value,
          organizationName: document.getElementById('reg-orgname').value,
          organizationType: document.getElementById('reg-orgtype').value,
          city: document.getElementById('reg-city').value,
          address: document.getElementById('reg-address').value,
          registrationDocNumber: role === 'NGO' ? document.getElementById('reg-doc').value : null,
        }),
      });
      saveSession(data.token, data.user);
      authModal.hide();
      renderApp();
    } catch (err) {
      showAuthError(err.message);
    }
  });
}

function renderHeader() {
  if (!state.user) {
    publicNav.classList.remove('d-none');
    headerActions.innerHTML = `<button type="button" class="btn btn-success btn-sm px-3" id="open-auth-btn-dyn">Sign In / Register</button>`;
    document.getElementById('open-auth-btn-dyn').addEventListener('click', () => {
      hideAuthError();
      authModal.show();
    });
    return;
  }

  publicNav.classList.add('d-none');
  const unread = state.notifications.filter((n) => !n.read).length;
  headerActions.innerHTML = `
    <span class="small text-secondary d-none sm-inline">${esc(state.user.organizationName)} (${esc(state.user.role)})</span>
    <span class="small font-mono text-success">Alerts: ${unread}</span>
    <button type="button" class="btn btn-outline-secondary btn-sm" id="logout-btn">Sign Out</button>
  `;
  document.getElementById('logout-btn').addEventListener('click', () => {
    clearSession();
    renderApp();
  });
}

async function renderLanding() {
  let surplus = [];
  let stats = { registeredDonors: 0, registeredNgos: 0, totalDonations: 0, completedDonations: 0 };
  try {
    [surplus, stats] = await Promise.all([
      apiFetch('/public/surplus'),
      apiFetch('/public/stats'),
    ]);
  } catch {
    // Graceful initial empty view
  }

  appRoot.innerHTML = `
    <section id="top" class="container py-5">
      <div class="row align-items-center g-4">
        <div class="col-lg-7">
          <p class="small fw-semibold text-success mb-2">Centralized Food Donation Platform</p>
          <h1 class="display-5 fw-bold mb-3">Redirect surplus kitchen meals to verified NGOs before they go to waste.</h1>
          <p class="text-secondary fs-6 mb-4">Restaurants, marriage halls, hotels, and hostels publish verified surplus food with preparation time, storage conditions, and pickup deadlines.</p>
          <button type="button" class="btn btn-success px-4 py-2" id="hero-cta-btn">Get Started</button>
        </div>
        <div class="col-lg-5">
          <div class="card p-4 bg-white">
            <h5 class="fw-bold mb-3">Platform Summary</h5>
            <div class="row g-3 text-center">
              <div class="col-6 border-end"><div class="fs-3 fw-bold font-mono">${stats.registeredDonors}</div><div class="small text-secondary">Donors</div></div>
              <div class="col-6"><div class="fs-3 fw-bold font-mono">${stats.registeredNgos}</div><div class="small text-secondary">NGOs</div></div>
              <div class="col-6 border-top pt-3 border-end"><div class="fs-3 fw-bold font-mono">${stats.totalDonations}</div><div class="small text-secondary">Donations</div></div>
              <div class="col-6 border-top pt-3"><div class="fs-3 fw-bold font-mono text-success">${stats.completedDonations}</div><div class="small text-secondary">Completed</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="live-surplus" class="container py-4 border-top">
      <h2 class="h4 fw-bold mb-3">Live Surplus Food Batches</h2>
      <div class="row g-4">
        ${surplus.length === 0 ? '<p class="text-secondary small">No active surplus batches right now.</p>' : surplus.map((d) => `
          <div class="col-md-4">
            <div class="card h-100 bg-white">
              <div class="card-body">
                <div class="small text-secondary mb-1">${esc(d.category)} · ${esc(d.city)} · <strong class="text-success">${esc(d.status)}</strong></div>
                <h5 class="fw-bold">${esc(d.foodName)}</h5>
                <p class="small text-secondary mb-2">${esc(d.donorOrganization)}</p>
                <div class="small">Remaining: <strong class="font-mono">${d.remainingQuantity} / ${d.totalQuantity} ${esc(d.unit)}</strong></div>
                <div class="small text-secondary">Storage: ${esc(d.storageConditions)} · Allergens: ${esc(d.allergens)}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <section id="workflow" class="container py-5 border-top">
      <h2 class="h4 fw-bold mb-3">End-to-End Donation Lifecycle</h2>
      <div class="row g-3">
        <div class="col-md-3"><div class="card p-3 h-100"><div class="font-mono small text-success fw-bold">01</div><h6 class="fw-bold mt-1">Donor Lists Food</h6><p class="small text-secondary mb-0">Captures quantity, prep time, storage, allergens, and cutoff.</p></div></div>
        <div class="col-md-3"><div class="card p-3 h-100"><div class="font-mono small text-success fw-bold">02</div><h6 class="fw-bold mt-1">Verified NGO Requests</h6><p class="small text-secondary mb-0">Admin-approved NGOs search by city and request servings.</p></div></div>
        <div class="col-md-3"><div class="card p-3 h-100"><div class="font-mono small text-success fw-bold">03</div><h6 class="fw-bold mt-1">Quantity Reservation</h6><p class="small text-secondary mb-0">Donor approval reserves servings and issues a pickup code.</p></div></div>
        <div class="col-md-3"><div class="card p-3 h-100"><div class="font-mono small text-success fw-bold">04</div><h6 class="fw-bold mt-1">Collection Confirmed</h6><p class="small text-secondary mb-0">Pickup progresses Scheduled → In Progress → Collected.</p></div></div>
      </div>
    </section>

    <section id="safety" class="container py-5 border-top">
      <div class="row align-items-start g-4">
        <div class="col-lg-4">
          <p class="small fw-semibold text-success mb-2">Food Safety</p>
          <h2 class="h4 fw-bold mb-2">Safe handling from kitchen to community.</h2>
          <p class="text-secondary mb-0">Donors confirm storage conditions and hygienic packaging before publishing a batch.</p>
        </div>
        <div class="col-lg-8">
          <div class="row g-3">
            <div class="col-md-4"><div class="card p-3 h-100"><h6 class="fw-bold">Time & Temperature</h6><p class="small text-secondary mb-0">Record preparation time and keep hot food above 60°C or chilled at 4°C or below.</p></div></div>
            <div class="col-md-4"><div class="card p-3 h-100"><h6 class="fw-bold">Packaging & Allergens</h6><p class="small text-secondary mb-0">Use hygienic containers and clearly identify allergens and dietary information.</p></div></div>
            <div class="col-md-4"><div class="card p-3 h-100"><h6 class="fw-bold">Pickup Handover</h6><p class="small text-secondary mb-0">Meet the pickup deadline and confirm collection only after a safe handover.</p></div></div>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('hero-cta-btn').addEventListener('click', () => {
    hideAuthError();
    authModal.show();
  });

  if (window.location.hash) {
    const targetId = window.location.hash.slice(1);
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}

async function renderDonorDashboard() {
  const [donations, requests] = await Promise.all([
    apiFetch('/donor/donations'),
    apiFetch('/donor/requests'),
  ]);

  appRoot.innerHTML = `
    <div class="container py-4">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 class="fw-bold mb-0">Donor Dashboard</h2>
          <p class="small text-secondary mb-0">${esc(state.user.organizationName)} · ${esc(state.user.city)}</p>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-5">
          <div class="card p-4 bg-white">
            <h5 class="fw-bold mb-3">Add Surplus Food Donation</h5>
            <div id="donor-msg" class="alert d-none py-2 small"></div>
            <form id="create-donation-form" class="vstack gap-2">
              <input class="form-control form-control-sm" id="d-name" placeholder="Food name (e.g. Vegetable Rice)" required />
              <div class="row g-2">
                <div class="col-6">
                  <select class="form-select form-select-sm" id="d-cat">
                    <option value="COOKED_FOOD">Cooked Food</option>
                    <option value="BAKERY_BREAD">Bakery & Bread</option>
                    <option value="FRESH_PRODUCE">Fresh Produce</option>
                    <option value="PACKAGED_DRY_GOODS">Packaged Dry Goods</option>
                    <option value="DAIRY_BEVERAGES">Dairy & Beverages</option>
                  </select>
                </div>
                <div class="col-6">
                  <select class="form-select form-select-sm" id="d-storage">
                    <option value="HOT_HOLDING">Hot Holding (&gt;60°C)</option>
                    <option value="REFRIGERATED">Refrigerated (&le;4°C)</option>
                    <option value="ROOM_TEMPERATURE">Room Temperature</option>
                    <option value="FROZEN">Frozen (-18°C)</option>
                  </select>
                </div>
              </div>
              <div class="row g-2">
                <div class="col-6"><input type="number" min="1" class="form-control form-control-sm" id="d-qty" value="40" required /></div>
                <div class="col-6"><input class="form-control form-control-sm" id="d-unit" value="servings" required /></div>
              </div>
              <input class="form-control form-control-sm" id="d-allergens" placeholder="Allergens (e.g. Contains peanuts)" value="None Declared" required />
              <input class="form-control form-control-sm" id="d-city" value="${esc(state.user.city)}" required />
              <input class="form-control form-control-sm" id="d-addr" value="${esc(state.user.address)}" required />
              <input class="form-control form-control-sm" id="d-phone" value="${esc(state.user.phone)}" required />
              <input type="file" accept="image/*" class="form-control form-control-sm" id="d-image" />
              <div class="form-check small mt-1">
                <input class="form-check-input" type="checkbox" id="d-safe" required />
                <label class="form-check-label" for="d-safe">I confirm safe storage and hygienic packaging.</label>
              </div>
              <button type="submit" class="btn btn-success btn-sm mt-2">Publish Donation</button>
            </form>
          </div>
        </div>

        <div class="col-lg-7 vstack gap-4">
          <div class="card p-4 bg-white">
            <h5 class="fw-bold mb-3">Incoming NGO Requests (${requests.length})</h5>
            <div class="vstack gap-3">
              ${requests.length === 0 ? '<p class="small text-secondary mb-0">No NGO requests yet.</p>' : requests.map((r) => `
                <div class="border rounded p-3">
                  <div class="d-flex justify-content-between align-items-start">
                    <div>
                      <strong>${esc(r.ngoOrganization)}</strong> requested <span class="font-mono fw-bold">${r.requestedQuantity} ${esc(r.unit)}</span> of ${esc(r.foodName)}
                      <div class="small text-secondary">Pickup: ${esc(r.expectedPickupTime)} · Status: <strong>${esc(r.status)}</strong> ${r.pickup ? `· Code: <span class="font-mono">${esc(r.pickup.pickupCode)}</span> (${esc(r.pickup.status)})` : ''}</div>
                    </div>
                    <div class="d-flex gap-2">
                      ${r.status === 'PENDING' ? `
                        <button class="btn btn-success btn-sm req-approve" data-id="${r.id}">Approve</button>
                        <button class="btn btn-outline-danger btn-sm req-reject" data-id="${r.id}">Reject</button>
                      ` : ''}
                      ${r.status === 'APPROVED' && r.pickup && r.pickup.status !== 'COLLECTED' ? `
                        <button class="btn btn-success btn-sm donor-collect" data-id="${r.id}">Confirm Collected</button>
                      ` : ''}
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card p-4 bg-white">
            <h5 class="fw-bold mb-3">My Food Listings (${donations.length})</h5>
            <div class="table-responsive">
              <table class="table table-sm align-middle mb-0">
                <thead><tr class="small text-secondary"><th>Food</th><th>Remaining</th><th>Storage</th><th>Status</th></tr></thead>
                <tbody>
                  ${donations.map((d) => `
                    <tr>
                      <td><strong>${esc(d.foodName)}</strong><div class="small text-secondary">${esc(d.allergens)}</div></td>
                      <td class="font-mono">${d.remainingQuantity} / ${d.totalQuantity} ${esc(d.unit)}</td>
                      <td class="small">${esc(d.storageConditions)}</td>
                      <td class="small fw-semibold">${esc(d.status)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('create-donation-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('donor-msg');
    try {
      let imageUrl = null;
      const fileInput = document.getElementById('d-image');
      if (fileInput.files.length > 0) {
        const fd = new FormData();
        fd.append('file', fileInput.files[0]);
        const up = await apiFetch('/donor/uploads', { method: 'POST', body: fd });
        imageUrl = up.imageUrl;
      }

      const now = new Date();
      const prep = new Date(now.getTime() - 3600000).toISOString().slice(0, 19);
      const deadline = new Date(now.getTime() + 4 * 3600000).toISOString().slice(0, 19);

      await apiFetch('/donor/donations', {
        method: 'POST',
        body: JSON.stringify({
          foodName: document.getElementById('d-name').value,
          category: document.getElementById('d-cat').value,
          dietaryType: 'Vegetarian',
          totalQuantity: Number(document.getElementById('d-qty').value),
          unit: document.getElementById('d-unit').value,
          preparationTime: prep,
          pickupDeadline: deadline,
          storageConditions: document.getElementById('d-storage').value,
          allergens: document.getElementById('d-allergens').value,
          safetyChecklistConfirmed: document.getElementById('d-safe').checked,
          pickupAddress: document.getElementById('d-addr').value,
          city: document.getElementById('d-city').value,
          contactPhone: document.getElementById('d-phone').value,
          imageUrl,
        }),
      });
      renderDonorDashboard();
    } catch (err) {
      msgEl.className = 'alert alert-danger py-2 small';
      msgEl.textContent = err.message;
    }
  });

  document.querySelectorAll('.req-approve').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/donor/requests/${btn.dataset.id}/approve`, { method: 'POST' });
      renderDonorDashboard();
    });
  });

  document.querySelectorAll('.req-reject').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/donor/requests/${btn.dataset.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ rejectionReason: 'Slot unavailable' }),
      });
      renderDonorDashboard();
    });
  });

  document.querySelectorAll('.donor-collect').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/donor/pickups/${btn.dataset.id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'COLLECTED' }),
      });
      renderDonorDashboard();
    });
  });
}

async function renderNgoDashboard() {
  const [donations, requests] = await Promise.all([
    apiFetch('/ngo/donations'),
    apiFetch('/ngo/requests'),
  ]);

  const isVerified = state.user.verificationStatus === 'APPROVED';

  appRoot.innerHTML = `
    <div class="container py-4">
      <div class="mb-4">
        <h2 class="fw-bold mb-0">NGO Dashboard</h2>
        <p class="small text-secondary mb-0">${esc(state.user.organizationName)} · Verification: <strong>${esc(state.user.verificationStatus)}</strong></p>
      </div>

      ${!isVerified ? `<div class="alert alert-warning small">Your NGO account is currently <strong>${esc(state.user.verificationStatus)}</strong>. Only Admin-approved NGOs can submit food pickup requests.</div>` : ''}
      <div id="ngo-msg" class="alert d-none py-2 small"></div>

      <h5 class="fw-bold mb-3">Available Surplus Food</h5>
      <div class="row g-3 mb-5">
        ${donations.map((d) => `
          <div class="col-md-4">
            <div class="card h-100 bg-white p-3">
              <div class="small text-secondary">${esc(d.category)} · ${esc(d.city)}</div>
              <h6 class="fw-bold mt-1">${esc(d.foodName)}</h6>
              <div class="small text-secondary">${esc(d.donorOrganization)}</div>
              <div class="small mt-2">Available: <strong class="font-mono">${d.remainingQuantity} ${esc(d.unit)}</strong></div>
              <div class="small text-secondary mb-3">Storage: ${esc(d.storageConditions)} · Allergens: ${esc(d.allergens)}</div>
              ${isVerified ? `
                <form class="ngo-req-form d-flex gap-2 mt-auto" data-id="${d.id}">
                  <input type="number" min="1" max="${d.remainingQuantity}" value="${Math.min(20, d.remainingQuantity)}" class="form-control form-control-sm" style="width:80px" required />
                  <button type="submit" class="btn btn-success btn-sm flex-grow-1">Request Pickup</button>
                </form>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <h5 class="fw-bold mb-3">My Requests & Scheduled Pickups</h5>
      <div class="card p-3 bg-white">
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead><tr class="small text-secondary"><th>Food</th><th>Donor</th><th>Qty</th><th>Status</th><th>Pickup</th><th>Action</th></tr></thead>
            <tbody>
              ${requests.map((r) => `
                <tr>
                  <td>${esc(r.foodName)}</td>
                  <td class="small">${esc(r.donorOrganization)}</td>
                  <td class="font-mono">${r.requestedQuantity} ${esc(r.unit)}</td>
                  <td class="small fw-semibold">${esc(r.status)}</td>
                  <td class="small font-mono">${r.pickup ? `${esc(r.pickup.pickupCode)} (${esc(r.pickup.status)})` : '—'}</td>
                  <td>
                    ${r.status === 'APPROVED' && r.pickup && r.pickup.status !== 'COLLECTED' ? `
                      <button class="btn btn-success btn-sm ngo-collect" data-id="${r.id}">Confirm Collected</button>
                    ` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('.ngo-req-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const qty = Number(form.querySelector('input').value);
      const msgEl = document.getElementById('ngo-msg');
      try {
        await apiFetch('/ngo/requests', {
          method: 'POST',
          body: JSON.stringify({
            donationId: Number(form.dataset.id),
            requestedQuantity: qty,
            expectedPickupTime: 'Today, 08:00 PM',
            peopleToServe: qty,
            message: 'Ready for pickup with insulated containers.',
          }),
        });
        renderNgoDashboard();
      } catch (err) {
        msgEl.className = 'alert alert-danger py-2 small';
        msgEl.textContent = err.message;
      }
    });
  });

  document.querySelectorAll('.ngo-collect').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/ngo/pickups/${btn.dataset.id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'COLLECTED' }),
      });
      renderNgoDashboard();
    });
  });
}

async function renderAdminDashboard() {
  const [stats, ngos, donations] = await Promise.all([
    apiFetch('/admin/stats'),
    apiFetch('/admin/ngos'),
    apiFetch('/admin/donations'),
  ]);

  appRoot.innerHTML = `
    <div class="container py-4">
      <h2 class="fw-bold mb-3">Admin Operations Console</h2>
      <div class="row g-3 mb-4">
        <div class="col-md-3"><div class="card p-3"><div class="small text-secondary">Donors</div><div class="fs-3 fw-bold font-mono">${stats.registeredDonors}</div></div></div>
        <div class="col-md-3"><div class="card p-3"><div class="small text-secondary">NGOs (${stats.pendingNgos} pending)</div><div class="fs-3 fw-bold font-mono">${stats.registeredNgos}</div></div></div>
        <div class="col-md-3"><div class="card p-3"><div class="small text-secondary">Total Donations</div><div class="fs-3 fw-bold font-mono">${stats.totalDonations}</div></div></div>
        <div class="col-md-3"><div class="card p-3"><div class="small text-secondary">Completed</div><div class="fs-3 fw-bold font-mono text-success">${stats.completedDonations}</div></div></div>
      </div>

      <div class="card p-4 bg-white mb-4">
        <h5 class="fw-bold mb-3">NGO Verification Queue</h5>
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead><tr class="small text-secondary"><th>Organization</th><th>City</th><th>Doc #</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${ngos.map((n) => `
                <tr>
                  <td><strong>${esc(n.organizationName)}</strong><div class="small text-secondary">${esc(n.email)}</div></td>
                  <td>${esc(n.city)}</td>
                  <td class="font-mono small">${esc(n.registrationDocNumber)}</td>
                  <td class="small fw-semibold">${esc(n.verificationStatus)}</td>
                  <td class="d-flex gap-2">
                    ${n.verificationStatus !== 'APPROVED' ? `<button class="btn btn-success btn-sm ngo-verify" data-id="${n.id}" data-status="APPROVED">Approve</button>` : ''}
                    ${n.verificationStatus !== 'REJECTED' ? `<button class="btn btn-outline-danger btn-sm ngo-verify" data-id="${n.id}" data-status="REJECTED">Reject</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card p-4 bg-white">
        <h5 class="fw-bold mb-3">Donations Monitor</h5>
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead><tr class="small text-secondary"><th>Food</th><th>Donor</th><th>Remaining</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${donations.map((d) => `
                <tr>
                  <td>${esc(d.foodName)}</td>
                  <td class="small">${esc(d.donorOrganization)}</td>
                  <td class="font-mono small">${d.remainingQuantity}/${d.totalQuantity}</td>
                  <td class="small fw-semibold">${esc(d.status)}</td>
                  <td>
                    ${d.status !== 'FLAGGED' ? `<button class="btn btn-outline-danger btn-sm don-mod" data-id="${d.id}" data-action="FLAG">Flag</button>` : `<button class="btn btn-outline-success btn-sm don-mod" data-id="${d.id}" data-action="RESTORE">Restore</button>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('.ngo-verify').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/admin/ngos/${btn.dataset.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ status: btn.dataset.status, notes: 'Reviewed via Admin Console' }),
      });
      renderAdminDashboard();
    });
  });

  document.querySelectorAll('.don-mod').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/admin/donations/${btn.dataset.id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({ action: btn.dataset.action, reason: 'Safety review required' }),
      });
      renderAdminDashboard();
    });
  });
}

async function renderApp() {
  if (state.token && state.user) {
    try {
      state.notifications = await apiFetch('/notifications');
    } catch {
      clearSession();
    }
  }
  renderHeader();

  if (!state.user) {
    await renderLanding();
  } else if (state.user.role === 'DONOR') {
    await renderDonorDashboard();
  } else if (state.user.role === 'NGO') {
    await renderNgoDashboard();
  } else {
    await renderAdminDashboard();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initAuthListeners();
  renderApp();
});

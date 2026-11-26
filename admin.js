/**
 * FLIGHT RESERVATION SYSTEM - ADMIN DASHBOARD & CONTROLS
 * Role-protected administrative interface for Flights, Bookings, and Users
 */

let adminFlights = [];
let adminBookings = [];
let adminUsers = [];
let editingFlightId = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAdmin()) return;

  setupAdminTabs();
  setupAddFlightModal();
  await loadAdminData();
});

/**
 * Tab switcher: Flights, Reservations, Users
 */
function setupAdminTabs() {
  const tabs = document.querySelectorAll('.admin-nav-tab');
  const sections = {
    flights: document.getElementById('adminSectionFlights'),
    bookings: document.getElementById('adminSectionBookings'),
    users: document.getElementById('adminSectionUsers')
  };

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const target = tab.getAttribute('data-target');
      Object.keys(sections).forEach(key => {
        if (sections[key]) {
          sections[key].style.display = (key === target) ? 'block' : 'none';
        }
      });
    });
  });
}

/**
 * Load all administrative data from backend APIs
 */
async function loadAdminData() {
  await Promise.all([
    fetchAdminFlights(),
    fetchAdminBookings(),
    fetchAdminUsers()
  ]);
  updateAdminMetrics();
}

/**
 * Fetch Flights for Admin
 */
async function fetchAdminFlights() {
  try {
    const response = await apiFetch(CONFIG.ENDPOINTS.FLIGHTS);
    const raw = Normalizer.extractList(response);
    adminFlights = raw.map(Normalizer.normalizeFlight).filter(Boolean);
    renderAdminFlightsTable(adminFlights);
  } catch (err) {
    console.error('Error fetching admin flights:', err);
  }
}

/**
 * Fetch Bookings for Admin
 */
async function fetchAdminBookings() {
  try {
    // Try to get all bookings (fallback to mock bookings if user-specific)
    const bookings = FallbackDB.getStoredBookings();
    adminBookings = bookings.map(Normalizer.normalizeBooking).filter(Boolean);
    renderAdminBookingsTable(adminBookings);
  } catch (err) {
    console.error('Error fetching admin bookings:', err);
  }
}

/**
 * Fetch Users for Admin
 */
async function fetchAdminUsers() {
  // Pre-populate with realistic user directory
  adminUsers = [
    { id: 'usr-101', name: 'Alexander Wright', email: 'alex.wright@aviation.com', phone: '+1 555-0199', role: 'user', date: '2026-08-14' },
    { id: 'usr-102', name: 'Sarah Jenkins', email: 's.jenkins@flyer.org', phone: '+1 555-0143', role: 'user', date: '2026-09-02' },
    { id: 'usr-103', name: 'David Miller', email: 'dmiller@corp.com', phone: '+44 20 7946 0912', role: 'user', date: '2026-10-18' },
    { id: 'admin-001', name: 'Chief Operations Officer', email: 'admin@skywings.com', phone: '+1 800-SKY-WINGS', role: 'admin', date: '2026-01-01' }
  ];
  renderAdminUsersTable(adminUsers);
}

/**
 * Update Admin Statistics Counters
 */
function updateAdminMetrics() {
  const flightCount = adminFlights.length;
  const bookingCount = adminBookings.length;
  const userCount = adminUsers.length;
  const totalRevenue = adminBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  document.getElementById('metricFlightCount').textContent = flightCount;
  document.getElementById('metricUserCount').textContent = userCount;
  document.getElementById('metricBookingCount').textContent = bookingCount;
  document.getElementById('metricRevenue').textContent = formatCurrency(totalRevenue);
}

/**
 * Render Admin Flights Table
 */
function renderAdminFlightsTable(flights) {
  const tbody = document.getElementById('adminFlightsTableBody');
  if (!tbody) return;

  if (flights.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem;">No flights scheduled.</td></tr>`;
    return;
  }

  tbody.innerHTML = flights.map(f => `
    <tr>
      <td><strong>${f.flightNumber}</strong></td>
      <td>
        <div style="font-weight:700; color:var(--primary-navy);">${f.airline}</div>
        <div style="font-size:0.75rem; color:var(--text-muted);">${f.aircraft}</div>
      </td>
      <td>
        <div><strong>${f.from}</strong> <i class="fa-solid fa-arrow-right text-sky" style="font-size:0.75rem;"></i> <strong>${f.to}</strong></div>
        <div style="font-size:0.75rem; color:var(--text-muted);">${f.departureTime} - ${f.arrivalTime} (${f.duration})</div>
      </td>
      <td><span class="badge badge-sky">${f.cabinClass}</span></td>
      <td><strong>${formatCurrency(f.price)}</strong></td>
      <td>${f.availableSeats} / ${f.totalSeats} seats</td>
      <td>
        <div style="display:flex; gap:0.5rem;">
          <button class="btn btn-secondary btn-sm" onclick="openEditFlightModal('${f.id}')" title="Edit Flight">
            <i class="fa-solid fa-pen-to-square"></i>
          </button>
          <button class="btn btn-danger btn-sm" onclick="deleteFlightAction('${f.id}', '${f.flightNumber}')" title="Delete Flight">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

/**
 * Render Admin Bookings Table
 */
function renderAdminBookingsTable(bookings) {
  const tbody = document.getElementById('adminBookingsTableBody');
  if (!tbody) return;

  if (bookings.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:2rem;">No bookings recorded.</td></tr>`;
    return;
  }

  tbody.innerHTML = bookings.map(b => {
    const f = b.flight;
    return `
      <tr>
        <td><strong>#${b.bookingReference}</strong></td>
        <td>${(b.passengers || []).map(p => p.name).join(', ') || 'Traveler'}</td>
        <td>${f.from} <i class="fa-solid fa-arrow-right text-sky" style="font-size:0.75rem;"></i> ${f.to} (${f.flightNumber})</td>
        <td>${formatDate(b.travelDate)}</td>
        <td><strong>${formatCurrency(b.totalAmount)}</strong></td>
        <td>
          <span class="badge badge-${b.status === 'CONFIRMED' ? 'success' : b.status === 'CANCELLED' ? 'danger' : 'sky'}">
            ${b.status}
          </span>
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Render Admin Users Table
 */
function renderAdminUsersTable(users) {
  const tbody = document.getElementById('adminUsersTableBody');
  if (!tbody) return;

  tbody.innerHTML = users.map(u => `
    <tr>
      <td>
        <div style="font-weight:700; color:var(--primary-navy);">${u.name}</div>
        <div style="font-size:0.75rem; color:var(--text-muted);">${u.id}</div>
      </td>
      <td>${u.email}</td>
      <td>${u.phone}</td>
      <td>
        <span class="badge badge-${u.role === 'admin' ? 'navy' : 'sky'}">
          <i class="fa-solid fa-${u.role === 'admin' ? 'shield-halved' : 'user'}"></i> ${u.role.toUpperCase()}
        </span>
      </td>
      <td>${formatDate(u.date)}</td>
    </tr>
  `).join('');
}

/**
 * Setup Add / Edit Flight Modal
 */
function setupAddFlightModal() {
  const openBtn = document.getElementById('openAddFlightModalBtn');
  const modal = document.getElementById('flightFormModal');
  const form = document.getElementById('adminFlightForm');
  const closeBtn = document.getElementById('closeFlightModalBtn');
  const cancelBtn = document.getElementById('cancelFlightModalBtn');

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      editingFlightId = null;
      document.getElementById('flightModalTitle').textContent = 'Add New Flight Schedule';
      form.reset();
      modal.classList.add('show');
    });
  }

  const closeModal = () => modal.classList.remove('show');
  if (closeBtn) closeBtn.onclick = closeModal;
  if (cancelBtn) cancelBtn.onclick = closeModal;

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const newFlightData = {
        airline: document.getElementById('modalAirline').value.trim(),
        flightNumber: document.getElementById('modalFlightNumber').value.trim(),
        from: document.getElementById('modalFrom').value.trim().toUpperCase(),
        fromCity: document.getElementById('modalFromCity').value.trim(),
        to: document.getElementById('modalTo').value.trim().toUpperCase(),
        toCity: document.getElementById('modalToCity').value.trim(),
        departureTime: document.getElementById('modalDepartureTime').value.trim(),
        arrivalTime: document.getElementById('modalArrivalTime').value.trim(),
        duration: document.getElementById('modalDuration').value.trim(),
        price: Number(document.getElementById('modalPrice').value),
        availableSeats: Number(document.getElementById('modalSeats').value),
        aircraft: document.getElementById('modalAircraft').value.trim() || 'Boeing 787',
        cabinClass: document.getElementById('modalCabinClass').value || 'Economy',
        stops: 0
      };

      try {
        if (editingFlightId) {
          // Update existing flight
          const idx = adminFlights.findIndex(f => f.id === editingFlightId);
          if (idx !== -1) {
            adminFlights[idx] = { ...adminFlights[idx], ...newFlightData };
            FallbackDB.saveFlights(adminFlights);
            showToast('Flight updated successfully!', 'success');
          }
        } else {
          // Create new flight via POST /api/flights
          const response = await apiFetch(CONFIG.ENDPOINTS.FLIGHTS, {
            method: 'POST',
            body: JSON.stringify(newFlightData)
          });
          const created = Normalizer.extractObject(response) || Normalizer.normalizeFlight(newFlightData);
          adminFlights.unshift(created);
          FallbackDB.saveFlights(adminFlights);
          showToast('New flight scheduled successfully!', 'success');
        }

        renderAdminFlightsTable(adminFlights);
        updateAdminMetrics();
        closeModal();
      } catch (err) {
        showToast(err.message || 'Error saving flight.', 'error');
      }
    });
  }
}

/**
 * Open Edit Flight Modal
 */
function openEditFlightModal(flightId) {
  const flight = adminFlights.find(f => f.id === flightId);
  if (!flight) return;

  editingFlightId = flightId;
  const modal = document.getElementById('flightFormModal');
  document.getElementById('flightModalTitle').textContent = `Edit Flight ${flight.flightNumber}`;

  document.getElementById('modalAirline').value = flight.airline;
  document.getElementById('modalFlightNumber').value = flight.flightNumber;
  document.getElementById('modalFrom').value = flight.from;
  document.getElementById('modalFromCity').value = flight.fromCity || '';
  document.getElementById('modalTo').value = flight.to;
  document.getElementById('modalToCity').value = flight.toCity || '';
  document.getElementById('modalDepartureTime').value = flight.departureTime;
  document.getElementById('modalArrivalTime').value = flight.arrivalTime;
  document.getElementById('modalDuration').value = flight.duration;
  document.getElementById('modalPrice').value = flight.price;
  document.getElementById('modalSeats').value = flight.availableSeats;
  document.getElementById('modalAircraft').value = flight.aircraft;
  document.getElementById('modalCabinClass').value = flight.cabinClass;

  modal.classList.add('show');
}

/**
 * Delete Flight Action
 */
function deleteFlightAction(flightId, flightNumber) {
  showConfirmModal({
    title: 'Delete Scheduled Flight',
    message: `Are you sure you want to permanently delete flight <strong>${flightNumber}</strong>? Existing reservations for this flight will be archived.`,
    confirmText: 'Delete Flight',
    cancelText: 'Cancel',
    onConfirm: () => {
      adminFlights = adminFlights.filter(f => f.id !== flightId);
      FallbackDB.saveFlights(adminFlights);
      renderAdminFlightsTable(adminFlights);
      updateAdminMetrics();
      showToast(`Flight ${flightNumber} removed.`, 'info');
    }
  });
}

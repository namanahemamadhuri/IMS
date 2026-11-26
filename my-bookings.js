/**
 * FLIGHT RESERVATION SYSTEM - MY BOOKINGS & BOARDING PASS
 * Connects to GET /api/bookings/my and PATCH /api/bookings/:id/cancel
 */

let myBookingsList = [];
let currentFilter = 'ALL';

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;

  loadMyBookings();
  setupFilterTabs();
  setupSearchInput();
});

/**
 * Load logged in user's bookings from backend
 */
async function loadMyBookings() {
  const container = document.getElementById('bookingsListContainer');
  if (!container) return;

  container.innerHTML = `
    <div style="text-align:center; padding: 4rem 1rem;">
      <span class="spinner spinner-dark" style="width:36px; height:36px; margin-bottom:1rem;"></span>
      <p style="color:var(--text-muted); font-weight:600;">Loading your flight reservations...</p>
    </div>
  `;

  try {
    const response = await apiFetch(CONFIG.ENDPOINTS.MY_BOOKINGS);
    const rawList = Normalizer.extractList(response);
    myBookingsList = rawList.map(Normalizer.normalizeBooking).filter(Boolean);

    renderBookingsList();
  } catch (err) {
    container.innerHTML = `
      <div style="text-align:center; padding: 3rem; background:#ffffff; border-radius:16px; border:1px solid #fee2e2;">
        <i class="fa-solid fa-triangle-exclamation text-danger" style="font-size:2.5rem; margin-bottom:1rem;"></i>
        <h3 style="color:var(--primary-navy); margin-bottom:0.5rem;">Could not load bookings</h3>
        <p style="color:var(--text-muted); margin-bottom:1.5rem;">${err.message || 'Please check backend server status.'}</p>
        <button class="btn btn-primary btn-sm" onclick="loadMyBookings()"><i class="fa-solid fa-rotate-right"></i> Refresh</button>
      </div>
    `;
  }
}

/**
 * Filter tabs: ALL, UPCOMING (CONFIRMED), COMPLETED, CANCELLED
 */
function setupFilterTabs() {
  const tabButtons = document.querySelectorAll('.booking-tab-btn');
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-status');
      renderBookingsList();
    });
  });
}

/**
 * Search filter for PNR / city / airline
 */
function setupSearchInput() {
  const searchInput = document.getElementById('bookingSearchInput');
  if (!searchInput) return;

  searchInput.addEventListener('input', () => {
    renderBookingsList();
  });
}

/**
 * Render bookings list with current tab & search applied
 */
function renderBookingsList() {
  const container = document.getElementById('bookingsListContainer');
  const searchInput = document.getElementById('bookingSearchInput');
  const searchTerm = (searchInput?.value || '').trim().toLowerCase();

  if (!container) return;

  let filtered = myBookingsList.filter(b => {
    // Status Filter
    if (currentFilter !== 'ALL') {
      if (currentFilter === 'UPCOMING' && b.status !== 'CONFIRMED') return false;
      if (currentFilter === 'COMPLETED' && b.status !== 'COMPLETED') return false;
      if (currentFilter === 'CANCELLED' && b.status !== 'CANCELLED') return false;
    }

    // Search query
    if (searchTerm) {
      const matchPnr = b.bookingReference.toLowerCase().includes(searchTerm);
      const matchFrom = b.flight.from.toLowerCase().includes(searchTerm) || (b.flight.fromCity || '').toLowerCase().includes(searchTerm);
      const matchTo = b.flight.to.toLowerCase().includes(searchTerm) || (b.flight.toCity || '').toLowerCase().includes(searchTerm);
      const matchAirline = b.flight.airline.toLowerCase().includes(searchTerm);
      return matchPnr || matchFrom || matchTo || matchAirline;
    }

    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="background:#ffffff; border-radius:18px; padding:4rem 2rem; text-align:center; border:1px solid var(--border-light); box-shadow:var(--shadow-sm);">
        <i class="fa-solid fa-ticket-simple" style="font-size:3rem; color:var(--text-muted); margin-bottom:1rem;"></i>
        <h3 style="color:var(--primary-navy); margin-bottom:0.5rem;">No Reservations Found</h3>
        <p style="color:var(--text-muted); max-width:400px; margin:0 auto 1.5rem;">There are no flight bookings matching this criteria in your account.</p>
        <a href="flights.html" class="btn btn-primary"><i class="fa-solid fa-magnifying-glass"></i> Explore Flights</a>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(booking => {
    const f = booking.flight;
    const isCancelled = (booking.status === 'CANCELLED');
    const isCompleted = (booking.status === 'COMPLETED');

    const statusBadge = isCancelled 
      ? `<span class="badge badge-danger"><i class="fa-solid fa-ban"></i> Cancelled</span>`
      : isCompleted
      ? `<span class="badge badge-sky"><i class="fa-solid fa-circle-check"></i> Completed</span>`
      : `<span class="badge badge-success"><i class="fa-solid fa-circle-check"></i> Confirmed & Paid</span>`;

    const passengerNames = (booking.passengers || []).map(p => `${p.name} (${p.seatNumber || 'Standard'})`).join(', ');

    return `
      <div class="flight-card" style="margin-bottom:1.5rem;">
        <div style="background-color:var(--bg-subtle); padding:1rem 1.75rem; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <div style="display:flex; align-items:center; gap:1.25rem;">
            <span style="font-weight:700; color:var(--primary-navy);">Ref: #${booking.bookingReference}</span>
            <span style="font-size:0.85rem; color:var(--text-muted);"><i class="fa-solid fa-calendar"></i> Booked on ${formatDate(booking.bookingDate)}</span>
          </div>
          <div>${statusBadge}</div>
        </div>

        <div class="flight-card-main">
          <!-- Airline -->
          <div class="airline-info">
            <div class="airline-logo-box">
              <i class="fa-solid fa-plane"></i>
            </div>
            <div>
              <div class="airline-name">${f.airline}</div>
              <div class="flight-number">${f.flightNumber} • ${f.aircraft || 'Airbus A350'}</div>
            </div>
          </div>

          <!-- Route -->
          <div class="flight-schedule">
            <div class="schedule-point">
              <div class="schedule-time">${f.departureTime}</div>
              <div class="schedule-airport">${f.from}</div>
              <div style="font-size:0.75rem; color:var(--text-muted);">${formatDate(booking.travelDate)}</div>
            </div>

            <div class="flight-duration-path">
              <div class="duration-text">${f.duration || '7h 15m'}</div>
              <div class="flight-line"><i class="fa-solid fa-plane"></i></div>
              <div class="stop-label">Non-Stop</div>
            </div>

            <div class="schedule-point">
              <div class="schedule-time">${f.arrivalTime}</div>
              <div class="schedule-airport">${f.to}</div>
              <div style="font-size:0.75rem; color:var(--text-muted);">${formatDate(booking.travelDate)}</div>
            </div>
          </div>

          <!-- Total & Actions -->
          <div class="flight-fare-action">
            <div class="fare-amount">${formatCurrency(booking.totalAmount)}</div>
            <div class="fare-type">${(booking.passengers || []).length} Traveler(s)</div>
            <div style="display:flex; flex-direction:column; gap:0.5rem; margin-top:0.75rem;">
              <button class="btn btn-outline-sky btn-sm" onclick="openETicketModal('${booking.id}')">
                <i class="fa-solid fa-ticket"></i> View E-Ticket
              </button>
              ${!isCancelled && !isCompleted ? `
                <button class="btn btn-danger btn-sm" onclick="promptCancelBooking('${booking.id}', '${booking.bookingReference}')">
                  <i class="fa-solid fa-xmark"></i> Cancel Booking
                </button>
              ` : ''}
            </div>
          </div>
        </div>

        <div class="flight-card-footer">
          <div><i class="fa-solid fa-users text-sky"></i> <strong>Passengers:</strong> ${passengerNames || 'Passenger'}</div>
          <div><i class="fa-solid fa-shield-halved text-success"></i> Travel Protection Active</div>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Handle Booking Cancellation via PATCH /api/bookings/:id/cancel
 */
function promptCancelBooking(bookingId, pnr) {
  showConfirmModal({
    title: 'Cancel Flight Reservation',
    message: `Are you sure you want to cancel booking <strong>#${pnr}</strong>? Refund will be processed back to the original simulated payment method.`,
    confirmText: 'Yes, Cancel Flight',
    cancelText: 'Keep My Booking',
    onConfirm: async () => {
      try {
        const response = await apiFetch(CONFIG.ENDPOINTS.CANCEL_BOOKING(bookingId), {
          method: 'PATCH'
        });

        // Update local object
        const b = myBookingsList.find(item => item.id === bookingId);
        if (b) b.status = 'CANCELLED';

        showToast(response.message || 'Booking has been cancelled.', 'success');
        renderBookingsList();
      } catch (err) {
        showToast(err.message || 'Could not cancel booking.', 'error');
      }
    }
  });
}

/**
 * Open E-Ticket Boarding Pass Modal
 */
function openETicketModal(bookingId) {
  const booking = myBookingsList.find(b => b.id === bookingId);
  if (!booking) return;

  const modal = document.getElementById('ticketModal');
  const container = document.getElementById('ticketContentContainer');
  if (!modal || !container) return;

  const f = booking.flight;
  const primaryPassenger = (booking.passengers && booking.passengers[0]) || { name: 'Captain Traveler', seatNumber: '12A' };
  const allSeats = (booking.passengers || []).map(p => p.seatNumber).filter(Boolean).join(', ') || '12A';

  container.innerHTML = `
    <div class="ticket-wrapper" id="printableTicket">
      <div class="ticket-header">
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <div class="airline-logo-box" style="background:#ffffff; color:var(--primary-navy);">
            <i class="fa-solid fa-plane"></i>
          </div>
          <div>
            <div style="font-weight:800; font-size:1.2rem; color:#ffffff;">${f.airline}</div>
            <div style="font-size:0.8rem; color:#cbd5e1;">Official Electronic Boarding Pass</div>
          </div>
        </div>
        <div style="text-align:right;">
          <span class="badge badge-sky" style="font-size:0.8rem;">${booking.status}</span>
          <div style="font-size:0.75rem; color:#cbd5e1; margin-top:0.25rem;">PNR: #${booking.bookingReference}</div>
        </div>
      </div>

      <div class="ticket-body">
        <div class="ticket-route">
          <div>
            <div style="font-size:2.2rem; font-weight:800; font-family:'Space Grotesk',sans-serif; color:var(--primary-navy);">${f.from}</div>
            <div style="font-size:0.85rem; color:var(--text-muted);">${f.fromCity || 'Departure'}</div>
            <div style="font-weight:700; color:var(--accent-sky); margin-top:0.25rem;">${f.departureTime}</div>
          </div>

          <div style="text-align:center; flex:1; max-width:180px;">
            <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.25rem;">${f.duration}</div>
            <div class="flight-line"><i class="fa-solid fa-plane"></i></div>
            <div class="stop-label">Direct Flight</div>
          </div>

          <div style="text-align:right;">
            <div style="font-size:2.2rem; font-weight:800; font-family:'Space Grotesk',sans-serif; color:var(--primary-navy);">${f.to}</div>
            <div style="font-size:0.85rem; color:var(--text-muted);">${f.toCity || 'Arrival'}</div>
            <div style="font-weight:700; color:var(--accent-sky); margin-top:0.25rem;">${f.arrivalTime}</div>
          </div>
        </div>

        <div class="ticket-perforation"></div>

        <div class="ticket-grid">
          <div class="ticket-item">
            <div class="label">Passenger</div>
            <div class="value">${primaryPassenger.name}</div>
          </div>
          <div class="ticket-item">
            <div class="label">Flight No</div>
            <div class="value">${f.flightNumber}</div>
          </div>
          <div class="ticket-item">
            <div class="label">Travel Date</div>
            <div class="value">${formatDate(booking.travelDate)}</div>
          </div>
          <div class="ticket-item">
            <div class="label">Assigned Seat(s)</div>
            <div class="value text-sky">${allSeats}</div>
          </div>
          <div class="ticket-item">
            <div class="label">Cabin Class</div>
            <div class="value">${f.cabinClass || 'Economy'}</div>
          </div>
          <div class="ticket-item">
            <div class="label">Boarding Gate</div>
            <div class="value">Gate B-14</div>
          </div>
        </div>

        <!-- Simulated Barcode Graphic -->
        <div class="ticket-barcode-wrap">
          <svg class="barcode-svg" viewBox="0 0 280 40">
            <rect x="0" y="0" width="4" height="40" fill="#0f172a" />
            <rect x="8" y="0" width="2" height="40" fill="#0f172a" />
            <rect x="14" y="0" width="6" height="40" fill="#0f172a" />
            <rect x="24" y="0" width="2" height="40" fill="#0f172a" />
            <rect x="30" y="0" width="4" height="40" fill="#0f172a" />
            <rect x="38" y="0" width="8" height="40" fill="#0f172a" />
            <rect x="50" y="0" width="2" height="40" fill="#0f172a" />
            <rect x="56" y="0" width="6" height="40" fill="#0f172a" />
            <rect x="66" y="0" width="3" height="40" fill="#0f172a" />
            <rect x="73" y="0" width="5" height="40" fill="#0f172a" />
            <rect x="82" y="0" width="2" height="40" fill="#0f172a" />
            <rect x="88" y="0" width="7" height="40" fill="#0f172a" />
            <rect x="100" y="0" width="3" height="40" fill="#0f172a" />
            <rect x="108" y="0" width="5" height="40" fill="#0f172a" />
            <rect x="118" y="0" width="2" height="40" fill="#0f172a" />
            <rect x="124" y="0" width="6" height="40" fill="#0f172a" />
            <rect x="134" y="0" width="4" height="40" fill="#0f172a" />
            <rect x="142" y="0" width="8" height="40" fill="#0f172a" />
            <rect x="154" y="0" width="3" height="40" fill="#0f172a" />
            <rect x="162" y="0" width="5" height="40" fill="#0f172a" />
            <rect x="172" y="0" width="2" height="40" fill="#0f172a" />
            <rect x="178" y="0" width="6" height="40" fill="#0f172a" />
            <rect x="188" y="0" width="4" height="40" fill="#0f172a" />
            <rect x="196" y="0" width="8" height="40" fill="#0f172a" />
            <rect x="208" y="0" width="3" height="40" fill="#0f172a" />
            <rect x="216" y="0" width="5" height="40" fill="#0f172a" />
            <rect x="226" y="0" width="3" height="40" fill="#0f172a" />
            <rect x="234" y="0" width="7" height="40" fill="#0f172a" />
            <rect x="246" y="0" width="2" height="40" fill="#0f172a" />
            <rect x="252" y="0" width="5" height="40" fill="#0f172a" />
            <rect x="262" y="0" width="4" height="40" fill="#0f172a" />
            <rect x="272" y="0" width="6" height="40" fill="#0f172a" />
          </svg>
          <div style="font-size:0.75rem; letter-spacing:0.2em; color:var(--text-muted); margin-top:0.25rem;">
            *${booking.bookingReference}*
          </div>
        </div>
      </div>
    </div>
  `;

  modal.classList.add('show');
}

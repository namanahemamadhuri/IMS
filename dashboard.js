/**
 * FLIGHT RESERVATION SYSTEM - USER DASHBOARD
 * Connects to GET /api/auth/profile and GET /api/bookings/my
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  await loadUserProfile();
  await loadUserBookingsAndMetrics();
});

/**
 * Fetch and display user profile
 */
async function loadUserProfile() {
  try {
    const response = await apiFetch(CONFIG.ENDPOINTS.PROFILE);
    const user = Normalizer.extractObject(response) || getAuthUser();

    if (user) {
      // Update Name & Greetings
      const firstName = user.name ? user.name.split(' ')[0] : 'Traveler';
      document.getElementById('dashWelcomeName').textContent = firstName;
      document.getElementById('dashProfileName').textContent = user.name || 'Flight Traveler';
      document.getElementById('dashProfileEmail').textContent = user.email || 'N/A';
      document.getElementById('dashProfilePhone').textContent = user.phone || '+1 (555) 019-2834';

      const avatarEl = document.getElementById('dashUserAvatar');
      if (avatarEl) {
        avatarEl.textContent = getInitials(user.name || user.email);
      }
    }
  } catch (err) {
    console.warn('Profile fetch note:', err.message);
    const user = getAuthUser();
    if (user) {
      document.getElementById('dashWelcomeName').textContent = user.name ? user.name.split(' ')[0] : 'Traveler';
    }
  }
}

/**
 * Fetch user's bookings and calculate metrics
 */
async function loadUserBookingsAndMetrics() {
  const recentTableBody = document.getElementById('recentBookingsTableBody');

  try {
    const response = await apiFetch(CONFIG.ENDPOINTS.MY_BOOKINGS);
    const rawList = Normalizer.extractList(response);
    const bookings = rawList.map(Normalizer.normalizeBooking).filter(Boolean);

    // Calculate metrics
    const totalCount = bookings.length;
    const upcomingList = bookings.filter(b => b.status === 'CONFIRMED');
    const completedCount = bookings.filter(b => b.status === 'COMPLETED').length;
    const cancelledCount = bookings.filter(b => b.status === 'CANCELLED').length;
    
    // Miles calculation (approx 10 miles per dollar spent)
    const totalSpent = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const miles = Math.round(totalSpent * 10);

    // Populate Counters
    document.getElementById('statTotalBookings').textContent = totalCount;
    document.getElementById('statUpcomingTrips').textContent = upcomingList.length;
    document.getElementById('statCompletedTrips').textContent = completedCount;
    document.getElementById('statSkyMiles').textContent = miles.toLocaleString() + ' pts';

    // Upcoming Trip Card
    renderUpcomingTripCard(upcomingList[0]);

    // Populate Recent Bookings Table
    if (recentTableBody) {
      if (bookings.length === 0) {
        recentTableBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align:center; padding: 2.5rem; color:var(--text-muted);">
              <i class="fa-solid fa-plane-circle-exclamation" style="font-size:2rem; margin-bottom:0.75rem; display:block;"></i>
              No flight bookings found yet. Ready to take off?
              <div style="margin-top:1rem;">
                <a href="flights.html" class="btn btn-primary btn-sm"><i class="fa-solid fa-magnifying-glass"></i> Search Flights</a>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      recentTableBody.innerHTML = bookings.slice(0, 5).map(b => {
        const flight = b.flight;
        const statusBadge = getStatusBadge(b.status);

        return `
          <tr>
            <td><strong>#${b.bookingReference}</strong></td>
            <td>
              <div style="font-weight:700; color:var(--primary-navy);">${flight.from} <i class="fa-solid fa-arrow-right text-sky" style="font-size:0.75rem;"></i> ${flight.to}</div>
              <div style="font-size:0.75rem; color:var(--text-muted);">${flight.airline} • ${flight.flightNumber}</div>
            </td>
            <td>${formatDate(b.travelDate)}</td>
            <td>${(b.passengers || []).map(p => p.name).join(', ') || '1 Passenger'}</td>
            <td><strong>${formatCurrency(b.totalAmount)}</strong></td>
            <td>${statusBadge}</td>
          </tr>
        `;
      }).join('');
    }

  } catch (err) {
    if (recentTableBody) {
      recentTableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding: 2rem; color:var(--accent-rose);">
            Could not load recent bookings (${err.message})
          </td>
        </tr>
      `;
    }
  }
}

/**
 * Render highlight card for upcoming flight
 */
function renderUpcomingTripCard(trip) {
  const container = document.getElementById('upcomingTripHighlight');
  if (!container) return;

  if (!trip) {
    container.innerHTML = `
      <div style="background:#ffffff; border-radius:18px; padding:2rem; border:1px dashed var(--border-medium); text-align:center;">
        <i class="fa-solid fa-cloud-sun" style="font-size:2.5rem; color:var(--accent-sky); margin-bottom:0.75rem;"></i>
        <h4 style="color:var(--primary-navy); margin-bottom:0.35rem;">No Upcoming Flights Scheduled</h4>
        <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:1.25rem;">Explore our popular global destinations and book your next adventure!</p>
        <a href="flights.html" class="btn btn-primary btn-sm"><i class="fa-solid fa-plane-departure"></i> Find Flights</a>
      </div>
    `;
    return;
  }

  const f = trip.flight;
  container.innerHTML = `
    <div style="background:linear-gradient(135deg, var(--primary-navy), #1e3a8a); color:#ffffff; border-radius:18px; padding:2rem; box-shadow:var(--shadow-md);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem; flex-wrap:wrap; gap:0.5rem;">
        <span class="badge badge-sky"><i class="fa-solid fa-plane"></i> Next Flight Ready</span>
        <span style="font-size:0.85rem; color:#94a3b8;">Ref: <strong>#${trip.bookingReference}</strong></span>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.75rem; flex-wrap:wrap; gap:1.5rem;">
        <div>
          <div style="font-size:2rem; font-weight:800; font-family:'Space Grotesk',sans-serif;">${f.from}</div>
          <div style="font-size:0.85rem; color:#cbd5e1;">${f.fromCity || 'Origin'}</div>
          <div style="font-size:1.1rem; font-weight:700; margin-top:0.35rem; color:var(--accent-sky-light);">${f.departureTime}</div>
        </div>

        <div style="text-align:center; flex:1; max-width:180px;">
          <div style="font-size:0.8rem; color:#cbd5e1; margin-bottom:0.25rem;">${f.duration}</div>
          <div style="position:relative; height:2px; background:rgba(255,255,255,0.3); margin:0.5rem 0;">
            <i class="fa-solid fa-plane" style="position:absolute; top:-7px; left:45%; color:var(--accent-sky-light);"></i>
          </div>
          <div style="font-size:0.75rem; color:#38bdf8;">Non-Stop Direct</div>
        </div>

        <div style="text-align:right;">
          <div style="font-size:2rem; font-weight:800; font-family:'Space Grotesk',sans-serif;">${f.to}</div>
          <div style="font-size:0.85rem; color:#cbd5e1;">${f.toCity || 'Destination'}</div>
          <div style="font-size:1.1rem; font-weight:700; margin-top:0.35rem; color:var(--accent-sky-light);">${f.arrivalTime}</div>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid rgba(255,255,255,0.15); padding-top:1.25rem; flex-wrap:wrap; gap:1rem;">
        <div style="font-size:0.85rem; color:#cbd5e1;">
          <i class="fa-solid fa-calendar-day"></i> Departure: <strong>${formatDate(trip.travelDate)}</strong> • Terminal 3, Gate 14B
        </div>
        <a href="my-bookings.html" class="btn btn-outline-white btn-sm">
          <i class="fa-solid fa-ticket"></i> View Boarding Pass
        </a>
      </div>
    </div>
  `;
}

function getStatusBadge(status) {
  const s = (status || '').toUpperCase();
  if (s === 'CONFIRMED' || s === 'PAID') {
    return `<span class="badge badge-success"><i class="fa-solid fa-check"></i> Confirmed</span>`;
  }
  if (s === 'CANCELLED') {
    return `<span class="badge badge-danger"><i class="fa-solid fa-xmark"></i> Cancelled</span>`;
  }
  if (s === 'COMPLETED') {
    return `<span class="badge badge-sky"><i class="fa-solid fa-flag-checkered"></i> Completed</span>`;
  }
  return `<span class="badge badge-warning">${status}</span>`;
}

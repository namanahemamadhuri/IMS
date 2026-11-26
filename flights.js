/**
 * FLIGHT RESERVATION SYSTEM - FLIGHT SEARCH & FILTERING
 * Connects to GET /api/flights with interactive filters & sorting
 */

let allFlights = [];
let filteredFlights = [];

document.addEventListener('DOMContentLoaded', () => {
  initSearchHeaderFromParams();
  loadFlights();
  setupFilterListeners();
  setupSortListener();
});

/**
 * Read query params from URL and populate the search summary bar
 */
function initSearchHeaderFromParams() {
  const from = getQueryParam('from') || 'JFK';
  const to = getQueryParam('to') || 'LHR';
  const depart = getQueryParam('depart') || 'Tomorrow';
  const passengers = getQueryParam('passengers') || '1';
  const cabin = getQueryParam('cabin') || 'Economy';

  const routeSummaryEl = document.getElementById('searchRouteSummary');
  const metaSummaryEl = document.getElementById('searchMetaSummary');

  if (routeSummaryEl) {
    routeSummaryEl.innerHTML = `
      <span>${from.toUpperCase()}</span>
      <i class="fa-solid fa-plane"></i>
      <span>${to.toUpperCase()}</span>
    `;
  }

  if (metaSummaryEl) {
    metaSummaryEl.textContent = `Date: ${depart} • ${passengers} Passenger(s) • ${cabin}`;
  }
}

/**
 * Fetch flights from backend API
 */
async function loadFlights() {
  const flightResultsContainer = document.getElementById('flightResultsList');
  if (!flightResultsContainer) return;

  // Show Loading Skeleton
  flightResultsContainer.innerHTML = `
    <div style="text-align:center; padding: 4rem 1rem;">
      <span class="spinner spinner-dark" style="width:40px; height:40px; border-width:3px; margin-bottom:1rem;"></span>
      <p style="color:var(--text-muted); font-weight:600;">Searching available flights worldwide...</p>
    </div>
  `;

  try {
    const fromParam = getQueryParam('from');
    const toParam = getQueryParam('to');
    let queryUrl = CONFIG.ENDPOINTS.FLIGHTS;
    if (fromParam || toParam) {
      const q = new URLSearchParams();
      if (fromParam) q.append('from', fromParam);
      if (toParam) q.append('to', toParam);
      queryUrl += `?${q.toString()}`;
    }

    const response = await apiFetch(queryUrl);
    const rawList = Normalizer.extractList(response);

    allFlights = rawList.map(Normalizer.normalizeFlight).filter(Boolean);

    // If query was specific, optionally filter client-side as well
    if (fromParam || toParam) {
      filteredFlights = allFlights.filter(f => {
        let match = true;
        if (fromParam && !f.from.toLowerCase().includes(fromParam.toLowerCase()) && !f.fromCity.toLowerCase().includes(fromParam.toLowerCase())) {
          match = false;
        }
        if (toParam && !f.to.toLowerCase().includes(toParam.toLowerCase()) && !f.toCity.toLowerCase().includes(toParam.toLowerCase())) {
          match = false;
        }
        return match;
      });
      // If no exact matches for specific search, fall back to showing all available flights with a notice
      if (filteredFlights.length === 0) {
        showToast(`No direct flights for ${fromParam || ''} to ${toParam || ''}. Showing all recommended schedules.`, 'info', 5000);
        filteredFlights = [...allFlights];
      }
    } else {
      filteredFlights = [...allFlights];
    }

    populateAirlineCheckboxes(allFlights);
    renderFlightCards(filteredFlights);

  } catch (err) {
    flightResultsContainer.innerHTML = `
      <div style="text-align:center; padding: 3rem; background:#ffffff; border-radius:12px; border:1px solid #fee2e2;">
        <i class="fa-solid fa-triangle-exclamation text-danger" style="font-size:2.5rem; margin-bottom:1rem;"></i>
        <h3 style="color:var(--primary-navy); margin-bottom:0.5rem;">Unable to load flights</h3>
        <p style="color:var(--text-muted); margin-bottom:1.5rem;">${err.message || 'Please check your connection or backend server.'}</p>
        <button class="btn btn-primary btn-sm" onclick="loadFlights()"><i class="fa-solid fa-rotate-right"></i> Try Again</button>
      </div>
    `;
  }
}

/**
 * Dynamically populate airline filter options
 */
function populateAirlineCheckboxes(flights) {
  const container = document.getElementById('airlineFilterContainer');
  if (!container) return;

  const airlines = [...new Set(flights.map(f => f.airline))];
  container.innerHTML = airlines.map(airline => `
    <label class="filter-checkbox">
      <input type="checkbox" name="airline" value="${airline}" checked>
      <span>${airline}</span>
    </label>
  `).join('');
}

/**
 * Render flight list cards
 */
function renderFlightCards(flights) {
  const container = document.getElementById('flightResultsList');
  const countEl = document.getElementById('resultsCount');

  if (countEl) {
    countEl.textContent = `${flights.length} flight${flights.length === 1 ? '' : 's'} available`;
  }

  if (!container) return;

  if (flights.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 4rem 2rem; background:#ffffff; border-radius:16px; border:1px solid var(--border-light);">
        <i class="fa-solid fa-plane-slash" style="font-size:3rem; color:var(--text-muted); margin-bottom:1rem;"></i>
        <h3 style="color:var(--primary-navy); margin-bottom:0.5rem;">No flights match your filters</h3>
        <p style="color:var(--text-muted); margin-bottom:1.5rem;">Try adjusting your price range, airlines, or stops criteria.</p>
        <button class="btn btn-secondary btn-sm" onclick="resetFilters()">Reset All Filters</button>
      </div>
    `;
    return;
  }

  container.innerHTML = flights.map(flight => `
    <div class="flight-card" data-id="${flight.id}">
      <div class="flight-card-main">
        <!-- Airline -->
        <div class="airline-info">
          <div class="airline-logo-box">
            <i class="fa-solid fa-plane-departure"></i>
          </div>
          <div>
            <div class="airline-name">${flight.airline}</div>
            <div class="flight-number">${flight.flightNumber} • ${flight.aircraft}</div>
          </div>
        </div>

        <!-- Schedule & Route -->
        <div class="flight-schedule">
          <div class="schedule-point">
            <div class="schedule-time">${flight.departureTime}</div>
            <div class="schedule-airport">${flight.from} (${flight.fromCity})</div>
          </div>

          <div class="flight-duration-path">
            <div class="duration-text">${flight.duration}</div>
            <div class="flight-line">
              <i class="fa-solid fa-plane"></i>
            </div>
            <div class="stop-label ${flight.stops > 0 ? 'has-stops' : ''}">
              ${flight.stops === 0 ? '<i class="fa-solid fa-check"></i> Non-Stop' : `${flight.stops} Stop`}
            </div>
          </div>

          <div class="schedule-point">
            <div class="schedule-time">${flight.arrivalTime}</div>
            <div class="schedule-airport">${flight.to} (${flight.toCity})</div>
          </div>
        </div>

        <!-- Fare & Book Action -->
        <div class="flight-fare-action">
          <div class="fare-amount">${formatCurrency(flight.price)}</div>
          <div class="fare-type">${flight.cabinClass} / passenger</div>
          <button class="btn btn-primary btn-block btn-sm" onclick="selectFlightAndProceed('${flight.id}')">
            Select Flight <i class="fa-solid fa-arrow-right"></i>
          </button>
          ${flight.availableSeats <= 5 ? `
            <div class="seats-warning"><i class="fa-solid fa-bolt"></i> Only ${flight.availableSeats} seats left!</div>
          ` : `
            <div style="font-size:0.75rem; color:#64748b; margin-top:0.35rem;">${flight.availableSeats} seats available</div>
          `}
        </div>
      </div>

      <!-- Footer Amenities & Details Toggle -->
      <div class="flight-card-footer">
        <div style="display:flex; align-items:center; gap:1.25rem;">
          ${(flight.amenities || []).map(a => `<span style="display:inline-flex; align-items:center; gap:0.35rem;"><i class="fa-solid fa-circle-check text-sky"></i> ${a}</span>`).join('')}
        </div>
        <button style="color:var(--primary-blue); font-weight:600;" onclick="toggleFlightDetails('${flight.id}')">
          Flight Details <i class="fa-solid fa-chevron-down" id="chevron-${flight.id}"></i>
        </button>
      </div>

      <!-- Collapsible Details Drawer -->
      <div class="flight-details-drawer" id="details-${flight.id}">
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:1rem; font-size:0.875rem;">
          <div>
            <strong>Aircraft:</strong> ${flight.aircraft}<br>
            <strong>Cabin:</strong> ${flight.cabinClass}<br>
            <strong>Standard Baggage:</strong> 1 Cabin (7kg) + 1 Checked (23kg)
          </div>
          <div>
            <strong>Terminal (Depart):</strong> Terminal 4, Gate B22<br>
            <strong>Terminal (Arrive):</strong> Terminal 2, Gate C10<br>
            <strong>Meal Service:</strong> Complimentary hot food & soft drinks
          </div>
          <div>
            <strong>Cancellation:</strong> Refundable up to 24h prior to departure<br>
            <strong>Flight Status:</strong> <span class="badge badge-success">On Schedule</span>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

/**
 * Handle Flight Selection and Redirect to Booking
 */
function selectFlightAndProceed(flightId) {
  const flight = allFlights.find(f => f.id === flightId);
  if (!flight) return;

  // Persist selected flight in localStorage
  localStorage.setItem(CONFIG.STORAGE_KEYS.SELECTED_FLIGHT, JSON.stringify(flight));

  const passengers = getQueryParam('passengers') || '1';
  const cabin = getQueryParam('cabin') || flight.cabinClass;

  window.location.href = `booking.html?flightId=${flight.id}&passengers=${passengers}&cabin=${encodeURIComponent(cabin)}`;
}

/**
 * Toggle flight details drawer
 */
function toggleFlightDetails(flightId) {
  const drawer = document.getElementById(`details-${flightId}`);
  const chevron = document.getElementById(`chevron-${flightId}`);
  if (!drawer) return;

  drawer.classList.toggle('show');
  if (chevron) {
    chevron.classList.toggle('fa-chevron-down');
    chevron.classList.toggle('fa-chevron-up');
  }
}

/**
 * Filter setup and real-time event listeners
 */
function setupFilterListeners() {
  const priceSlider = document.getElementById('priceRange');
  const priceDisplay = document.getElementById('priceRangeVal');
  const filterForm = document.getElementById('filterForm');

  if (priceSlider && priceDisplay) {
    priceSlider.addEventListener('input', (e) => {
      priceDisplay.textContent = formatCurrency(e.target.value);
      applyFilters();
    });
  }

  if (filterForm) {
    filterForm.addEventListener('change', applyFilters);
  }
}

/**
 * Apply filters to all loaded flights
 */
function applyFilters() {
  const maxPrice = Number(document.getElementById('priceRange')?.value || 2500);

  // Selected Airlines
  const selectedAirlines = Array.from(document.querySelectorAll('input[name="airline"]:checked')).map(el => el.value);

  // Selected Stops
  const selectedStops = Array.from(document.querySelectorAll('input[name="stops"]:checked')).map(el => el.value);

  filteredFlights = allFlights.filter(f => {
    // Price filter
    if (f.price > maxPrice) return false;

    // Airline filter
    if (selectedAirlines.length > 0 && !selectedAirlines.includes(f.airline)) return false;

    // Stops filter
    if (selectedStops.length > 0) {
      if (selectedStops.includes('direct') && f.stops === 0) return true;
      if (selectedStops.includes('1stop') && f.stops === 1) return true;
      if (selectedStops.includes('2stop') && f.stops >= 2) return true;
      return false;
    }

    return true;
  });

  renderFlightCards(filteredFlights);
}

/**
 * Setup Sort Dropdown
 */
function setupSortListener() {
  const sortSelect = document.getElementById('sortSelect');
  if (!sortSelect) return;

  sortSelect.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val === 'price-low') {
      filteredFlights.sort((a, b) => a.price - b.price);
    } else if (val === 'price-high') {
      filteredFlights.sort((a, b) => b.price - a.price);
    } else if (val === 'duration') {
      filteredFlights.sort((a, b) => parseInt(a.duration) - parseInt(b.duration));
    }
    renderFlightCards(filteredFlights);
  });
}

/**
 * Reset filters
 */
function resetFilters() {
  const filterForm = document.getElementById('filterForm');
  if (filterForm) filterForm.reset();

  const priceSlider = document.getElementById('priceRange');
  const priceDisplay = document.getElementById('priceRangeVal');
  if (priceSlider && priceDisplay) {
    priceSlider.value = 1500;
    priceDisplay.textContent = formatCurrency(1500);
  }

  // Check all checkboxes
  document.querySelectorAll('input[name="airline"]').forEach(cb => cb.checked = true);
  document.querySelectorAll('input[name="stops"]').forEach(cb => cb.checked = false);

  filteredFlights = [...allFlights];
  renderFlightCards(filteredFlights);
}

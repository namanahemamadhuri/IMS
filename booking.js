/**
 * FLIGHT RESERVATION SYSTEM - BOOKING & SEAT SELECTION
 * Handles Passenger Form, Airplane Seat Map, Total Calculation, and POST /api/bookings
 */

let currentFlight = null;
let passengerCount = 1;
let selectedSeats = []; // Array of seat codes, e.g. ['12A', '12B']
let activePassengerIndex = 0; // Currently selecting seat for passenger 0

const SEAT_ROWS = 10;
const SEAT_COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
const OCCUPIED_SEATS = ['01B', '02D', '04A', '05C', '06E', '08B', '09F'];

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  await loadFlightData();
  initPassengerForms();
  renderSeatMap();
  updateOrderSummary();
  setupBookingFormSubmission();
});

/**
 * Load flight details from API or cached storage
 */
async function loadFlightData() {
  const flightId = getQueryParam('flightId');
  passengerCount = parseInt(getQueryParam('passengers')) || 1;

  // Try reading from localStorage first
  const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.SELECTED_FLIGHT);
  if (stored) {
    try {
      currentFlight = JSON.parse(stored);
    } catch(e) {}
  }

  // If ID present and not loaded or different, fetch from API
  if (flightId && (!currentFlight || currentFlight.id !== flightId)) {
    try {
      const response = await apiFetch(CONFIG.ENDPOINTS.FLIGHT_BY_ID(flightId));
      const flightObj = Normalizer.extractObject(response);
      if (flightObj) {
        currentFlight = Normalizer.normalizeFlight(flightObj);
      }
    } catch (err) {
      console.warn('Could not fetch flight from API, using fallback or cached flight');
    }
  }

  if (!currentFlight) {
    showToast('No flight selected. Redirecting to flight search.', 'warning');
    setTimeout(() => { window.location.href = 'flights.html'; }, 1500);
    return;
  }

  renderFlightSummaryCard(currentFlight);
}

/**
 * Render selected flight overview banner
 */
function renderFlightSummaryCard(flight) {
  const container = document.getElementById('selectedFlightSummary');
  if (!container) return;

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
      <div style="display:flex; align-items:center; gap:1rem;">
        <div class="airline-logo-box" style="width:48px; height:48px; font-size:1.4rem;">
          <i class="fa-solid fa-plane"></i>
        </div>
        <div>
          <h3 style="font-size:1.2rem; color:var(--primary-navy);">${flight.airline}</h3>
          <div style="font-size:0.85rem; color:var(--text-muted);">${flight.flightNumber} • ${flight.aircraft} • ${flight.cabinClass}</div>
        </div>
      </div>

      <div style="display:flex; align-items:center; gap:1.5rem; text-align:center;">
        <div>
          <div style="font-weight:800; font-size:1.15rem; color:var(--primary-navy);">${flight.departureTime}</div>
          <div style="font-size:0.8rem; color:var(--text-muted);">${flight.from}</div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:0.75rem; color:var(--text-muted);">${flight.duration}</div>
          <i class="fa-solid fa-arrow-right text-sky" style="font-size:0.9rem;"></i>
        </div>
        <div>
          <div style="font-weight:800; font-size:1.15rem; color:var(--primary-navy);">${flight.arrivalTime}</div>
          <div style="font-size:0.8rem; color:var(--text-muted);">${flight.to}</div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Dynamically generate passenger input fields based on passenger count
 */
function initPassengerForms() {
  const container = document.getElementById('passengersContainer');
  if (!container) return;

  container.innerHTML = '';
  for (let i = 0; i < passengerCount; i++) {
    const isFirst = (i === 0);
    const card = document.createElement('div');
    card.className = 'passenger-card';
    card.innerHTML = `
      <div class="passenger-card-header">
        <h4 style="font-size:1.05rem; color:var(--primary-navy); display:flex; align-items:center; gap:0.5rem;">
          <i class="fa-solid fa-user text-sky"></i> Passenger ${i + 1} ${isFirst ? '(Primary Traveler)' : ''}
        </h4>
        <span class="badge badge-sky" id="passengerSeatBadge-${i}">Seat: Not Selected</span>
      </div>

      <div class="form-row">
        <div class="form-group" style="flex: 2;">
          <label>Full Legal Name <span class="text-danger">*</span></label>
          <input type="text" class="form-control" name="passengerName_${i}" placeholder="As shown on Passport / ID" required>
        </div>
        <div class="form-group" style="flex: 1;">
          <label>Age <span class="text-danger">*</span></label>
          <input type="number" class="form-control" name="passengerAge_${i}" min="1" max="110" placeholder="e.g. 28" required>
        </div>
        <div class="form-group" style="flex: 1;">
          <label>Gender <span class="text-danger">*</span></label>
          <select class="form-control" name="passengerGender_${i}" required>
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other / Non-binary</option>
          </select>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Passport / National ID Number</label>
          <input type="text" class="form-control" name="passengerId_${i}" placeholder="e.g. A92837102">
        </div>
        <div class="form-group">
          <label>Special Meal Request</label>
          <select class="form-control" name="passengerMeal_${i}">
            <option value="Standard">Standard Airline Meal</option>
            <option value="Vegetarian">Vegetarian (Asian / Lacto-Ovo)</option>
            <option value="Halal">Halal Certified</option>
            <option value="Gluten-Free">Gluten-Free</option>
            <option value="Diabetic">Diabetic Meal</option>
          </select>
        </div>
      </div>
    `;
    container.appendChild(card);
  }
}

/**
 * Render Interactive Airplane Fuselage Seat Map
 */
function renderSeatMap() {
  const container = document.getElementById('seatGridContainer');
  if (!container) return;

  container.innerHTML = '';

  for (let r = 1; r <= SEAT_ROWS; r++) {
    const rowNumStr = r < 10 ? `0${r}` : `${r}`;
    const rowEl = document.createElement('div');
    rowEl.className = 'seat-row';

    // Row number label left
    const rowLabelLeft = document.createElement('div');
    rowLabelLeft.className = 'seat-row-number';
    rowLabelLeft.textContent = rowNumStr;
    rowEl.appendChild(rowLabelLeft);

    // Left seats: A, B, C
    ['A', 'B', 'C'].forEach(col => {
      const seatCode = `${rowNumStr}${col}`;
      rowEl.appendChild(createSeatUnit(seatCode));
    });

    // Aisle Spacer
    const aisle = document.createElement('div');
    aisle.className = 'seat-aisle';
    rowEl.appendChild(aisle);

    // Right seats: D, E, F
    ['D', 'E', 'F'].forEach(col => {
      const seatCode = `${rowNumStr}${col}`;
      rowEl.appendChild(createSeatUnit(seatCode));
    });

    // Row number label right
    const rowLabelRight = document.createElement('div');
    rowLabelRight.className = 'seat-row-number';
    rowLabelRight.textContent = rowNumStr;
    rowEl.appendChild(rowLabelRight);

    container.appendChild(rowEl);
  }
}

function createSeatUnit(seatCode) {
  const seat = document.createElement('button');
  seat.type = 'button';
  seat.className = 'seat-unit';
  seat.textContent = seatCode;
  seat.setAttribute('data-seat', seatCode);

  if (OCCUPIED_SEATS.includes(seatCode)) {
    seat.classList.add('occupied');
    seat.title = `Seat ${seatCode} is already booked`;
    seat.disabled = true;
  } else {
    seat.title = `Select Seat ${seatCode}`;
    seat.addEventListener('click', () => handleSeatClick(seatCode, seat));
  }

  return seat;
}

/**
 * Seat Click Handler
 */
function handleSeatClick(seatCode, seatElement) {
  // If already selected by any passenger, toggle off
  const existingIndex = selectedSeats.indexOf(seatCode);
  if (existingIndex !== -1) {
    selectedSeats.splice(existingIndex, 1);
    seatElement.classList.remove('selected');
    updatePassengerSeatBadges();
    updateOrderSummary();
    return;
  }

  // If seats already selected equal passengerCount, replace current passenger's seat
  if (selectedSeats.length >= passengerCount) {
    const oldSeat = selectedSeats[activePassengerIndex];
    if (oldSeat) {
      const oldElement = document.querySelector(`.seat-unit[data-seat="${oldSeat}"]`);
      if (oldElement) oldElement.classList.remove('selected');
      selectedSeats[activePassengerIndex] = seatCode;
    } else {
      selectedSeats.push(seatCode);
    }
  } else {
    selectedSeats.push(seatCode);
  }

  seatElement.classList.add('selected');

  // Cycle active passenger selector
  activePassengerIndex = (activePassengerIndex + 1) % passengerCount;

  updatePassengerSeatBadges();
  updateOrderSummary();
}

/**
 * Update Seat Badges inside Passenger Cards
 */
function updatePassengerSeatBadges() {
  for (let i = 0; i < passengerCount; i++) {
    const badge = document.getElementById(`passengerSeatBadge-${i}`);
    if (badge) {
      const assigned = selectedSeats[i];
      if (assigned) {
        badge.className = 'badge badge-success';
        badge.innerHTML = `<i class="fa-solid fa-chair"></i> Seat: ${assigned}`;
      } else {
        badge.className = 'badge badge-sky';
        badge.innerHTML = 'Seat: Not Selected';
      }
    }
  }
}

/**
 * Update Live Order Summary and Total Calculation
 */
function updateOrderSummary() {
  if (!currentFlight) return;

  const baseFarePerPassenger = currentFlight.price;
  const subtotal = baseFarePerPassenger * passengerCount;
  const taxes = Math.round(subtotal * 0.12);
  const seatFees = selectedSeats.length * 15; // $15 reservation fee
  const grandTotal = subtotal + taxes + seatFees;

  document.getElementById('summaryBaseFare').textContent = `${formatCurrency(baseFarePerPassenger)} x ${passengerCount}`;
  document.getElementById('summaryBaseSubtotal').textContent = formatCurrency(subtotal);
  document.getElementById('summaryTaxes').textContent = formatCurrency(taxes);
  document.getElementById('summarySeatFee').textContent = formatCurrency(seatFees);
  document.getElementById('summaryGrandTotal').textContent = formatCurrency(grandTotal);

  // Store for payment page
  window.__calculatedTotal = grandTotal;
}

/**
 * Handle Booking Form Submission
 */
function setupBookingFormSubmission() {
  const form = document.getElementById('bookingForm');
  const submitBtn = document.getElementById('proceedToPaymentBtn');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Verify seat selections
    if (selectedSeats.length < passengerCount) {
      showToast(`Please select seats for all ${passengerCount} passenger(s) on the seat map.`, 'warning');
      document.querySelector('.seat-map-wrapper')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Collect passengers data
    const passengersData = [];
    for (let i = 0; i < passengerCount; i++) {
      const name = form[`passengerName_${i}`]?.value.trim();
      const age = parseInt(form[`passengerAge_${i}`]?.value);
      const gender = form[`passengerGender_${i}`]?.value;
      const idNum = form[`passengerId_${i}`]?.value.trim() || 'N/A';
      const meal = form[`passengerMeal_${i}`]?.value || 'Standard';

      if (!name || isNaN(age) || !gender) {
        showToast(`Please complete required fields for Passenger ${i + 1}.`, 'error');
        return;
      }

        passengersData.push({
          fullName: name,
          age,
          gender: gender.toLowerCase(),
          passportNumber: idNum,
          mealPreference: meal,
          seatNumber: selectedSeats[i] || '01A'
        });

    }

    setButtonLoading(submitBtn, true, 'Creating Reservation...');

    const grandTotal = window.__calculatedTotal || (currentFlight.price * passengerCount * 1.12);

    const bookingPayload = {
      flightId: currentFlight.id,
      flight: currentFlight,
      passengers: passengersData,
      totalAmount: grandTotal,
      travelDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      status: 'CONFIRMED'
    };

    try {
      const response = await apiFetch(CONFIG.ENDPOINTS.BOOKINGS, {
        method: 'POST',
        body: JSON.stringify(bookingPayload)
      });

      const savedBooking = Normalizer.extractObject(response) || bookingPayload;
      const bookingId = savedBooking.id || savedBooking._id || 'BK-' + Date.now();

      // Persist in localStorage for payment flow
      localStorage.setItem(CONFIG.STORAGE_KEYS.PENDING_BOOKING, JSON.stringify({
        ...bookingPayload,
        id: bookingId,
        bookingReference: savedBooking.bookingReference || ('SKW-' + Math.floor(10000 + Math.random() * 90000))
      }));

      showToast('Reservation created! Proceeding to payment...', 'success');
      setTimeout(() => {
        window.location.href = `payment.html?bookingId=${bookingId}&amount=${grandTotal}`;
      }, 1000);

    } catch (err) {
      showToast(err.message || 'Error saving booking. Please try again.', 'error');
      setButtonLoading(submitBtn, false, 'Continue to Payment <i class="fa-solid fa-arrow-right"></i>');
    }
  });
}

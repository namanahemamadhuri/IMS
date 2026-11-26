/**
 * FLIGHT RESERVATION SYSTEM - SIMULATED PAYMENT ENGINE
 * Handles payment methods, academic test card helpers, promo codes, and POST /api/payments
 */

let pendingBooking = null;
let currentTotal = 0;
let discountApplied = 0;

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;

  loadPendingBooking();
  setupPaymentMethodTabs();
  setupCardFormatting();
  setupDemoCardFiller();
  setupPromoCode();
  setupPaymentSubmission();
});

/**
 * Load booking data from pending storage or URL query
 */
function loadPendingBooking() {
  const bookingDataStr = localStorage.getItem(CONFIG.STORAGE_KEYS.PENDING_BOOKING);
  if (bookingDataStr) {
    try {
      pendingBooking = JSON.parse(bookingDataStr);
    } catch(e) {}
  }

  const queryAmount = Number(getQueryParam('amount'));
  currentTotal = queryAmount || (pendingBooking ? pendingBooking.totalAmount : 520);

  renderPaymentSummary();
}

/**
 * Render order review in payment page
 */
function renderPaymentSummary() {
  const flight = pendingBooking ? pendingBooking.flight : null;
  const passengers = pendingBooking ? pendingBooking.passengers : [];

  const summaryContainer = document.getElementById('paymentBookingReview');
  if (summaryContainer && flight) {
    summaryContainer.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; padding-bottom:1rem; border-bottom:1px solid var(--border-light);">
        <div>
          <h4 style="color:var(--primary-navy); font-size:1.1rem;">${flight.airline}</h4>
          <span style="font-size:0.85rem; color:var(--text-muted);">${flight.flightNumber} • ${flight.from} <i class="fa-solid fa-arrow-right text-sky"></i> ${flight.to}</span>
        </div>
        <span class="badge badge-navy">${flight.cabinClass}</span>
      </div>

      <div style="font-size:0.9rem; margin-bottom:1rem;">
        <strong>Traveler(s):</strong>
        <ul style="margin-top:0.35rem; padding-left:1.2rem; list-style:disc; color:var(--text-body);">
          ${passengers.map(p => `<li>${p.fullName || p.name || 'Passenger'} (Seat ${p.seatNumber || 'Assigned'})</li>`).join('')}

        </ul>
      </div>
    `;
  }

  updatePayButtonAmount();
}

/**
 * Update amount display on the pay button and summary
 */
function updatePayButtonAmount() {
  const finalAmount = Math.max(0, currentTotal - discountApplied);
  const payBtn = document.getElementById('payNowBtn');
  const totalDisplay = document.getElementById('paymentGrandTotal');
  const discountRow = document.getElementById('discountRow');

  if (payBtn) {
    payBtn.innerHTML = `<i class="fa-solid fa-lock"></i> Authorize & Pay ${formatCurrency(finalAmount)}`;
  }
  if (totalDisplay) {
    totalDisplay.textContent = formatCurrency(finalAmount);
  }
  if (discountRow) {
    if (discountApplied > 0) {
      discountRow.style.display = 'flex';
      document.getElementById('discountAmountDisplay').textContent = `-${formatCurrency(discountApplied)}`;
    } else {
      discountRow.style.display = 'none';
    }
  }
}

/**
 * Payment method tabs toggle
 */
function setupPaymentMethodTabs() {
  const tabBtns = document.querySelectorAll('.payment-tab-btn');
  const methodPanels = {
    card: document.getElementById('cardPaymentPanel'),
    netbanking: document.getElementById('netbankingPaymentPanel'),
    wallet: document.getElementById('walletPaymentPanel')
  };

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const method = btn.getAttribute('data-method');
      Object.keys(methodPanels).forEach(key => {
        if (methodPanels[key]) {
          methodPanels[key].style.display = (key === method) ? 'block' : 'none';
        }
      });
    });
  });
}

/**
 * Format credit card number and MM/YY with interactive live preview
 */
function setupCardFormatting() {
  const cardNumInput = document.getElementById('cardNumber');
  const cardHolderInput = document.getElementById('cardHolder');
  const cardExpiryInput = document.getElementById('cardExpiry');

  const previewNumber = document.getElementById('previewCardNumber');
  const previewHolder = document.getElementById('previewCardHolder');
  const previewExpiry = document.getElementById('previewCardExpiry');

  if (cardNumInput) {
    cardNumInput.addEventListener('input', (e) => {
      let val = e.target.value.replace(/\D/g, '').substring(0, 16);
      let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
      e.target.value = formatted;
      if (previewNumber) previewNumber.textContent = formatted || '•••• •••• •••• 4242';
    });
  }

  if (cardHolderInput) {
    cardHolderInput.addEventListener('input', (e) => {
      if (previewHolder) previewHolder.textContent = e.target.value.toUpperCase() || 'CAPTAIN TRAVELER';
    });
  }

  if (cardExpiryInput) {
    cardExpiryInput.addEventListener('input', (e) => {
      let val = e.target.value.replace(/\D/g, '').substring(0, 4);
      if (val.length >= 2) {
        val = val.substring(0, 2) + '/' + val.substring(2, 4);
      }
      e.target.value = val;
      if (previewExpiry) previewExpiry.textContent = val || '12/28';
    });
  }
}

/**
 * 1-Click Demo card filler for university project evaluation
 */
function setupDemoCardFiller() {
  const fillBtn = document.getElementById('fillDemoCardBtn');
  if (!fillBtn) return;

  fillBtn.addEventListener('click', () => {
    const cardNumInput = document.getElementById('cardNumber');
    const cardHolderInput = document.getElementById('cardHolder');
    const cardExpiryInput = document.getElementById('cardExpiry');
    const cardCvvInput = document.getElementById('cardCvv');

    if (cardNumInput) {
      cardNumInput.value = '4111 2222 3333 4444';
      cardNumInput.dispatchEvent(new Event('input'));
    }
    if (cardHolderInput) {
      cardHolderInput.value = 'ALEXANDER WRIGHT';
      cardHolderInput.dispatchEvent(new Event('input'));
    }
    if (cardExpiryInput) {
      cardExpiryInput.value = '12/28';
      cardExpiryInput.dispatchEvent(new Event('input'));
    }
    if (cardCvvInput) {
      cardCvvInput.value = '789';
    }

    showToast('Academic test card details loaded', 'info');
  });
}

/**
 * Promo code discount handler
 */
function setupPromoCode() {
  const promoBtn = document.getElementById('applyPromoBtn');
  const promoInput = document.getElementById('promoCodeInput');

  if (!promoBtn || !promoInput) return;

  promoBtn.addEventListener('click', () => {
    const code = promoInput.value.trim().toUpperCase();
    if (code === 'STUDENT10' || code === 'FLY2025' || code === 'UNIDEMO') {
      discountApplied = Math.round(currentTotal * 0.10); // 10% discount
      updatePayButtonAmount();
      showToast(`Promo "${code}" applied! You saved 10% (${formatCurrency(discountApplied)}).`, 'success');
      promoBtn.disabled = true;
      promoInput.disabled = true;
    } else {
      showToast('Invalid coupon code. Try: STUDENT10 or FLY2025', 'error');
    }
  });
}

/**
 * Handle Payment Form Submission
 */
function setupPaymentSubmission() {
  const form = document.getElementById('paymentForm');
  const payBtn = document.getElementById('payNowBtn');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const activeTab = document.querySelector('.payment-tab-btn.active')?.getAttribute('data-method') || 'card';

    // Basic Validation for card method
    if (activeTab === 'card') {
      const cardNum = document.getElementById('cardNumber')?.value.replace(/\s+/g, '');
      const expiry = document.getElementById('cardExpiry')?.value;
      const cvv = document.getElementById('cardCvv')?.value;

      if (!cardNum || cardNum.length < 15) {
        showToast('Please enter a valid 16-digit card number.', 'error');
        return;
      }
      if (!expiry || expiry.length < 5) {
        showToast('Please enter a valid expiry date (MM/YY).', 'error');
        return;
      }
      if (!cvv || cvv.length < 3) {
        showToast('Please enter a 3-digit CVV.', 'error');
        return;
      }
    }

    // Interactive Multi-stage Loading simulation
    payBtn.disabled = true;
    payBtn.innerHTML = `<span class="spinner"></span> <span>Contacting Banking Gateway...</span>`;

    const finalAmount = Math.max(0, currentTotal - discountApplied);
    const bookingId = (pendingBooking && pendingBooking.id) || getQueryParam('bookingId') || 'BK-' + Date.now();
    const paymentMethodMap = {
    card: 'card',
    netbanking: 'netbanking',
    wallet: 'upi'
};

    try {
      // Step 1: Simulated verification pause for realism
      await new Promise(r => setTimeout(r, 1200));
      payBtn.innerHTML = `<span class="spinner"></span> <span>Verifying Security Clearance...</span>`;

      // Step 2: Call POST /api/payments
       const response = await apiFetch(CONFIG.ENDPOINTS.PAYMENTS, {
        method: 'POST',
        body: JSON.stringify({
        bookingId: bookingId,
        amount: finalAmount,
        method: paymentMethodMap[activeTab] || 'card',
        status: 'COMPLETED'
       })
});


      const txnId = response.transactionId || ('TXN-' + Math.floor(10000000 + Math.random() * 90000000));
      const pnr = (pendingBooking && pendingBooking.bookingReference) || ('SKW-' + Math.floor(10000 + Math.random() * 90000));

      // Clear pending booking
      localStorage.removeItem(CONFIG.STORAGE_KEYS.PENDING_BOOKING);

      // Display Celebration Modal
      showPaymentSuccessModal({
        transactionId: txnId,
        pnr: pnr,
        amount: finalAmount
      });

    } catch (err) {
      showToast(err.message || 'Payment processing failed. Please try again.', 'error');
      payBtn.disabled = false;
      payBtn.innerHTML = `<i class="fa-solid fa-lock"></i> Pay ${formatCurrency(finalAmount)}`;
    }
  });
}

/**
 * Display Payment Success Celebration Modal
 */
function showPaymentSuccessModal({ transactionId, pnr, amount }) {
  const modal = document.getElementById('paymentSuccessModal');
  if (!modal) return;

  document.getElementById('successTxnId').textContent = transactionId;
  document.getElementById('successPnr').textContent = pnr;
  document.getElementById('successAmount').textContent = formatCurrency(amount);

  modal.classList.add('show');
}

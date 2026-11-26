/**
 * FLIGHT RESERVATION SYSTEM - COMMON UTILITIES
 * Toast alerts, session-aware navbar, date/currency formatters, modal handlers
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initMobileMenu();
  setupUserDropdown();
});

/**
 * Initialize and update navbar based on authentication state
 */
function initNavbar() {
  const authContainer = document.querySelector('.nav-auth');
  const user = getAuthUser();
  const token = getAuthToken();

  // Mark active nav link based on current path
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath === '' && href === 'index.html')) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  if (!authContainer) return;

  if (token && user) {
    const initials = getInitials(user.name || user.email);
    const isAdmin = (user.role && user.role.toLowerCase() === 'admin');

    authContainer.innerHTML = `
      <div class="user-profile-menu">
        <button class="user-avatar-btn" id="userMenuBtn" aria-label="User Menu">
          <div class="user-avatar-circle">${initials}</div>
          <span style="font-size:0.9rem; font-weight:600;">${user.name ? user.name.split(' ')[0] : 'Traveler'}</span>
          <i class="fa-solid fa-chevron-down" style="font-size:0.75rem;"></i>
        </button>
        <div class="user-dropdown" id="userDropdown">
          <div class="user-dropdown-header">
            <div class="name">${user.name || 'Flight Traveler'}</div>
            <div style="font-size:0.75rem; color:#64748b;">${user.email}</div>
            <span class="role-badge"><i class="fa-solid fa-${isAdmin ? 'shield-halved' : 'user'}"></i> ${isAdmin ? 'Admin' : 'Passenger'}</span>
          </div>
          <a href="dashboard.html" class="user-dropdown-item">
            <i class="fa-solid fa-gauge-high"></i> Dashboard
          </a>
          <a href="my-bookings.html" class="user-dropdown-item">
            <i class="fa-solid fa-ticket"></i> My Bookings
          </a>
          ${isAdmin ? `
            <a href="admin.html" class="user-dropdown-item" style="color:var(--primary-blue); font-weight:700;">
              <i class="fa-solid fa-screwdriver-wrench"></i> Admin Control
            </a>
          ` : ''}
          <div class="user-dropdown-divider"></div>
          <a href="#" class="user-dropdown-item text-danger" id="logoutActionBtn">
            <i class="fa-solid fa-right-from-bracket"></i> Logout
          </a>
        </div>
      </div>
    `;

    // Logout listener
    document.getElementById('logoutActionBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      logoutUser();
    });
  } else {
    // Logged out buttons
    authContainer.innerHTML = `
      <a href="login.html" class="btn btn-outline-white btn-sm">
        <i class="fa-solid fa-user"></i> Log In
      </a>
      <a href="register.html" class="btn btn-primary btn-sm">
        <i class="fa-solid fa-user-plus"></i> Register
      </a>
    `;
  }
}

/**
 * Handle user dropdown toggle
 */
function setupUserDropdown() {
  document.addEventListener('click', (e) => {
    const btn = document.getElementById('userMenuBtn');
    const dropdown = document.getElementById('userDropdown');
    if (!btn || !dropdown) return;

    if (btn.contains(e.target)) {
      dropdown.classList.toggle('show');
    } else if (!dropdown.contains(e.target)) {
      dropdown.classList.remove('show');
    }
  });
}

/**
 * Mobile drawer menu toggle
 */
function initMobileMenu() {
  const toggleBtn = document.querySelector('.mobile-menu-btn');
  const navMenu = document.querySelector('.nav-menu');
  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener('click', () => {
      navMenu.classList.toggle('open');
      const icon = toggleBtn.querySelector('i');
      if (icon) {
        icon.classList.toggle('fa-bars');
        icon.classList.toggle('fa-xmark');
      }
    });
  }
}

/**
 * Toast Notification System
 * type: 'success' | 'error' | 'warning' | 'info'
 */
function showToast(message, type = 'info', duration = 4000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    success: 'fa-circle-check text-success',
    error: 'fa-circle-exclamation text-danger',
    warning: 'fa-triangle-exclamation text-warning',
    info: 'fa-circle-info text-sky'
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${icons[type] || icons.info}" style="font-size:1.2rem; margin-top:2px;"></i>
    <div style="flex:1;">
      <div style="font-weight:600; font-size:0.875rem;">${message}</div>
    </div>
    <button style="color:#94a3b8; font-size:0.9rem;" onclick="this.parentElement.remove()">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

/**
 * Currency Formatter
 */
function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/**
 * Date Formatter
 */
function formatDate(dateString) {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch(e) {
    return dateString;
  }
}

/**
 * Extract Initials from string
 */
function getInitials(name) {
  if (!name) return 'FL';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

/**
 * Parse URL query parameters
 */
function getQueryParam(name) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(name);
}

/**
 * Authentication state helper utilities
 */
function getAuthToken() {
  return localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
}

function getAuthUser() {
  try {
    const userStr = localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_USER);
    return userStr ? JSON.parse(userStr) : null;
  } catch(e) {
    return null;
  }
}

function logoutUser() {
  localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
  localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_USER);
  showToast('You have been logged out.', 'info');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 600);
}

/**
 * Quick confirmation modal
 */
function showConfirmModal({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', onConfirm }) {
  let modal = document.getElementById('globalConfirmModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'globalConfirmModal';
    modal.className = 'modal-backdrop';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-content" style="max-width: 440px;">
      <div class="modal-header">
        <h4 class="modal-title">${title}</h4>
        <button class="modal-close-btn" onclick="document.getElementById('globalConfirmModal').classList.remove('show')">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div class="modal-body">
        <p style="color:var(--text-body); font-size:0.95rem;">${message}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary btn-sm" id="modalCancelBtn">${cancelText}</button>
        <button class="btn btn-danger btn-sm" id="modalConfirmBtn">${confirmText}</button>
      </div>
    </div>
  `;

  modal.classList.add('show');

  document.getElementById('modalCancelBtn').onclick = () => {
    modal.classList.remove('show');
  };

  document.getElementById('modalConfirmBtn').onclick = () => {
    modal.classList.remove('show');
    if (typeof onConfirm === 'function') onConfirm();
  };
}

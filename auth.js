/**
 * FLIGHT RESERVATION SYSTEM - AUTHENTICATION LOGIC
 * Manages Login, Register, Token Storage, and Route Guards
 */

document.addEventListener('DOMContentLoaded', () => {
  initLoginForm();
  initRegisterForm();
  initPasswordToggles();
});

/**
 * Handle Login Form
 */
function initLoginForm() {
  const loginForm = document.getElementById('loginForm');
  if (!loginForm) return;

  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const alertBox = document.getElementById('authAlert');

  // Demo auto-fill helpers for university evaluation
  document.getElementById('demoUserBtn')?.addEventListener('click', () => {
    emailInput.value = 'traveler@skywings.com';
    passwordInput.value = 'password123';
    showToast('Passenger demo credentials filled', 'info');
  });

  document.getElementById('demoAdminBtn')?.addEventListener('click', () => {
    emailInput.value = 'admin@skywings.com';
    passwordInput.value = 'admin123';
    showToast('Admin demo credentials filled', 'info');
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Client-side Validation
    if (!email || !password) {
      displayAlert(alertBox, 'Please enter both email and password.', 'error');
      return;
    }

    if (!validateEmail(email)) {
      displayAlert(alertBox, 'Please enter a valid email address.', 'error');
      return;
    }

    // Set Loading State
    setButtonLoading(submitBtn, true, 'Signing In...');
    clearAlert(alertBox);

    try {
      const response = await apiFetch(CONFIG.ENDPOINTS.LOGIN, {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      // Extract Token and User details
      const token = response.token || response.accessToken || (response.data && response.data.token);
      let user = response.user || (response.data && response.data.user);

      if (!user) {
        user = {
          name: email.split('@')[0],
          email: email,
          role: email.includes('admin') ? 'admin' : 'user'
        };
      }

      if (token) {
        localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN, token);
      }
      localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_USER, JSON.stringify(user));

      displayAlert(alertBox, 'Login successful! Redirecting...', 'success');
      showToast('Welcome back, ' + (user.name || 'Traveler') + '!', 'success');

      // Intelligent Redirection
      setTimeout(() => {
        const returnUrl = getQueryParam('returnUrl');
        if (returnUrl) {
          window.location.href = decodeURIComponent(returnUrl);
        } else if (user.role && user.role.toLowerCase() === 'admin') {
          window.location.href = 'admin.html';
        } else {
          window.location.href = 'dashboard.html';
        }
      }, 1000);

    } catch (err) {
      displayAlert(alertBox, err.message || 'Login failed. Please verify your credentials.', 'error');
      showToast(err.message || 'Login failed', 'error');
    } finally {
      setButtonLoading(submitBtn, false, 'Sign In');
    }
  });
}

/**
 * Handle Registration Form
 */
function initRegisterForm() {
  const registerForm = document.getElementById('registerForm');
  if (!registerForm) return;

  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const termsInput = document.getElementById('terms');
  const submitBtn = document.getElementById('registerSubmitBtn');
  const alertBox = document.getElementById('authAlert');

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    // Form Validations
    if (!name || !email || !phone || !password || !confirmPassword) {
      displayAlert(alertBox, 'Please complete all required fields.', 'error');
      return;
    }

    if (!validateEmail(email)) {
      displayAlert(alertBox, 'Please enter a valid email address.', 'error');
      return;
    }

    if (password.length < 6) {
      displayAlert(alertBox, 'Password must be at least 6 characters long.', 'error');
      return;
    }

    if (password !== confirmPassword) {
      displayAlert(alertBox, 'Passwords do not match. Please re-enter.', 'error');
      return;
    }

    if (termsInput && !termsInput.checked) {
      displayAlert(alertBox, 'You must agree to the Terms & Conditions.', 'warning');
      return;
    }

    setButtonLoading(submitBtn, true, 'Creating Account...');
    clearAlert(alertBox);

    try {
      const response = await apiFetch(CONFIG.ENDPOINTS.REGISTER, {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password })
      });

      displayAlert(alertBox, 'Account registered successfully! Redirecting to login...', 'success');
      showToast('Registration complete! Please sign in.', 'success');

      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1500);

    } catch (err) {
      displayAlert(alertBox, err.message || 'Registration failed. Please try again.', 'error');
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setButtonLoading(submitBtn, false, 'Create Account');
    }
  });
}

/**
 * Show / Hide password toggle behavior
 */
function initPasswordToggles() {
  document.querySelectorAll('.password-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;

      const icon = btn.querySelector('i');
      if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
      } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
      }
    });
  });
}

/**
 * Route Guard: Require logged in user
 */
function requireAuth() {
  const token = localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
  const user = localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_USER);
  if (!token && !user) {
    const currentUrl = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
    window.location.href = `login.html?returnUrl=${currentUrl}`;
    return false;
  }
  return true;
}

/**
 * Route Guard: Require Admin privileges
 */
function requireAdmin() {
  const user = getAuthUser();
  if (!user || !user.role || user.role.toLowerCase() !== 'admin') {
    alert('Access Restricted: This management portal requires Administrator privileges.');
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

/**
 * Form Helper Utilities
 */
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function displayAlert(el, message, type) {
  if (!el) return;
  el.className = `badge badge-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'warning'}`;
  el.style.display = 'block';
  el.style.width = '100%';
  el.style.padding = '0.75rem';
  el.style.marginBottom = '1.25rem';
  el.style.textAlign = 'center';
  el.textContent = message;
}

function clearAlert(el) {
  if (!el) return;
  el.style.display = 'none';
  el.textContent = '';
}

function setButtonLoading(btn, isLoading, text) {
  if (!btn) return;
  if (isLoading) {
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> <span>${text}</span>`;
  } else {
    btn.disabled = false;
    btn.innerHTML = text;
  }
}

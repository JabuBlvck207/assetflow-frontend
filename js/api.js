/**
 * AssetFlow API Wrapper with Role-Based Access Control
 */

const API_URL = "http://localhost:8000/api";
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

/**
 * Get stored JWT token
 */
function getToken() {
  return localStorage.getItem("token");
}

/**
 * Decode JWT and get user info (including role)
 */
function getCurrentUser() {
  const token = getToken();
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      id: payload.sub || payload.user_id,
      email: payload.email,
      name: payload.name || "User",
      role: payload.role || "staff",        // "admin", "manager", "staff"
      initials: (payload.name || "User").split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    };
  } catch (e) {
    return { name: "Demo User", role: "staff", initials: "DU" };
  }
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
  const user = getCurrentUser();
  if (!user) return false;

  try {
    const payload = JSON.parse(atob(getToken().split('.')[1]));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/**
 * Role-based permission checks
 */
const userPermissions = {
  canCreateAsset: () => ['admin', 'manager'].includes(getCurrentUser()?.role),
  canEditAsset: () => ['admin', 'manager'].includes(getCurrentUser()?.role),
  canDeleteAsset: () => getCurrentUser()?.role === 'admin',
  canViewAllAssets: () => true,
  isAdmin: () => getCurrentUser()?.role === 'admin'
};

/**
 * Show toast notification
 */
function showToast(message, type = 'info', title = '') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-content">
      ${title ? `<div class="toast-title">${title}</div>` : ''}
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close">✕</button>
  `;

  container.appendChild(toast);

  setTimeout(() => toast.remove(), 5000);
  toast.querySelector('.toast-close').onclick = () => toast.remove();
}

/**
 * Main API request function
 */
async function request(endpoint, method = "GET", data = null, retries = MAX_RETRIES) {
  const token = getToken();
  const options = {
    method,
    headers: { "Content-Type": "application/json" }
  };

  if (token) {
    options.headers["Authorization"] = `Bearer ${token}`;
  }

  if (data) {
    options.body = JSON.stringify(data);
  }

  try {
    const res = await fetch(API_URL + endpoint, options);

    if (res.status === 401) {
      localStorage.removeItem("token");
      showToast("Session expired. Please sign in again.", "error");
      window.location.href = "index.html";
      return null;
    }

    if (res.status === 403) {
      showToast("You don't have permission to perform this action.", "error");
      return null;
    }

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.detail || `Error ${res.status}`);
    }

    return result;

  } catch (error) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, RETRY_DELAY));
      return request(endpoint, method, data, retries - 1);
    }

    showToast(error.message || "Request failed", "error");
    throw error;
  }
}

// Public API
const api = {
  get: (endpoint) => request(endpoint, "GET"),
  post: (endpoint, data) => request(endpoint, "POST", data),
  put: (endpoint, data) => request(endpoint, "PUT", data),
  delete: (endpoint) => request(endpoint, "DELETE"),
  // Expose user info and permissions
  getCurrentUser,
  isAuthenticated,
  permissions: userPermissions
};
/**
 * AssetFlow Dashboard Module
 * Loads and displays dashboard data
 */

async function loadDashboard() {
  // Check auth
  if (!isAuthenticated()) {
    window.location.href = 'index.html';
    return;
  }

  try {
    // Fetch dashboard stats
    const stats = await api.get('/dashboard/stats');

    // Update stat cards with animation
    animateValue('totalAssets', stats.total_assets || 0);
    animateValue('inUse', stats.in_use || 0);
    animateValue('available', stats.available || 0);
    animateValue('overdue', stats.overdue || 0);

    // Update asset count badge
    const assetCount = document.getElementById('assetCount');
    if (assetCount) assetCount.textContent = stats.total_assets || 0;

    // Load recent activity
    await loadRecentActivity();

  } catch (error) {
    console.error('Dashboard load failed:', error);
    // Show demo data if API fails
    showDemoData();
  }
}

/**
 * Animate number counting
 */
function animateValue(id, end) {
  const el = document.getElementById(id);
  if (!el) return;

  const duration = 1000;
  const start = 0;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Easing function
    const easeOutQuart = 1 - Math.pow(1 - progress, 4);
    const current = Math.floor(start + (end - start) * easeOutQuart);

    el.textContent = current.toLocaleString();

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

/**
 * Load recent activity feed
 */
async function loadRecentActivity() {
  const container = document.getElementById('recentActivity');
  if (!container) return;

  try {
    const activities = await api.get('/dashboard/activity');

    if (!activities || activities.length === 0) {
      container.innerHTML = '<p class="activity-empty">No recent activity</p>';
      return;
    }

    container.innerHTML = activities.map(activity => createActivityItem(activity)).join('');

  } catch {
    // Show demo activities
    const demoActivities = [
      { user: 'Sarah Chen', action: 'assigned', target: 'MacBook Pro M3', time: '2 minutes ago', type: 'assignment' },
      { user: 'Mike Johnson', action: 'returned', target: 'Dell Monitor 27"', time: '1 hour ago', type: 'return' },
      { user: 'Emily Davis', action: 'added', target: 'iPhone 15 Pro', time: '3 hours ago', type: 'create' },
      { user: 'Alex Wilson', action: 'updated status of', target: 'HP Laptop', time: '5 hours ago', type: 'update' },
      { user: 'System', action: 'scheduled maintenance for', target: 'Server Rack A', time: '1 day ago', type: 'maintenance' },
    ];

    container.innerHTML = demoActivities.map(activity => createActivityItem(activity)).join('');
  }
}

function createActivityItem(activity) {
  const initials = activity.user.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const actionColors = {
    assignment: 'var(--color-primary)',
    return: 'var(--color-success)',
    create: 'var(--color-purple)',
    update: 'var(--color-warning)',
    maintenance: 'var(--color-danger)'
  };

  return `
    <article class="activity-item">
      <div class="activity-avatar" style="background: ${actionColors[activity.type] || 'var(--color-primary)'}20; color: ${actionColors[activity.type] || 'var(--color-primary)'};">
        ${initials}
      </div>
      <div class="activity-content">
        <p><strong>${activity.user}</strong> ${activity.action} <strong>${activity.target}</strong></p>
        <time class="activity-time" datetime="${activity.time}">${activity.time}</time>
      </div>
    </article>
  `;
}

/**
 * Show demo data when API is unavailable
 */
function showDemoData() {
  animateValue('totalAssets', 248);
  animateValue('inUse', 186);
  animateValue('available', 52);
  animateValue('overdue', 10);

  const assetCount = document.getElementById('assetCount');
  if (assetCount) assetCount.textContent = '248';

  loadRecentActivity();
}

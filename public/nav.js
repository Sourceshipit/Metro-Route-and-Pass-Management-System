// ============================================================
// Metro Route & Pass Management System — Top Navigation Bar
// Glassmorphic navbar with hover dropdown submenus
// ============================================================

const NAV_CONFIG = {
  commuter: [
    { label: 'Dashboard', icon: '📊', href: 'index.html' },
    {
      label: 'My Metro', icon: '🚇', children: [
        { label: 'Buy Pass', icon: '🎫', href: 'buy-pass.html', desc: 'Purchase a new metro pass' },
        { label: 'My Passes', icon: '💳', href: 'my-passes.html', desc: 'View & manage your passes' },
        { label: 'Trip Planner', icon: '🗺️', href: 'trip-planner.html', desc: 'Plan your metro journey' },
        { label: 'Journey History', icon: '📜', href: 'journey-history.html', desc: 'View past trips & fares' }
      ]
    }
  ],
  admin: [
    { label: 'Dashboard', icon: '📊', href: 'index.html' },
    {
      label: 'Management', icon: '⚙️', children: [
        { label: 'Stations', icon: '🚉', href: 'manage-stations.html', desc: 'Add & edit metro stations' },
        { label: 'Routes', icon: '🛤️', href: 'manage-routes.html', desc: 'Configure metro routes' },
        { label: 'Pass Types', icon: '🏷️', href: 'manage-pass-types.html', desc: 'Manage pass categories' },
        { label: 'Fares', icon: '💰', href: 'manage-fares.html', desc: 'Set station-to-station fares' },
        { label: 'Users', icon: '👥', href: 'manage-users.html', desc: 'User account management' }
      ]
    },
    {
      label: 'Reports', icon: '📈', children: [
        { label: 'Analytics', icon: '📈', href: 'admin-analytics.html', desc: 'Revenue & ridership insights' },
        { label: 'Validation Logs', icon: '🔍', href: 'validation-logs.html', desc: 'Pass scan audit trail' }
      ]
    }
  ]
};

function getCurrentPage() {
  const path = window.location.pathname;
  return path.substring(path.lastIndexOf('/') + 1) || 'index.html';
}

function getRole() {
  return localStorage.getItem('metro_role') || 'commuter';
}

function setRole(role) {
  localStorage.setItem('metro_role', role);
  renderTopNav();
}

function getTheme() {
  return localStorage.getItem('metro_theme') || 'dark';
}

function toggleTheme() {
  const current = getTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem('metro_theme', next);
  document.documentElement.setAttribute('data-theme', next);
  // Update the theme toggle icon
  const icon = document.getElementById('themeIcon');
  if (icon) icon.textContent = next === 'dark' ? '🌙' : '☀️';
}

function isActive(item) {
  const currentPage = getCurrentPage();
  if (item.href && currentPage === item.href) return true;
  if (item.children) return item.children.some(c => currentPage === c.href);
  return false;
}

function renderTopNav() {
  const role = getRole();
  const navItems = NAV_CONFIG[role] || NAV_CONFIG.commuter;
  const currentPage = getCurrentPage();
  const nav = document.getElementById('topnav');
  if (!nav) return;

  nav.innerHTML = `
    <div class="nav-container">
      <!-- Brand -->
      <a href="index.html" class="nav-brand">
        <div class="brand-icon-mini">🚇</div>
        <div class="brand-text">
          <span class="brand-title">Pune Metro</span>
          <span class="brand-sub">Route & Pass Mgmt</span>
        </div>
      </a>

      <!-- Mobile Toggle -->
      <button class="mobile-toggle" id="mobileToggle" onclick="toggleMobileMenu()">
        <span></span><span></span><span></span>
      </button>

      <!-- Nav Items -->
      <div class="nav-menu" id="navMenu">
        <ul class="nav-items">
          ${navItems.map(item => {
            if (item.children) {
              const isParentActive = item.children.some(c => currentPage === c.href);
              return `
                <li class="nav-item has-dropdown ${isParentActive ? 'active' : ''}">
                  <button class="nav-link dropdown-trigger">
                    <span class="nav-icon">${item.icon}</span>
                    ${item.label}
                    <svg class="dropdown-arrow" width="10" height="6" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>
                  </button>
                  <div class="dropdown-menu">
                    <div class="dropdown-inner">
                      ${item.children.map(child => `
                        <a href="${child.href}" class="dropdown-item ${currentPage === child.href ? 'active' : ''}">
                          <span class="dropdown-item-icon">${child.icon}</span>
                          <div class="dropdown-item-content">
                            <span class="dropdown-item-label">${child.label}</span>
                            <span class="dropdown-item-desc">${child.desc || ''}</span>
                          </div>
                        </a>
                      `).join('')}
                    </div>
                  </div>
                </li>
              `;
            } else {
              return `
                <li class="nav-item ${currentPage === item.href ? 'active' : ''}">
                  <a href="${item.href}" class="nav-link">
                    <span class="nav-icon">${item.icon}</span>
                    ${item.label}
                  </a>
                </li>
              `;
            }
          }).join('')}
        </ul>

        <!-- Right Side Controls -->
        <div class="nav-controls">
          <div class="role-switcher">
            <button class="role-chip ${role === 'commuter' ? 'active' : ''}" onclick="setRole('commuter')">
              🧑 Commuter
            </button>
            <button class="role-chip ${role === 'admin' ? 'active' : ''}" onclick="setRole('admin')">
              ⚙️ Admin
            </button>
          </div>
          <button class="theme-toggle" onclick="toggleTheme()" title="Toggle theme">
            <span id="themeIcon">${getTheme() === 'dark' ? '🌙' : '☀️'}</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ── Mobile menu ──
function toggleMobileMenu() {
  const menu = document.getElementById('navMenu');
  const toggle = document.getElementById('mobileToggle');
  if (menu) menu.classList.toggle('open');
  if (toggle) toggle.classList.toggle('open');
}

// ── Toast notification system ──
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.innerHTML = `<span>${icons[type] || ''}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ── CSV Export helper ──
function exportTableCSV(tableId, filename) {
  const table = document.getElementById(tableId);
  if (!table) return;
  const rows = table.querySelectorAll('tr');
  let csv = [];
  rows.forEach(row => {
    const cols = row.querySelectorAll('th, td');
    const rowData = [];
    cols.forEach(col => {
      if (col.classList.contains('no-export')) return;
      let text = col.innerText.replace(/"/g, '""');
      if (text.includes(',') || text.includes('\n')) text = `"${text}"`;
      rowData.push(text);
    });
    csv.push(rowData.join(','));
  });
  const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
}

// ── Modal helpers ──
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('active');
}
function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('active');
}

// ── Initialize on page load ──
document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme (default to dark for best Three.js visuals)
  document.documentElement.setAttribute('data-theme', getTheme());

  // Render top navigation
  renderTopNav();

  // Close dropdowns when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.has-dropdown')) {
      document.querySelectorAll('.has-dropdown').forEach(el => el.classList.remove('open'));
    }
  });

  // Add scroll-reveal class to main content children
  const revealElements = document.querySelectorAll('.main-content > .card, .main-content > .stats-grid, .main-content > .grid-2, .main-content > .grid-3, .main-content > .grid-4');
  revealElements.forEach((el, i) => {
    el.classList.add('scroll-reveal');
    el.style.transitionDelay = `${i * 0.08}s`;
  });

  // Initialize IntersectionObserver for scroll-reveals
  if (revealElements.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    revealElements.forEach(el => observer.observe(el));
  }
});

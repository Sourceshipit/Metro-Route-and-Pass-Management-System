// ============================================================
// Metro Route & Pass Management System — Dynamic Navigation
// ============================================================

const NAV_CONFIG = {
    commuter: [
        {
            section: 'Overview', items: [
                { label: 'Dashboard', icon: '📊', href: 'index.html' }
            ]
        },
        {
            section: 'My Metro', items: [
                { label: 'Buy Pass', icon: '🎫', href: 'buy-pass.html' },
                { label: 'My Passes', icon: '💳', href: 'my-passes.html' },
                { label: 'Trip Planner', icon: '🗺️', href: 'trip-planner.html' },
                { label: 'Journey History', icon: '📜', href: 'journey-history.html' }
            ]
        }
    ],
    admin: [
        {
            section: 'Overview', items: [
                { label: 'Dashboard', icon: '📊', href: 'index.html' }
            ]
        },
        {
            section: 'Management', items: [
                { label: 'Stations', icon: '🚉', href: 'manage-stations.html' },
                { label: 'Routes', icon: '🛤️', href: 'manage-routes.html' },
                { label: 'Pass Types', icon: '🏷️', href: 'manage-pass-types.html' },
                { label: 'Fares', icon: '💰', href: 'manage-fares.html' },
                { label: 'Users', icon: '👥', href: 'manage-users.html' }
            ]
        },
        {
            section: 'Reports', items: [
                { label: 'Analytics', icon: '📈', href: 'admin-analytics.html' },
                { label: 'Validation Logs', icon: '🔍', href: 'validation-logs.html' }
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
    renderSidebar();
}

function getTheme() {
    return localStorage.getItem('metro_theme') || 'light';
}

function toggleTheme() {
    const current = getTheme();
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem('metro_theme', next);
    document.documentElement.setAttribute('data-theme', next);
}

function renderSidebar() {
    const role = getRole();
    const currentPage = getCurrentPage();
    const navSections = NAV_CONFIG[role] || NAV_CONFIG.commuter;

    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    sidebar.innerHTML = `
    <div class="sidebar-brand">
      <div class="brand-icon">🚇</div>
      <h2>Pune Metro</h2>
      <p>Route & Pass Management</p>
    </div>

    <div class="role-switcher">
      <button class="role-btn ${role === 'commuter' ? 'active' : ''}"
              onclick="setRole('commuter')">
        🧑 Commuter
      </button>
      <button class="role-btn ${role === 'admin' ? 'active' : ''}"
              onclick="setRole('admin')">
        ⚙️ Admin
      </button>
    </div>

    <nav class="sidebar-nav">
      ${navSections.map(sec => `
        <div class="nav-section">
          <div class="nav-section-title">${sec.section}</div>
          ${sec.items.map(item => `
            <a class="nav-link ${currentPage === item.href ? 'active' : ''}"
               href="${item.href}">
              <span class="nav-icon">${item.icon}</span>
              ${item.label}
            </a>
          `).join('')}
        </div>
      `).join('')}
    </nav>

    <div class="sidebar-footer">
      <div class="dark-toggle" onclick="toggleTheme()">
        <span>${getTheme() === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}</span>
        <div class="toggle-switch"></div>
      </div>
    </div>
  `;
}

// ============================================================
// Toast notification system
// ============================================================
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

// ============================================================
// CSV Export helper
// ============================================================
function exportTableCSV(tableId, filename) {
    const table = document.getElementById(tableId);
    if (!table) return;
    const rows = table.querySelectorAll('tr');
    let csv = [];
    rows.forEach(row => {
        const cols = row.querySelectorAll('th, td');
        const rowData = [];
        cols.forEach(col => {
            // Skip action columns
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

// ============================================================
// Modal helpers
// ============================================================
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('active');
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('active');
}

// ============================================================
// Mobile sidebar toggle
// ============================================================
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.toggle('open');
}

// ============================================================
// Initialize on page load
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    // Apply saved theme
    document.documentElement.setAttribute('data-theme', getTheme());

    // Render sidebar
    renderSidebar();

    // Add mobile menu button if not exists
    if (window.innerWidth <= 768) {
        const btn = document.createElement('button');
        btn.className = 'btn btn-primary';
        btn.style.cssText = 'position:fixed;top:12px;left:12px;z-index:200;padding:8px 12px;font-size:1.2rem;';
        btn.textContent = '☰';
        btn.onclick = toggleSidebar;
        document.body.appendChild(btn);
    }
});

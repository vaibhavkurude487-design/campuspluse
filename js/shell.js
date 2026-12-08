(function (global) {
  const Store = global.CampusPulseStore;

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const label = document.getElementById('themeToggleLabel');
    const icon = document.getElementById('themeToggleIcon');
    if (label) label.textContent = isDark ? 'Light mode' : 'Dark mode';
    if (icon) icon.textContent = isDark ? 'light_mode' : 'dark_mode';
  }

  function initTheme() {
    const saved = Store.safeGet(Store.KEYS.THEME, 'light');
    applyTheme(saved);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
        Store.safeSet(Store.KEYS.THEME, next);
        applyTheme(next);
        document.dispatchEvent(new CustomEvent('cp:theme-changed', { detail: { theme: next } }));
      });
    }
  }

  function renderProfileDisplay() {
    const profile = Store.safeGet(Store.KEYS.PROFILE, Store.DEFAULTS.profile);
    const nameEl = document.getElementById('sidebarStudentName');
    const metaEl = document.getElementById('sidebarStudentMeta');
    const avatarEl = document.getElementById('profileAvatar');
    const subtitleEl = document.getElementById('welcomeSubtitle');

    if (nameEl) nameEl.textContent = profile.name;
    if (metaEl) metaEl.textContent = profile.department + ' · ' + profile.year;
    if (avatarEl) avatarEl.textContent = Store.initials(profile.name);
    if (subtitleEl) {
      subtitleEl.textContent = 'Welcome back, ' + profile.name + ' · ' + profile.department + ' (' + profile.year + ')';
    }
  }

  function showToast(message) {
    let container = document.getElementById('cpToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'cpToastContainer';
      container.className = 'fixed bottom-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'cp-toast pointer-events-auto flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shadow-sm font-body text-body-sm opacity-0 translate-y-2';
    toast.innerHTML = '<span class="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">check_circle</span><span></span>';
    toast.querySelector('span:last-child').textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.remove('opacity-0', 'translate-y-2');
    });

    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 220);
    }, 2400);
  }

  function initDrawer() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('mobileBackdrop');
    const openBtn = document.getElementById('mobileMenuBtn');
    const closeBtn = document.getElementById('closeMobileMenuBtn');
    if (!sidebar || !backdrop || !openBtn || !closeBtn) return;

    function openDrawer() {
      sidebar.classList.remove('hidden');
      sidebar.classList.add('flex');
      backdrop.classList.remove('hidden');
      closeBtn.focus();
    }

    function closeDrawer() {
      sidebar.classList.add('hidden');
      sidebar.classList.remove('flex');
      backdrop.classList.add('hidden');
    }

    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);

    // Close drawer when clicking in-page jump links on mobile
    sidebar.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth < 1024) closeDrawer();
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !backdrop.classList.contains('hidden')) {
        closeDrawer();
      }
    });
  }

  function initProfileModal() {
    const modal = document.getElementById('profileModal');
    const openBtn = document.getElementById('openProfileModalBtn');
    if (!modal || !openBtn) return;

    const closeBtn = document.getElementById('closeProfileModalBtn');
    const cancelBtn = document.getElementById('cancelProfileBtn');
    const form = document.getElementById('profileForm');
    const resetBtn = document.getElementById('resetDemoDataBtn');

    function closeModal() {
      modal.classList.add('hidden');
    }

    openBtn.addEventListener('click', () => {
      const profile = Store.safeGet(Store.KEYS.PROFILE, Store.DEFAULTS.profile);
      document.getElementById('profileNameInput').value = profile.name;
      document.getElementById('profileDeptInput').value = profile.department;
      document.getElementById('profileYearInput').value = profile.year;
      document.getElementById('profileErrorMsg').classList.add('hidden');
      modal.classList.remove('hidden');
      document.getElementById('profileNameInput').focus();
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', e => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
    });

    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('profileNameInput').value.trim();
        const department = document.getElementById('profileDeptInput').value.trim();
        const year = document.getElementById('profileYearInput').value.trim();
        const err = document.getElementById('profileErrorMsg');
        if (!name || !department || !year) {
          err.textContent = 'All profile fields are required.';
          err.classList.remove('hidden');
          return;
        }
        err.classList.add('hidden');
        Store.safeSet(Store.KEYS.PROFILE, { name, department, year });
        renderProfileDisplay();
        closeModal();
        showToast('Student profile saved');
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        Store.resetAllData();
        closeModal();
        window.location.reload();
      });
    }

    if (form && !document.getElementById('cpBackupBar')) {
      const backupBar = document.createElement('div');
      backupBar.id = 'cpBackupBar';
      backupBar.className = 'flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant';
      backupBar.innerHTML = `
        <span class="font-body text-label-sm text-light-on-surface-variant">Data backup</span>
        <div class="flex items-center gap-gutter-xs">
          <button id="cpExportDataBtn" type="button" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-body text-label-sm">Export JSON</button>
          <label class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-body text-label-sm cursor-pointer">
            Import JSON
            <input id="cpImportDataInput" type="file" accept="application/json,.json" class="sr-only">
          </label>
        </div>
      `;
      const actionRow = resetBtn ? resetBtn.closest('.border-t') : null;
      if (actionRow) {
        form.insertBefore(backupBar, actionRow);
      } else {
        form.appendChild(backupBar);
      }

      document.getElementById('cpExportDataBtn').addEventListener('click', () => {
        const payload = Store.exportAllData();
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'campuspulse-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Backup JSON exported');
      });

      document.getElementById('cpImportDataInput').addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || '{}'));
            if (!Store.importAllData(parsed)) {
              showToast('Invalid backup file');
              return;
            }
            closeModal();
            window.location.reload();
          } catch (err) {
            showToast('Could not read JSON backup');
          }
        };
        reader.readAsText(file);
        e.target.value = '';
      });
    }
  }

  function init() {
    initTheme();
    renderProfileDisplay();
    initDrawer();
    initProfileModal();
  }

  global.CampusPulseShell = {
    init,
    applyTheme,
    renderProfileDisplay,
    showToast
  };
})(window);

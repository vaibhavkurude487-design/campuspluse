(function () {
  const Store = window.CampusPulseStore;
  const Shell = window.CampusPulseShell;

  Shell.init();

  let subjects = Store.safeGet(Store.KEYS.SUBJECTS, Store.DEFAULTS.subjects);
  let targetPct = Store.safeGet(Store.KEYS.ATT_TARGET, Store.DEFAULTS.attTarget);
  let activeFilter = 'all';
  let undoStack = [];

  const targetSelect = document.getElementById('attTargetSelect');
  if (targetSelect) {
    targetSelect.value = String(targetPct);
    targetSelect.addEventListener('change', () => {
      targetPct = parseInt(targetSelect.value, 10) || 75;
      Store.safeSet(Store.KEYS.ATT_TARGET, targetPct);
      renderAll();
      Shell.showToast('Target updated to ' + targetPct + '%');
    });
  }

  function pushUndo() {
    undoStack.push(JSON.parse(JSON.stringify(subjects)));
    if (undoStack.length > 20) undoStack.shift();
    updateUndoBtn();
  }

  function updateUndoBtn() {
    const btn = document.getElementById('undoAttBtn');
    if (!btn) return;
    btn.classList.toggle('hidden', undoStack.length === 0);
  }

  const undoBtn = document.getElementById('undoAttBtn');
  if (undoBtn) {
    undoBtn.addEventListener('click', () => {
      if (undoStack.length === 0) return;
      subjects = undoStack.pop();
      Store.safeSet(Store.KEYS.SUBJECTS, subjects);
      updateUndoBtn();
      renderAll();
      Shell.showToast('Last change undone');
    });
  }

  function syncTargetLabels() {
    const sub = document.getElementById('attSubtitle');
    const riskL = document.getElementById('atRiskLabel');
    const riskF = document.getElementById('atRiskTargetFoot');
    const safeL = document.getElementById('safeLabel');
    const chartSub = document.getElementById('chartSubtitle');
    const legSafe = document.getElementById('legendSafe');
    const legRisk = document.getElementById('legendRisk');
    if (sub) sub.textContent = targetPct + '% Minimum Requirement Monitor · Live Calculator';
    if (riskL) riskL.textContent = 'Subjects at risk (< ' + targetPct + '%)';
    if (riskF) riskF.textContent = targetPct + '% threshold required';
    if (safeL) safeL.textContent = 'Safe subjects (≥ ' + targetPct + '%)';
    if (chartSub) chartSub.textContent = 'Visual comparison against the ' + targetPct + '% minimum requirement (vertical marker at ' + targetPct + '%).';
    if (legSafe) legSafe.innerHTML = '<span class="w-3 h-3 rounded-full bg-success inline-block"></span>≥ ' + targetPct + '% Safe';
    if (legRisk) legRisk.innerHTML = '<span class="w-3 h-3 rounded-full bg-light-error inline-block"></span>&lt; ' + targetPct + '% Shortage';
  }

  function renderSimulator() {
    const sel = document.getElementById('simSubjectSelect');
    const resText = document.getElementById('simResultText');
    if (!sel || !resText) return;
    const prev = sel.value;
    sel.innerHTML = '';
    if (subjects.length === 0) {
      resText.textContent = 'Add a subject first';
      return;
    }
    subjects.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.name;
      sel.appendChild(opt);
    });
    if (subjects.some(s => s.id === prev)) sel.value = prev;

    const targetSubj = subjects.find(s => s.id === sel.value) || subjects[0];
    const addAtt = Math.max(0, parseInt(document.getElementById('simAttendInput').value, 10) || 0);
    const addMiss = Math.max(0, parseInt(document.getElementById('simMissInput').value, 10) || 0);
    const newAtt = (Number(targetSubj.attended) || 0) + addAtt;
    const newTot = (Number(targetSubj.total) || 0) + addAtt + addMiss;
    const pct = newTot > 0 ? (newAtt / newTot) * 100 : 100;
    const curPct = targetSubj.total > 0 ? (targetSubj.attended / targetSubj.total) * 100 : 100;
    const delta = pct - curPct;
    const sign = delta >= 0 ? '+' : '';
    resText.className = 'font-mono text-title-md tabular-nums ' + (pct < targetPct ? 'text-light-error' : 'text-success');
    resText.textContent = pct.toFixed(1) + '% (' + newAtt + '/' + newTot + ' · ' + sign + delta.toFixed(1) + '%)';
  }

  function renderAll() {
    syncTargetLabels();
    const summary = Store.calcAttendanceSummary(subjects, targetPct);

    document.getElementById('overallPct').textContent = summary.overallPct.toFixed(1) + '%';
    document.getElementById('overallCounts').textContent = summary.attendedSum + ' / ' + summary.totalSum + ' lectures';
    const overallBar = document.getElementById('overallBar');
    overallBar.style.width = Math.min(100, Math.round(summary.overallPct)) + '%';
    overallBar.className = 'h-2 rounded-full transition-all duration-surface-enter ' + (summary.overallPct < targetPct ? 'bg-light-error' : 'bg-light-secondary');

    document.getElementById('atRiskCount').textContent = summary.riskList.length;
    document.getElementById('safeCount').textContent = summary.safeCount;
    document.getElementById('subjectCountLabel').textContent = subjects.length + ' subject' + (subjects.length === 1 ? '' : 's');

    const banner = document.getElementById('shortageBanner');
    if (summary.riskList.length > 0) {
      banner.classList.remove('hidden');
      document.getElementById('shortageBannerText').textContent =
        'Below ' + targetPct + '% threshold in: ' +
        summary.riskList.map(r => r.name + ' (' + r.pct.toFixed(1) + '%)').join(', ') +
        '.';
    } else {
      banner.classList.add('hidden');
    }

    const filtered = subjects.filter(subj => {
      const pct = subj.total > 0 ? (subj.attended / subj.total) * 100 : 100;
      if (activeFilter === 'risk') return pct < targetPct;
      if (activeFilter === 'safe') return pct >= targetPct;
      return true;
    });

    const grid = document.getElementById('subjectsGrid');
    grid.innerHTML = '';

    if (filtered.length === 0) {
      const msg = subjects.length === 0
        ? 'No subjects added yet. Use the form above to add your first subject.'
        : 'No subjects match this filter.';
      grid.innerHTML = `<div class="md:col-span-2 p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-low text-center font-body text-body-md text-light-on-surface-variant">${Store.escapeHtml(msg)}</div>`;
    } else {
      filtered.forEach(subj => {
        const info = Store.calcSubjectAdvice(subj.attended, subj.total, targetPct);
        const card = document.createElement('article');
        card.className = 'bg-light-surface-container-lowest border rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full ' + (info.isLow ? 'border-light-error' : 'border-light-outline-variant');

        const badgeClass = info.isLow
          ? 'bg-light-error-container text-light-on-error-container'
          : 'bg-success-container text-on-success-container';
        const barClass = info.isLow ? 'bg-light-error' : 'bg-success';

        card.innerHTML = `
          <div class="flex flex-col gap-gutter-sm">
            <div class="flex items-start justify-between gap-gutter-sm">
              <div class="min-w-0">
                <h3 class="font-headline text-title-md text-light-on-surface truncate">${Store.escapeHtml(subj.name)}</h3>
                <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${Number(subj.attended)} / ${Number(subj.total)} lectures attended</p>
              </div>
              <span class="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0 ${badgeClass}">${info.pct.toFixed(1)}%</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden">
              <div class="h-2.5 rounded-full ${barClass} transition-all duration-surface-enter" style="width: ${Math.min(100, Math.round(info.pct))}%;"></div>
            </div>
            <p class="font-body text-body-sm ${info.isLow ? 'text-light-error' : 'text-light-on-surface-variant'}">${Store.escapeHtml(info.msg)}</p>
          </div>
        `;

        const footer = document.createElement('div');
        footer.className = 'flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant';

        const quickWrap = document.createElement('div');
        quickWrap.className = 'flex items-center gap-gutter-xs';

        const attendBtn = document.createElement('button');
        attendBtn.type = 'button';
        attendBtn.className = 'px-gutter-sm py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-body text-label-sm hover:opacity-90';
        attendBtn.textContent = '+1 Attended';
        attendBtn.addEventListener('click', () => {
          pushUndo();
          subj.total += 1;
          subj.attended += 1;
          Store.safeSet(Store.KEYS.SUBJECTS, subjects);
          renderAll();
        });

        const missBtn = document.createElement('button');
        missBtn.type = 'button';
        missBtn.className = 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-label-sm hover:bg-light-surface-container';
        missBtn.textContent = '+1 Missed';
        missBtn.addEventListener('click', () => {
          pushUndo();
          subj.total += 1;
          Store.safeSet(Store.KEYS.SUBJECTS, subjects);
          renderAll();
        });

        quickWrap.appendChild(attendBtn);
        quickWrap.appendChild(missBtn);

        const actionWrap = document.createElement('div');
        actionWrap.className = 'flex items-center gap-gutter-xs';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.setAttribute('aria-label', 'Edit ' + subj.name);
        editBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low';
        editBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>';
        editBtn.addEventListener('click', () => openEditModal(subj));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.setAttribute('aria-label', 'Delete ' + subj.name);
        delBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container';
        delBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>';
        delBtn.addEventListener('click', () => {
          pushUndo();
          subjects = subjects.filter(s => s.id !== subj.id);
          Store.safeSet(Store.KEYS.SUBJECTS, subjects);
          renderAll();
          Shell.showToast('Subject removed');
        });

        actionWrap.appendChild(editBtn);
        actionWrap.appendChild(delBtn);

        footer.appendChild(quickWrap);
        footer.appendChild(actionWrap);
        card.appendChild(footer);
        grid.appendChild(card);
      });
    }

    // Render Comparison Chart
    const chart = document.getElementById('attendanceChart');
    chart.innerHTML = '';
    if (subjects.length === 0) {
      chart.innerHTML = '<p class="font-body text-body-sm text-light-on-surface-variant text-center py-gutter-md">Add subjects above to view the attendance comparison chart.</p>';
      renderSimulator();
      return;
    }

    subjects.forEach(subj => {
      const pct = subj.total > 0 ? (subj.attended / subj.total) * 100 : 100;
      const isLow = pct < targetPct;
      const row = document.createElement('div');
      row.className = 'flex flex-col gap-gutter-xs';
      row.innerHTML = `
        <div class="flex items-center justify-between gap-gutter-sm">
          <span class="font-body text-body-sm text-light-on-surface truncate">${Store.escapeHtml(subj.name)}</span>
          <span class="font-mono text-mono-sm tabular-nums ${isLow ? 'text-light-error' : 'text-success'}">${pct.toFixed(1)}%</span>
        </div>
        <div class="relative w-full h-3 rounded-full bg-light-surface-container-high overflow-hidden">
          <div class="h-3 rounded-full ${isLow ? 'bg-light-error' : 'bg-success'} transition-all duration-surface-enter" style="width: ${Math.min(100, Math.round(pct))}%;"></div>
          <div class="absolute top-0 bottom-0 w-0.5 bg-light-on-surface" style="left: ${targetPct}%;" title="${targetPct}% Minimum Threshold"></div>
        </div>
      `;
      chart.appendChild(row);
    });
    renderSimulator();
  }

  // Filter tabs
  document.querySelectorAll('.att-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.attFilter;
      document.querySelectorAll('.att-filter-btn').forEach(b => {
        b.className = b === btn
          ? 'att-filter-btn px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm'
          : 'att-filter-btn px-gutter-sm py-gutter-xs rounded text-light-on-surface-variant font-body text-label-sm';
      });
      renderAll();
    });
  });

  // Add Subject
  document.getElementById('addSubjectForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('subjectNameInput').value.trim();
    const total = parseInt(document.getElementById('subjectTotalInput').value, 10);
    const attended = parseInt(document.getElementById('subjectAttendedInput').value, 10);
    const err = document.getElementById('subjectErrorMsg');

    if (!name) {
      err.textContent = 'Please enter a subject name.';
      err.classList.remove('hidden');
      return;
    }
    if (isNaN(total) || total < 0 || isNaN(attended) || attended < 0) {
      err.textContent = 'Total and attended lectures must be 0 or greater.';
      err.classList.remove('hidden');
      return;
    }
    if (attended > total) {
      err.textContent = 'Attended lectures cannot exceed total lectures conducted.';
      err.classList.remove('hidden');
      return;
    }

    err.classList.add('hidden');
    pushUndo();
    subjects.push({ id: 'sub' + Date.now(), name, total, attended });
    Store.safeSet(Store.KEYS.SUBJECTS, subjects);
    e.target.reset();
    renderAll();
    Shell.showToast('Added ' + name);
  });

  // Edit Subject Modal
  const modal = document.getElementById('editSubjectModal');
  function openEditModal(subj) {
    document.getElementById('editSubjectId').value = subj.id;
    document.getElementById('editSubjectName').value = subj.name;
    document.getElementById('editSubjectTotal').value = subj.total;
    document.getElementById('editSubjectAttended').value = subj.attended;
    document.getElementById('editSubjectError').classList.add('hidden');
    modal.classList.remove('hidden');
    document.getElementById('editSubjectName').focus();
  }
  function closeEditModal() {
    modal.classList.add('hidden');
  }
  document.getElementById('cancelEditSubjectBtn').addEventListener('click', closeEditModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeEditModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeEditModal();
  });

  document.getElementById('editSubjectForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('editSubjectId').value;
    const name = document.getElementById('editSubjectName').value.trim();
    const total = parseInt(document.getElementById('editSubjectTotal').value, 10);
    const attended = parseInt(document.getElementById('editSubjectAttended').value, 10);
    const err = document.getElementById('editSubjectError');

    if (!name || isNaN(total) || total < 0 || isNaN(attended) || attended < 0 || attended > total) {
      err.textContent = 'Enter valid subject details (attended cannot exceed total).';
      err.classList.remove('hidden');
      return;
    }

    const target = subjects.find(s => s.id === id);
    if (target) {
      pushUndo();
      target.name = name;
      target.total = total;
      target.attended = attended;
      Store.safeSet(Store.KEYS.SUBJECTS, subjects);
      renderAll();
      Shell.showToast('Subject updated');
    }
    closeEditModal();
  });

  ['simSubjectSelect', 'simAttendInput', 'simMissInput'].forEach(elId => {
    const el = document.getElementById(elId);
    if (el) el.addEventListener('input', renderSimulator);
    if (el) el.addEventListener('change', renderSimulator);
  });

  renderAll();
})();

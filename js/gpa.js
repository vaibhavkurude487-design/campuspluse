(function () {
  const Store = window.CampusPulseStore;
  const Shell = window.CampusPulseShell;

  Shell.init();

  let gpaData = Store.safeGet(Store.KEYS.GPA, Store.DEFAULTS.gpa);
  if (!gpaData || !Array.isArray(gpaData.courses)) {
    gpaData = JSON.parse(JSON.stringify(Store.DEFAULTS.gpa));
  }

  const MAP_10_TO_4 = { O: 'A', 'A+': 'A', A: 'A-', 'B+': 'B+', B: 'B', C: 'C+', P: 'C', F: 'F' };
  const MAP_4_TO_10 = { A: 'O', 'A-': 'A+', 'B+': 'A', B: 'B+', 'B-': 'B', 'C+': 'C', C: 'P', D: 'P', F: 'F' };

  const scaleSelect = document.getElementById('gpaScaleSelect');
  const prevCreditsInput = document.getElementById('prevCreditsInput');
  const prevCgpaInput = document.getElementById('prevCgpaInput');
  const targetCgpaInput = document.getElementById('targetCgpaInput');

  function syncPriorInputs() {
    scaleSelect.value = gpaData.scale === '4' ? '4' : '10';
    const maxScale = gpaData.scale === '4' ? 4 : 10;
    prevCreditsInput.value = gpaData.prevCredits;
    prevCgpaInput.max = String(maxScale);
    prevCgpaInput.value = gpaData.prevCgpa;
    targetCgpaInput.max = String(maxScale);
    if (Number(targetCgpaInput.value) > maxScale) {
      targetCgpaInput.value = gpaData.scale === '4' ? '3.50' : '8.50';
    }
  }

  function populateGradeSelect(selectEl, selectedGrade) {
    const map = Store.getGradeMap(gpaData.scale);
    selectEl.innerHTML = '';
    Object.keys(map).forEach(grade => {
      const opt = document.createElement('option');
      opt.value = grade;
      opt.textContent = grade + ' (' + map[grade] + ')';
      selectEl.appendChild(opt);
    });
    if (selectedGrade && Object.prototype.hasOwnProperty.call(map, selectedGrade)) {
      selectEl.value = selectedGrade;
    }
  }

  function renderScaleChips() {
    const map = Store.getGradeMap(gpaData.scale);
    const wrap = document.getElementById('gradeScaleChips');
    wrap.innerHTML = '';
    Object.keys(map).forEach(grade => {
      const chip = document.createElement('div');
      chip.className = 'px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low flex items-center gap-gutter-sm';
      chip.innerHTML = `
        <span class="font-mono text-mono-sm text-light-primary font-semibold">${Store.escapeHtml(grade)}</span>
        <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${Number(map[grade]).toFixed(gpaData.scale === '4' ? 1 : 0)} pts</span>
      `;
      wrap.appendChild(chip);
    });
  }

  function renderRequiredSgpa(summary) {
    const maxScale = summary.scale === '4' ? 4 : 10;
    const prevCredits = Math.max(0, Number(gpaData.prevCredits) || 0);
    const prevCgpa = Math.max(0, Number(gpaData.prevCgpa) || 0);
    const target = Math.max(0, Number(targetCgpaInput.value) || 0);
    const out = document.getElementById('requiredSgpaText');

    if (summary.semCredits <= 0) {
      out.className = 'font-mono text-title-md text-light-on-surface-variant tabular-nums';
      out.textContent = 'Add semester courses';
      return;
    }

    const totalCredits = prevCredits + summary.semCredits;
    const req = (target * totalCredits - prevCredits * prevCgpa) / summary.semCredits;

    if (req <= 0) {
      out.className = 'font-mono text-title-md text-success tabular-nums';
      out.textContent = 'Already secured (0.00 needed)';
    } else if (req > maxScale) {
      out.className = 'font-mono text-title-md text-light-error tabular-nums';
      out.textContent = req.toFixed(2) + ' (Exceeds ' + maxScale + '.0 max)';
    } else {
      out.className = 'font-mono text-title-md text-light-primary tabular-nums';
      out.textContent = req.toFixed(2) + ' / ' + maxScale + '.0';
    }
  }

  function renderAll() {
    const summary = Store.calcGpaSummary(gpaData);
    const maxScale = summary.scale === '4' ? 4 : 10;

    document.getElementById('sgpaVal').textContent = summary.sgpa.toFixed(2);
    document.getElementById('sgpaScaleTag').textContent = '/ ' + maxScale + '.0';
    const sgpaPct = Math.min(100, Math.round((summary.sgpa / maxScale) * 100));
    document.getElementById('sgpaBar').style.width = sgpaPct + '%';

    document.getElementById('cgpaVal').textContent = summary.cgpa.toFixed(2);
    const prevCgpa = Number(gpaData.prevCgpa) || 0;
    const delta = summary.cgpa - prevCgpa;
    const deltaEl = document.getElementById('cgpaDelta');
    deltaEl.textContent = (delta >= 0 ? '+' : '') + delta.toFixed(2) + ' vs prior';
    deltaEl.className = 'font-body text-body-sm tabular-nums ' + (delta >= 0 ? 'text-success' : 'text-light-error');
    document.getElementById('cgpaCreditsFoot').textContent = summary.totalCredits + ' total credits';

    document.getElementById('semCreditsVal').textContent = summary.semCredits;
    document.getElementById('semCourseCount').textContent = 'credits · ' + summary.courseCount + ' course' + (summary.courseCount === 1 ? '' : 's');

    populateGradeSelect(document.getElementById('courseGradeSelect'), document.getElementById('courseGradeSelect').value);
    renderScaleChips();
    renderRequiredSgpa(summary);

    const list = document.getElementById('coursesList');
    list.innerHTML = '';

    if (gpaData.courses.length === 0) {
      list.innerHTML = '<li class="p-gutter-md rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-body-sm text-center">No courses added for this semester yet. Add your first course above.</li>';
      return;
    }

    const gradeMap = Store.getGradeMap(gpaData.scale);
    gpaData.courses.forEach(course => {
      const li = document.createElement('li');
      li.className = 'flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low';

      const pts = Object.prototype.hasOwnProperty.call(gradeMap, course.grade) ? gradeMap[course.grade] : 0;
      const left = document.createElement('div');
      left.className = 'min-w-0';
      left.innerHTML = `
        <p class="font-headline text-title-md text-light-on-surface truncate">${Store.escapeHtml(course.name)}</p>
        <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${Number(course.credits)} credits · ${pts} grade pts</p>
      `;

      const right = document.createElement('div');
      right.className = 'flex items-center gap-gutter-sm shrink-0';

      const gradeSel = document.createElement('select');
      gradeSel.setAttribute('aria-label', 'Grade for ' + course.name);
      gradeSel.className = 'rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-gutter-xs font-mono text-mono-sm text-light-on-surface';
      populateGradeSelect(gradeSel, course.grade);
      gradeSel.addEventListener('change', () => {
        course.grade = gradeSel.value;
        Store.safeSet(Store.KEYS.GPA, gpaData);
        renderAll();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Remove course ' + course.name);
      delBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container';
      delBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>';
      delBtn.addEventListener('click', () => {
        gpaData.courses = gpaData.courses.filter(c => c.id !== course.id);
        Store.safeSet(Store.KEYS.GPA, gpaData);
        renderAll();
        Shell.showToast('Course removed');
      });

      right.appendChild(gradeSel);
      right.appendChild(delBtn);
      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  scaleSelect.addEventListener('change', () => {
    const nextScale = scaleSelect.value === '4' ? '4' : '10';
    if (nextScale === gpaData.scale) return;
    const prevScale = gpaData.scale;
    gpaData.scale = nextScale;

    if (nextScale === '4' && prevScale === '10') {
      gpaData.prevCgpa = Number(((Number(gpaData.prevCgpa) || 0) * 0.4).toFixed(2));
      targetCgpaInput.value = '3.50';
      gpaData.courses.forEach(c => {
        c.grade = MAP_10_TO_4[c.grade] || 'A';
      });
    } else if (nextScale === '10' && prevScale === '4') {
      gpaData.prevCgpa = Number(Math.min(10, (Number(gpaData.prevCgpa) || 0) * 2.5).toFixed(2));
      targetCgpaInput.value = '8.50';
      gpaData.courses.forEach(c => {
        c.grade = MAP_4_TO_10[c.grade] || 'A';
      });
    }

    Store.safeSet(Store.KEYS.GPA, gpaData);
    syncPriorInputs();
    renderAll();
    Shell.showToast('Switched to ' + nextScale + '.0 scale');
  });

  prevCreditsInput.addEventListener('input', () => {
    gpaData.prevCredits = Math.max(0, parseFloat(prevCreditsInput.value) || 0);
    Store.safeSet(Store.KEYS.GPA, gpaData);
    renderAll();
  });

  prevCgpaInput.addEventListener('input', () => {
    const maxScale = gpaData.scale === '4' ? 4 : 10;
    const val = Math.min(maxScale, Math.max(0, parseFloat(prevCgpaInput.value) || 0));
    gpaData.prevCgpa = val;
    Store.safeSet(Store.KEYS.GPA, gpaData);
    renderAll();
  });

  targetCgpaInput.addEventListener('input', () => {
    renderRequiredSgpa(Store.calcGpaSummary(gpaData));
  });

  document.getElementById('addCourseForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('courseNameInput').value.trim();
    const credits = parseFloat(document.getElementById('courseCreditsInput').value);
    const grade = document.getElementById('courseGradeSelect').value;
    const err = document.getElementById('courseErrorMsg');

    if (!name || isNaN(credits) || credits <= 0 || credits > 15) {
      err.textContent = 'Enter a course name and valid credits (0.5 to 15).';
      err.classList.remove('hidden');
      return;
    }

    err.classList.add('hidden');
    gpaData.courses.push({ id: 'g' + Date.now(), name, credits, grade });
    Store.safeSet(Store.KEYS.GPA, gpaData);
    document.getElementById('courseNameInput').value = '';
    renderAll();
    Shell.showToast('Added ' + name);
  });

  syncPriorInputs();
  renderAll();
})();

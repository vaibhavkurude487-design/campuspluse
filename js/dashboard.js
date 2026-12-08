(function () {
  const Store = window.CampusPulseStore;
  const Shell = window.CampusPulseShell;

  Shell.init();

  let tasks = Store.safeGet(Store.KEYS.TASKS, Store.DEFAULTS.tasks);
  let timetable = Store.safeGet(Store.KEYS.TIMETABLE, Store.DEFAULTS.timetable);
  let deadlines = Store.safeGet(Store.KEYS.DEADLINES, Store.DEFAULTS.deadlines);
  let studyBlocks = Store.safeGet(Store.KEYS.STUDY, Store.DEFAULTS.study);
  let events = Store.safeGet(Store.KEYS.EVENTS, Store.DEFAULTS.events);
  const subjects = Store.safeGet(Store.KEYS.SUBJECTS, Store.DEFAULTS.subjects);
  const attTarget = Store.safeGet(Store.KEYS.ATT_TARGET, Store.DEFAULTS.attTarget);
  const gpaData = Store.safeGet(Store.KEYS.GPA, Store.DEFAULTS.gpa);

  let activeTaskFilter = 'all';
  const weekdayMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayShort = weekdayMap[new Date().getDay()];
  let activeDay = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].includes(todayShort) ? todayShort : 'Mon';

  function renderAttendanceMetric() {
    const summary = Store.calcAttendanceSummary(subjects, attTarget);
    document.getElementById('metricAttPct').textContent = summary.overallPct.toFixed(1) + '%';
    const bar = document.getElementById('metricAttBar');
    bar.style.width = Math.min(100, Math.round(summary.overallPct)) + '%';
    bar.className = 'h-2 rounded-full transition-all duration-surface-enter ' + (summary.riskList.length > 0 ? 'bg-warning' : 'bg-light-secondary');
    document.getElementById('metricAttSub').textContent = 'Across ' + summary.subjectCount + ' subject' + (summary.subjectCount === 1 ? '' : 's');

    const badge = document.getElementById('metricAttBadge');
    if (summary.riskList.length > 0) {
      badge.textContent = summary.riskList.length + ' below ' + summary.target + '%';
      badge.className = 'font-body text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container';
    } else {
      badge.textContent = 'On track';
      badge.className = 'font-body text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container';
    }
  }

  function renderGpaMetric() {
    const gpa = Store.calcGpaSummary(gpaData);
    const valEl = document.getElementById('metricGpaVal');
    const subEl = document.getElementById('metricGpaSub');
    const cgpaEl = document.getElementById('metricCgpaLine');
    if (valEl) valEl.textContent = gpa.sgpa.toFixed(2);
    if (subEl) subEl.textContent = gpa.semCredits + ' credits (' + gpa.scale + '.0)';
    if (cgpaEl) cgpaEl.textContent = 'CGPA ' + gpa.cgpa.toFixed(2) + ' · Open planner';
  }

  function renderTasks() {
    const total = tasks.length;
    const done = tasks.filter(t => t.completed).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    document.getElementById('metricTaskPct').textContent = pct + '%';
    document.getElementById('metricTaskCount').textContent = done + ' of ' + total + ' done';
    document.getElementById('metricTaskBar').style.width = pct + '%';

    const clearBtn = document.getElementById('clearDoneTasksBtn');
    if (done > 0) {
      clearBtn.classList.remove('hidden');
    } else {
      clearBtn.classList.add('hidden');
    }

    const filtered = tasks.filter(t => {
      if (activeTaskFilter === 'active') return !t.completed;
      if (activeTaskFilter === 'completed') return t.completed;
      return true;
    });

    const list = document.getElementById('taskList');
    list.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'p-gutter-md rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-body-sm text-center';
      empty.textContent = activeTaskFilter === 'all'
        ? 'No tasks for today yet—add your first study goal above.'
        : 'No tasks match this filter.';
      list.appendChild(empty);
      return;
    }

    filtered.forEach(task => {
      const li = document.createElement('li');
      li.className = 'flex items-center justify-between gap-gutter-sm p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low transition-colors duration-state-change';

      const left = document.createElement('div');
      left.className = 'flex items-center gap-gutter-sm min-w-0 flex-1';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!task.completed;
      cb.setAttribute('aria-label', 'Mark ' + task.title + ' completed');
      cb.className = 'rounded border-light-outline text-light-primary focus:ring-light-primary cursor-pointer';
      cb.addEventListener('change', () => {
        task.completed = cb.checked;
        Store.safeSet(Store.KEYS.TASKS, tasks);
        renderTasks();
      });

      const textWrap = document.createElement('div');
      textWrap.className = 'min-w-0 flex-1';
      const title = document.createElement('span');
      title.className = 'font-body text-body-md block truncate ' + (task.completed ? 'line-through text-light-on-surface-variant' : 'text-light-on-surface');
      title.textContent = task.title;
      textWrap.appendChild(title);

      left.appendChild(cb);
      left.appendChild(textWrap);

      const right = document.createElement('div');
      right.className = 'flex items-center gap-gutter-xs shrink-0';

      const prio = document.createElement('span');
      const prioClass = task.priority === 'High'
        ? 'bg-light-error-container text-light-on-error-container'
        : task.priority === 'Medium'
          ? 'bg-warning-container text-on-warning-container'
          : 'bg-light-surface-container text-light-on-surface-variant';
      prio.className = 'font-body text-label-sm px-gutter-sm py-gutter-xs rounded-full ' + prioClass;
      prio.textContent = task.priority;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.setAttribute('aria-label', 'Edit task ' + task.title);
      editBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container';
      editBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>';
      editBtn.addEventListener('click', () => openEditTaskModal(task));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Delete task ' + task.title);
      delBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container';
      delBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>';
      delBtn.addEventListener('click', () => {
        tasks = tasks.filter(t => t.id !== task.id);
        Store.safeSet(Store.KEYS.TASKS, tasks);
        renderTasks();
        Shell.showToast('Task removed');
      });

      right.appendChild(prio);
      right.appendChild(editBtn);
      right.appendChild(delBtn);

      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  function syncDayTabs() {
    document.querySelectorAll('.day-tab-btn').forEach(b => {
      const isActive = b.dataset.day === activeDay;
      b.setAttribute('aria-selected', isActive ? 'true' : 'false');
      b.className = isActive
        ? 'day-tab-btn px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-body text-label-sm'
        : 'day-tab-btn px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-label-sm hover:bg-light-surface-container';
    });
  }

  function renderTimetable() {
    syncDayTabs();
    const dayClasses = timetable[activeDay] || [];
    const list = document.getElementById('timetableList');
    list.innerHTML = '';

    document.getElementById('metricNextClassDayLabel').textContent = 'Next scheduled class (' + activeDay + ')';
    if (dayClasses.length > 0) {
      document.getElementById('metricNextClassTitle').textContent = dayClasses[0].subject;
      document.getElementById('metricNextClassMeta').textContent = dayClasses[0].time + ' · Room ' + dayClasses[0].room;
    } else {
      document.getElementById('metricNextClassTitle').textContent = 'No classes on ' + activeDay;
      document.getElementById('metricNextClassMeta').textContent = 'Free day for self-study or labs';
    }

    if (dayClasses.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'p-gutter-md rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-body-sm text-center';
      empty.textContent = 'No classes scheduled for ' + activeDay + '. Click "Add class" to add one.';
      list.appendChild(empty);
      return;
    }

    dayClasses.forEach(cls => {
      const li = document.createElement('li');
      li.className = 'flex items-center justify-between gap-gutter-sm p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low';
      li.innerHTML = `
        <div class="min-w-0">
          <p class="font-headline text-label-lg text-light-on-surface truncate">${Store.escapeHtml(cls.subject)}</p>
          <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${Store.escapeHtml(cls.time)} · ${Store.escapeHtml(cls.room)}</p>
        </div>
      `;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Remove class ' + cls.subject);
      delBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error shrink-0';
      delBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>';
      delBtn.addEventListener('click', () => {
        timetable[activeDay] = (timetable[activeDay] || []).filter(c => c.id !== cls.id);
        Store.safeSet(Store.KEYS.TIMETABLE, timetable);
        renderTimetable();
      });
      li.appendChild(delBtn);
      list.appendChild(li);
    });
  }

  function formatDeadlineBadge(item) {
    if (item.submitted) {
      return { text: 'Submitted', cls: 'bg-success-container text-on-success-container' };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(item.dueDate + 'T00:00:00');
    if (isNaN(due.getTime())) {
      return { text: 'Scheduled', cls: 'bg-light-surface-container text-light-on-surface-variant' };
    }
    const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { text: 'Overdue', cls: 'bg-light-error-container text-light-on-error-container' };
    if (diffDays === 0) return { text: 'Due today', cls: 'bg-light-error-container text-light-on-error-container' };
    if (diffDays <= 2) return { text: 'Due in ' + diffDays + 'd', cls: 'bg-warning-container text-on-warning-container' };
    return { text: diffDays + 'd left', cls: 'bg-light-surface-container text-light-on-surface-variant' };
  }

  function renderDeadlines() {
    const list = document.getElementById('deadlineList');
    list.innerHTML = '';
    if (deadlines.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'p-gutter-md rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-body-sm text-center';
      empty.textContent = 'All caught up! No pending assignments.';
      list.appendChild(empty);
      return;
    }

    deadlines.forEach(item => {
      const badge = formatDeadlineBadge(item);
      const li = document.createElement('li');
      li.className = 'flex items-center justify-between gap-gutter-sm p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest';

      const left = document.createElement('div');
      left.className = 'min-w-0 flex-1';
      left.innerHTML = `
        <div class="flex items-center gap-gutter-xs flex-wrap">
          <p class="font-body text-body-md text-light-on-surface truncate ${item.submitted ? 'line-through text-light-on-surface-variant' : ''}">${Store.escapeHtml(item.title)}</p>
          <span class="font-body text-label-sm px-gutter-sm py-0.5 rounded-full ${badge.cls}">${Store.escapeHtml(badge.text)}</span>
        </div>
        <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">${Store.escapeHtml(item.subject)} · Due ${Store.escapeHtml(item.dueDate)}</p>
      `;

      const right = document.createElement('div');
      right.className = 'flex items-center gap-gutter-xs shrink-0';

      const remBtn = document.createElement('button');
      remBtn.type = 'button';
      remBtn.title = item.reminder ? 'Reminder enabled' : 'Reminder muted';
      remBtn.setAttribute('aria-label', item.reminder ? 'Disable reminder' : 'Enable reminder');
      remBtn.className = 'w-8 h-8 rounded flex items-center justify-center ' + (item.reminder ? 'text-light-primary bg-light-surface-variant' : 'text-light-on-surface-variant hover:bg-light-surface-container-low');
      remBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">' + (item.reminder ? 'notifications_active' : 'notifications_off') + '</span>';
      remBtn.addEventListener('click', () => {
        item.reminder = !item.reminder;
        Store.safeSet(Store.KEYS.DEADLINES, deadlines);
        renderDeadlines();
      });

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.title = item.submitted ? 'Marked submitted' : 'Mark submitted';
      doneBtn.setAttribute('aria-label', 'Toggle submitted');
      doneBtn.className = 'w-8 h-8 rounded flex items-center justify-center ' + (item.submitted ? 'text-on-success-container bg-success-container' : 'text-light-on-surface-variant hover:bg-light-surface-container-low');
      doneBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">check</span>';
      doneBtn.addEventListener('click', () => {
        item.submitted = !item.submitted;
        Store.safeSet(Store.KEYS.DEADLINES, deadlines);
        renderDeadlines();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Delete deadline ' + item.title);
      delBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container';
      delBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>';
      delBtn.addEventListener('click', () => {
        deadlines = deadlines.filter(d => d.id !== item.id);
        Store.safeSet(Store.KEYS.DEADLINES, deadlines);
        renderDeadlines();
      });

      right.appendChild(remBtn);
      right.appendChild(doneBtn);
      right.appendChild(delBtn);
      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  function renderStudy() {
    const list = document.getElementById('studyList');
    list.innerHTML = '';
    const totalMins = studyBlocks.reduce((acc, s) => acc + (Number(s.duration) || 0), 0);
    const hrs = Math.floor(totalMins / 60);
    const remMins = totalMins % 60;
    document.getElementById('studyTotalBadge').textContent = hrs > 0
      ? hrs + 'h ' + remMins + 'm planned'
      : totalMins + 'm planned';

    if (studyBlocks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'p-gutter-md rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-body-sm text-center';
      empty.textContent = 'No study blocks planned yet. Add a revision session above.';
      list.appendChild(empty);
      return;
    }

    studyBlocks.forEach(block => {
      const li = document.createElement('li');
      li.className = 'flex items-center justify-between gap-gutter-sm p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low';

      const left = document.createElement('div');
      left.className = 'flex items-center gap-gutter-sm min-w-0';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!block.done;
      cb.setAttribute('aria-label', 'Mark study block ' + block.topic + ' complete');
      cb.className = 'rounded border-light-outline text-light-secondary focus:ring-light-secondary cursor-pointer';
      cb.addEventListener('change', () => {
        block.done = cb.checked;
        Store.safeSet(Store.KEYS.STUDY, studyBlocks);
        renderStudy();
      });

      const info = document.createElement('div');
      info.className = 'min-w-0';
      info.innerHTML = `
        <p class="font-body text-body-md truncate ${block.done ? 'line-through text-light-on-surface-variant' : 'text-light-on-surface'}">${Store.escapeHtml(block.topic)}</p>
        <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${Store.escapeHtml(block.time)} · ${Number(block.duration)} min</p>
      `;
      left.appendChild(cb);
      left.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-gutter-xs shrink-0';

      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.title = 'Load into focus timer';
      focusBtn.setAttribute('aria-label', 'Start focus timer for ' + block.topic);
      focusBtn.className = 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-secondary hover:bg-light-surface-container font-body text-label-sm';
      focusBtn.textContent = 'Focus';
      focusBtn.addEventListener('click', () => {
        loadFocusSession(Number(block.duration) || 25, block.topic);
        Shell.showToast('Loaded "' + block.topic + '" into timer');
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Remove study block ' + block.topic);
      delBtn.className = 'w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error shrink-0';
      delBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>';
      delBtn.addEventListener('click', () => {
        studyBlocks = studyBlocks.filter(s => s.id !== block.id);
        Store.safeSet(Store.KEYS.STUDY, studyBlocks);
        renderStudy();
      });

      actions.appendChild(focusBtn);
      actions.appendChild(delBtn);

      li.appendChild(left);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  function renderEvents() {
    const list = document.getElementById('eventsList');
    list.innerHTML = '';
    if (events.length === 0) {
      list.innerHTML = '<li class="p-gutter-md rounded bg-light-surface-container-low text-light-on-surface-variant font-body text-body-sm text-center">No upcoming events. Click "Add" to add one.</li>';
      return;
    }
    events.forEach(ev => {
      const li = document.createElement('li');
      li.className = 'flex items-center justify-between gap-gutter-sm p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low';
      const locParam = ev.locId ? '?loc=' + encodeURIComponent(ev.locId) : '';
      const venueMarkup = ev.locId
        ? `<a href="navigation.html${locParam}" class="text-light-primary hover:underline">${Store.escapeHtml(ev.venue)}</a>`
        : `<span>${Store.escapeHtml(ev.venue)}</span>`;
      li.innerHTML = `
        <div class="min-w-0">
          <div class="flex items-center gap-gutter-xs flex-wrap">
            <p class="font-body text-body-md text-light-on-surface truncate">${Store.escapeHtml(ev.title)}</p>
            <span class="font-body text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant">${Store.escapeHtml(ev.category || 'Campus')}</span>
          </div>
          <p class="font-body text-body-sm text-light-on-surface-variant truncate">
            ${Store.escapeHtml(ev.date)} · ${venueMarkup}
          </p>
        </div>
      `;
      const actionWrap = document.createElement('div');
      actionWrap.className = 'flex items-center gap-gutter-xs shrink-0';

      const rsvpBtn = document.createElement('button');
      rsvpBtn.type = 'button';
      rsvpBtn.className = 'px-gutter-sm py-gutter-xs rounded font-body text-label-sm shrink-0 transition-colors duration-state-change ' + (ev.rsvp ? 'bg-light-secondary text-light-on-secondary' : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container');
      rsvpBtn.textContent = ev.rsvp ? 'Going' : 'RSVP';
      rsvpBtn.addEventListener('click', () => {
        ev.rsvp = !ev.rsvp;
        Store.safeSet(Store.KEYS.EVENTS, events);
        renderEvents();
        Shell.showToast(ev.rsvp ? 'RSVP confirmed for ' + ev.title : 'RSVP cancelled');
      });

      const delEvBtn = document.createElement('button');
      delEvBtn.type = 'button';
      delEvBtn.setAttribute('aria-label', 'Delete event ' + ev.title);
      delEvBtn.className = 'w-7 h-7 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error';
      delEvBtn.innerHTML = '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>';
      delEvBtn.addEventListener('click', () => {
        events = events.filter(x => x.id !== ev.id);
        Store.safeSet(Store.KEYS.EVENTS, events);
        renderEvents();
        Shell.showToast('Event removed');
      });

      actionWrap.appendChild(rsvpBtn);
      actionWrap.appendChild(delEvBtn);
      li.appendChild(actionWrap);
      list.appendChild(li);
    });
  }

  // Add Task Form
  document.getElementById('addTaskForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('taskTitleInput');
    const err = document.getElementById('taskErrorMsg');
    const title = input.value.trim();
    if (!title) {
      err.textContent = 'Please enter a task title before adding.';
      err.classList.remove('hidden');
      return;
    }
    err.classList.add('hidden');
    tasks.unshift({
      id: 't' + Date.now(),
      title,
      priority: document.getElementById('taskPriorityInput').value,
      completed: false
    });
    Store.safeSet(Store.KEYS.TASKS, tasks);
    input.value = '';
    renderTasks();
    Shell.showToast('Task added');
  });

  document.getElementById('clearDoneTasksBtn').addEventListener('click', () => {
    tasks = tasks.filter(t => !t.completed);
    Store.safeSet(Store.KEYS.TASKS, tasks);
    renderTasks();
    Shell.showToast('Completed tasks cleared');
  });

  // Task Filters
  document.querySelectorAll('.task-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTaskFilter = btn.dataset.taskFilter;
      document.querySelectorAll('.task-filter-btn').forEach(b => {
        b.className = b === btn
          ? 'task-filter-btn px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm'
          : 'task-filter-btn px-gutter-sm py-gutter-xs rounded text-light-on-surface-variant font-body text-label-sm';
      });
      renderTasks();
    });
  });

  // Timetable Controls
  document.querySelectorAll('.day-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeDay = btn.dataset.day;
      renderTimetable();
    });
  });

  document.getElementById('toggleTimetableFormBtn').addEventListener('click', () => {
    const form = document.getElementById('addClassForm');
    form.classList.toggle('hidden');
    form.classList.toggle('flex');
  });

  document.getElementById('cancelClassBtn').addEventListener('click', () => {
    const form = document.getElementById('addClassForm');
    form.classList.add('hidden');
    form.classList.remove('flex');
    document.getElementById('classErrorMsg').classList.add('hidden');
  });

  document.getElementById('addClassForm').addEventListener('submit', e => {
    e.preventDefault();
    const subj = document.getElementById('classSubjectInput').value.trim();
    const time = document.getElementById('classTimeInput').value.trim();
    const room = document.getElementById('classRoomInput').value.trim();
    const err = document.getElementById('classErrorMsg');
    if (!subj || !time || !room) {
      err.textContent = 'Subject, time, and room are all required.';
      err.classList.remove('hidden');
      return;
    }
    err.classList.add('hidden');
    timetable[activeDay] = timetable[activeDay] || [];
    timetable[activeDay].push({ id: 'c' + Date.now(), subject: subj, time, room });
    Store.safeSet(Store.KEYS.TIMETABLE, timetable);
    e.target.reset();
    document.getElementById('addClassForm').classList.add('hidden');
    document.getElementById('addClassForm').classList.remove('flex');
    renderTimetable();
    Shell.showToast('Class added to ' + activeDay);
  });

  // Deadlines Form
  document.getElementById('toggleDeadlineFormBtn').addEventListener('click', () => {
    const form = document.getElementById('addDeadlineForm');
    form.classList.toggle('hidden');
    form.classList.toggle('flex');
  });

  document.getElementById('cancelDeadlineBtn').addEventListener('click', () => {
    const form = document.getElementById('addDeadlineForm');
    form.classList.add('hidden');
    form.classList.remove('flex');
    document.getElementById('deadlineErrorMsg').classList.add('hidden');
  });

  document.getElementById('addDeadlineForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = document.getElementById('deadlineTitleInput').value.trim();
    const subject = document.getElementById('deadlineSubjectInput').value.trim();
    const dueDate = document.getElementById('deadlineDateInput').value;
    const err = document.getElementById('deadlineErrorMsg');
    if (!title || !subject || !dueDate) {
      err.textContent = 'Please fill in title, subject, and due date.';
      err.classList.remove('hidden');
      return;
    }
    err.classList.add('hidden');
    deadlines.unshift({ id: 'd' + Date.now(), title, subject, dueDate, reminder: true, submitted: false });
    Store.safeSet(Store.KEYS.DEADLINES, deadlines);
    e.target.reset();
    document.getElementById('addDeadlineForm').classList.add('hidden');
    document.getElementById('addDeadlineForm').classList.remove('flex');
    renderDeadlines();
    Shell.showToast('Deadline added');
  });

  // Study Planner Form
  document.getElementById('addStudyForm').addEventListener('submit', e => {
    e.preventDefault();
    const topic = document.getElementById('studyTopicInput').value.trim();
    const time = document.getElementById('studyTimeInput').value.trim() || '08:00 PM';
    const duration = parseInt(document.getElementById('studyDurationInput').value, 10);
    const err = document.getElementById('studyErrorMsg');
    if (!topic || isNaN(duration) || duration < 10 || duration > 240) {
      err.textContent = 'Enter a study topic and duration (10 to 240 mins).';
      return;
    }
    err.textContent = '';
    studyBlocks.unshift({ id: 's' + Date.now(), topic, time, duration, done: false });
    Store.safeSet(Store.KEYS.STUDY, studyBlocks);
    e.target.reset();
    renderStudy();
    Shell.showToast('Study block added');
  });

  // Edit Task Modal
  const editTaskModal = document.getElementById('editTaskModal');
  function openEditTaskModal(task) {
    document.getElementById('editTaskIdInput').value = task.id;
    document.getElementById('editTaskTitleInput').value = task.title;
    document.getElementById('editTaskPriorityInput').value = task.priority;
    document.getElementById('editTaskErrorMsg').classList.add('hidden');
    editTaskModal.classList.remove('hidden');
    document.getElementById('editTaskTitleInput').focus();
  }
  function closeEditTaskModal() {
    editTaskModal.classList.add('hidden');
  }
  document.getElementById('cancelEditTaskBtn').addEventListener('click', closeEditTaskModal);
  editTaskModal.addEventListener('click', e => {
    if (e.target === editTaskModal) closeEditTaskModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !editTaskModal.classList.contains('hidden')) closeEditTaskModal();
  });

  document.getElementById('editTaskForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('editTaskIdInput').value;
    const title = document.getElementById('editTaskTitleInput').value.trim();
    const priority = document.getElementById('editTaskPriorityInput').value;
    const err = document.getElementById('editTaskErrorMsg');
    if (!title) {
      err.textContent = 'Task title cannot be empty.';
      err.classList.remove('hidden');
      return;
    }
    err.classList.add('hidden');
    const target = tasks.find(t => t.id === id);
    if (target) {
      target.title = title;
      target.priority = priority;
      Store.safeSet(Store.KEYS.TASKS, tasks);
      renderTasks();
      Shell.showToast('Task updated');
    }
    closeEditTaskModal();
  });

  // Focus Timer Logic
  let focusTotalSec = 25 * 60;
  let focusRemainingSec = focusTotalSec;
  let focusLabel = 'Focus (25m)';
  let focusInterval = null;

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderFocusTimer() {
    const disp = document.getElementById('focusTimerDisplay');
    const lbl = document.getElementById('focusTimerLabel');
    const bar = document.getElementById('focusTimerBar');
    const icon = document.getElementById('focusStartPauseIcon');
    const txt = document.getElementById('focusStartPauseText');
    if (!disp) return;
    disp.textContent = formatTimer(focusRemainingSec);
    lbl.textContent = 'Focus Timer · ' + focusLabel;
    const pct = focusTotalSec > 0 ? Math.max(0, Math.round((focusRemainingSec / focusTotalSec) * 100)) : 0;
    bar.style.width = pct + '%';
    if (focusInterval) {
      icon.textContent = 'pause';
      txt.textContent = 'Pause';
    } else {
      icon.textContent = 'play_arrow';
      txt.textContent = focusRemainingSec < focusTotalSec && focusRemainingSec > 0 ? 'Resume' : 'Start';
    }
  }

  function stopFocusTimer() {
    if (focusInterval) {
      clearInterval(focusInterval);
      focusInterval = null;
    }
    renderFocusTimer();
  }

  function playFocusChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      // Ignore audio restriction errors
    }
  }

  function loadFocusSession(mins, labelText) {
    stopFocusTimer();
    focusTotalSec = Math.max(1, mins) * 60;
    focusRemainingSec = focusTotalSec;
    focusLabel = labelText || (mins + 'm session');
    document.querySelectorAll('.focus-preset-btn').forEach(b => {
      const match = Number(b.dataset.focusMins) === mins && (!labelText || labelText === b.dataset.focusName);
      b.className = match
        ? 'focus-preset-btn px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-body text-label-sm'
        : 'focus-preset-btn px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-sm';
    });
    renderFocusTimer();
  }

  document.querySelectorAll('.focus-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      loadFocusSession(parseInt(btn.dataset.focusMins, 10), btn.dataset.focusName);
    });
  });

  const focusStartPauseBtn = document.getElementById('focusStartPauseBtn');
  if (focusStartPauseBtn) {
    focusStartPauseBtn.addEventListener('click', () => {
      if (focusInterval) {
        stopFocusTimer();
        return;
      }
      if (focusRemainingSec <= 0) {
        focusRemainingSec = focusTotalSec;
      }
      focusInterval = setInterval(() => {
        focusRemainingSec -= 1;
        if (focusRemainingSec <= 0) {
          focusRemainingSec = 0;
          stopFocusTimer();
          playFocusChime();
          Shell.showToast('Focus session complete: ' + focusLabel);
        } else {
          renderFocusTimer();
        }
      }, 1000);
      renderFocusTimer();
    });
  }

  const focusResetBtn = document.getElementById('focusResetBtn');
  if (focusResetBtn) {
    focusResetBtn.addEventListener('click', () => {
      stopFocusTimer();
      focusRemainingSec = focusTotalSec;
      renderFocusTimer();
    });
  }

  // Events Form
  const toggleEventBtn = document.getElementById('toggleEventFormBtn');
  if (toggleEventBtn) {
    toggleEventBtn.addEventListener('click', () => {
      const form = document.getElementById('addEventForm');
      form.classList.toggle('hidden');
      form.classList.toggle('flex');
    });
    document.getElementById('cancelEventBtn').addEventListener('click', () => {
      const form = document.getElementById('addEventForm');
      form.classList.add('hidden');
      form.classList.remove('flex');
      document.getElementById('eventErrorMsg').classList.add('hidden');
    });
    document.getElementById('addEventForm').addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('eventTitleInput').value.trim();
      const date = document.getElementById('eventDateInput').value.trim();
      const venue = document.getElementById('eventVenueInput').value.trim();
      const err = document.getElementById('eventErrorMsg');
      if (!title || !date || !venue) {
        err.textContent = 'Please enter event title, date/time, and venue.';
        err.classList.remove('hidden');
        return;
      }
      err.classList.add('hidden');
      events.unshift({ id: 'e' + Date.now(), title, date, venue, category: 'Custom', rsvp: true });
      Store.safeSet(Store.KEYS.EVENTS, events);
      e.target.reset();
      document.getElementById('addEventForm').classList.add('hidden');
      document.getElementById('addEventForm').classList.remove('flex');
      renderEvents();
      Shell.showToast('Event added');
    });
  }

  // Initial render
  renderAttendanceMetric();
  renderGpaMetric();
  renderTasks();
  renderTimetable();
  renderDeadlines();
  renderStudy();
  renderFocusTimer();
  renderEvents();
})();

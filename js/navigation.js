(function () {
  const Store = window.CampusPulseStore;
  const Shell = window.CampusPulseShell;

  Shell.init();

  const locations = [
    {
      id: 'gate',
      code: 'GATE',
      name: 'Main Gate & Parking',
      category: 'Dining & Parking',
      icon: 'local_parking',
      x: 120,
      y: 400,
      hours: '24/7 Access',
      facilities: ['Student Bike & Car Parking', 'Visitor Pass Desk', 'Security Checkpost'],
      desc: 'Primary campus entry with student two-wheeler/car parking and visitor registration.'
    },
    {
      id: 'admin',
      code: 'ADM',
      name: 'Admin & Registrar Office',
      category: 'Facilities',
      icon: 'account_balance',
      x: 400,
      y: 400,
      hours: '09:00 AM – 05:00 PM',
      facilities: ['ID Card Desk', 'Fee Counter', 'First-Year Helpdesk', 'Wheelchair Ramp'],
      desc: 'Admissions, student ID cards, scholarship desk, and academic records.'
    },
    {
      id: 'lhc',
      code: 'LHC',
      name: 'Lecture Hall Complex',
      category: 'Academic',
      icon: 'school',
      x: 120,
      y: 110,
      hours: '07:30 AM – 07:00 PM',
      facilities: ['Classrooms LH-101 to 208', 'Campus Wi-Fi', 'Drinking Water', 'Elevator'],
      desc: 'Main first-year and core department classrooms with smart boards and seminar halls.'
    },
    {
      id: 'labs',
      code: 'LAB',
      name: 'CS & Robotics Labs',
      category: 'Academic',
      icon: 'science',
      x: 400,
      y: 110,
      hours: '08:30 AM – 08:00 PM',
      facilities: ['60-Seat Linux Lab', 'AI & Robotics Wing', 'High-Speed LAN'],
      desc: 'Computing laboratories, electronics workbenches, and project prototyping rooms.'
    },
    {
      id: 'library',
      code: 'LIB',
      name: 'Central Library',
      category: 'Academic',
      icon: 'local_library',
      x: 680,
      y: 110,
      hours: '08:00 AM – 10:00 PM',
      facilities: ['Quiet Reading Hall', 'Printing & Scanning', 'Digital E-Resources', 'Wi-Fi'],
      desc: 'Three-floor textbook archive, silent study pods, and late-evening exam reading room.'
    },
    {
      id: 'canteen',
      code: 'CAF',
      name: 'Student Canteen',
      category: 'Dining & Parking',
      icon: 'restaurant',
      x: 680,
      y: 240,
      hours: '07:30 AM – 08:30 PM',
      facilities: ['Hot Meals & Snacks', 'Outdoor Seating', 'UPI / Card Demo Counter'],
      desc: 'Affordable campus dining hall with quick breakfast, lunch combos, and coffee kiosk.'
    },
    {
      id: 'medical',
      code: 'MED',
      name: 'Campus Medical Center',
      category: 'Facilities',
      icon: 'medical_services',
      x: 680,
      y: 400,
      hours: '24/7 First Aid',
      facilities: ['Duty Nurse', 'First-Aid Room', 'Campus Ambulance'],
      desc: 'On-campus clinic for first aid, routine checkups, and emergency medical support.'
    },
    {
      id: 'sports',
      code: 'SPT',
      name: 'Sports & Student Center',
      category: 'Facilities',
      icon: 'sports_basketball',
      x: 120,
      y: 240,
      hours: '06:00 AM – 09:00 PM',
      facilities: ['Indoor Badminton', 'Club Rooms', 'ATM Kiosk', 'Lockers'],
      desc: 'Student club offices, indoor games, fitness area, and campus ATM.'
    }
  ];

  const params = new URLSearchParams(window.location.search);
  const queryLoc = params.get('loc');
  const initialSelected = locations.some(l => l.id === queryLoc) ? queryLoc : 'lhc';

  let activeCategory = 'All';
  let searchQuery = '';
  let selectedLocId = initialSelected;
  let fromId = 'gate';
  let toId = initialSelected === 'gate' ? 'lhc' : initialSelected;
  let contacts = Store.safeGet(Store.KEYS.CONTACTS, Store.DEFAULTS.contacts);
  if (!Array.isArray(contacts)) contacts = JSON.parse(JSON.stringify(Store.DEFAULTS.contacts));

  const fromSelect = document.getElementById('fromSelect');
  const toSelect = document.getElementById('toSelect');
  const contactMapPinInput = document.getElementById('contactMapPinInput');

  locations.forEach(loc => {
    const opt1 = document.createElement('option');
    opt1.value = loc.id;
    opt1.textContent = loc.name + ' (' + loc.code + ')';
    fromSelect.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = loc.id;
    opt2.textContent = loc.name + ' (' + loc.code + ')';
    toSelect.appendChild(opt2);

    if (contactMapPinInput) {
      const opt3 = document.createElement('option');
      opt3.value = loc.id;
      opt3.textContent = 'Map: ' + loc.name;
      contactMapPinInput.appendChild(opt3);
    }
  });
  if (contactMapPinInput) contactMapPinInput.value = 'admin';

  fromSelect.value = fromId;
  toSelect.value = toId;

  function applySvgTheme() {
    const isDark = document.documentElement.classList.contains('dark');
    const bgRect = document.getElementById('svgBgRect');
    const quadRect = document.getElementById('svgQuadRect');
    const quadLabelBg = document.getElementById('svgQuadLabelBg');
    const quadText = document.getElementById('svgQuadText');
    const routeLine = document.getElementById('routeLine');

    if (bgRect) bgRect.setAttribute('fill', isDark ? '#1C1C19' : '#F6F3EE');
    if (quadRect) {
      quadRect.setAttribute('fill', isDark ? '#14532D' : '#DCFCE7');
      quadRect.setAttribute('stroke', isDark ? '#6BD8CB' : '#15803D');
    }
    if (quadLabelBg) {
      quadLabelBg.setAttribute('fill', isDark ? '#0E0E0C' : '#DCFCE7');
      quadLabelBg.setAttribute('stroke', isDark ? '#6BD8CB' : '#15803D');
    }
    if (quadText) quadText.setAttribute('fill', isDark ? '#DCFCE7' : '#14532D');
    if (routeLine) routeLine.setAttribute('stroke', isDark ? '#FFB68E' : '#903F00');
    document.querySelectorAll('.svg-walkway').forEach(p => {
      p.setAttribute('stroke', isDark ? '#564338' : '#DDC1B3');
    });
  }

  function matchesFilter(loc) {
    const matchesCat = activeCategory === 'All' || loc.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      loc.name.toLowerCase().includes(q) ||
      loc.code.toLowerCase().includes(q) ||
      loc.desc.toLowerCase().includes(q) ||
      loc.facilities.some(f => f.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  }

  function renderMapPins() {
    const isDark = document.documentElement.classList.contains('dark');
    const group = document.getElementById('mapPinsGroup');
    group.innerHTML = '';

    locations.forEach(loc => {
      const isSelected = loc.id === selectedLocId;
      const isRouteEnd = loc.id === fromId || loc.id === toId;
      const isMatch = matchesFilter(loc);

      const fill = isSelected
        ? (isDark ? '#FFB68E' : '#903F00')
        : isRouteEnd
          ? (isDark ? '#6BD8CB' : '#006A61')
          : (isDark ? '#2A2A27' : '#FFFFFF');
      const stroke = isSelected
        ? (isDark ? '#FFF1EB' : '#532200')
        : isRouteEnd
          ? (isDark ? '#001D1A' : '#003732')
          : (isDark ? '#A48C7F' : '#897267');
      const textFill = isSelected
        ? (isDark ? '#532200' : '#FFFFFF')
        : isRouteEnd
          ? (isDark ? '#003732' : '#FFFFFF')
          : (isDark ? '#E5E2DD' : '#1C1C19');

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'cursor-pointer focus:outline-none');
      g.setAttribute('opacity', isMatch || isSelected || isRouteEnd ? '1' : '0.3');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', loc.name + ' (' + loc.code + ')');

      g.addEventListener('click', () => selectLocation(loc.id));
      g.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectLocation(loc.id);
        }
      });

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', loc.x - 44);
      rect.setAttribute('y', loc.y - 22);
      rect.setAttribute('width', '88');
      rect.setAttribute('height', '44');
      rect.setAttribute('rx', '10');
      rect.setAttribute('fill', fill);
      rect.setAttribute('stroke', stroke);
      rect.setAttribute('stroke-width', isSelected ? '3' : '1.5');

      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', loc.x);
      label.setAttribute('y', loc.y - 2);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', textFill);
      label.setAttribute('font-family', 'Fira Code, monospace');
      label.setAttribute('font-size', '12');
      label.setAttribute('font-weight', '600');
      label.textContent = loc.code;

      const sub = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      sub.setAttribute('x', loc.x);
      sub.setAttribute('y', loc.y + 13);
      sub.setAttribute('text-anchor', 'middle');
      sub.setAttribute('fill', textFill);
      sub.setAttribute('font-family', 'Rubik, sans-serif');
      sub.setAttribute('font-size', '9.5');
      sub.textContent = loc.name.split(' ')[0];

      g.appendChild(rect);
      g.appendChild(label);
      g.appendChild(sub);
      group.appendChild(g);
    });
  }

  function selectLocation(id) {
    selectedLocId = id;
    const loc = locations.find(l => l.id === id);
    if (!loc) return;
    document.getElementById('selLocCode').textContent = loc.code;
    document.getElementById('selLocName').textContent = loc.name;
    document.getElementById('selLocDesc').textContent = loc.desc;
    document.getElementById('selLocMeta').textContent = loc.hours + ' · ' + loc.facilities.join(' · ');
    renderMapPins();
  }

  function computeRoute() {
    const fromLoc = locations.find(l => l.id === fromId);
    const toLoc = locations.find(l => l.id === toId);
    const err = document.getElementById('routeErrorMsg');
    if (!fromLoc || !toLoc) return;

    if (fromId === toId) {
      err.textContent = 'Please choose two different locations for walking directions.';
      err.classList.remove('hidden');
      document.getElementById('routeLine').setAttribute('d', '');
      renderMapPins();
      return;
    }

    err.classList.add('hidden');
    const midX = fromLoc.x;
    const midY = toLoc.y;
    const d = `M ${fromLoc.x} ${fromLoc.y} L ${midX} ${midY} L ${toLoc.x} ${toLoc.y}`;
    document.getElementById('routeLine').setAttribute('d', d);

    const distPx = Math.abs(fromLoc.x - toLoc.x) + Math.abs(fromLoc.y - toLoc.y);
    const meters = Math.max(60, Math.round(distPx * 0.55));
    const mins = Math.max(1, Math.round(meters / 75));

    document.getElementById('routeSummaryTitle').textContent = fromLoc.name + ' → ' + toLoc.name;
    document.getElementById('routeDistanceBadge').textContent = '~' + mins + ' min · ' + meters + 'm';

    const steps = [];
    steps.push('Start at ' + fromLoc.name + ' (' + fromLoc.code + ').');
    if (fromLoc.y !== toLoc.y) {
      const dirY = toLoc.y < fromLoc.y ? 'north' : 'south';
      const roadLabel = toLoc.y === 240 ? 'central cross-path' : toLoc.y < 240 ? 'academic row' : 'south campus road';
      steps.push('Walk ' + dirY + ' along the paved walkway toward the ' + roadLabel + '.');
    }
    if (fromLoc.x !== toLoc.x) {
      const dirX = toLoc.x > fromLoc.x ? 'east' : 'west';
      steps.push('Turn ' + dirX + ' past the Central Campus Quad.');
    }
    steps.push('Arrive at ' + toLoc.name + ' (' + toLoc.hours + ').');

    const list = document.getElementById('routeStepsList');
    list.innerHTML = '';
    steps.forEach(s => {
      const li = document.createElement('li');
      li.textContent = s;
      list.appendChild(li);
    });
    renderMapPins();
  }

  function renderLocationsGrid() {
    const filtered = locations.filter(matchesFilter);
    renderMapPins();

    document.getElementById('locationCountLabel').textContent = filtered.length + ' location' + (filtered.length === 1 ? '' : 's');
    const grid = document.getElementById('locationsGrid');
    grid.innerHTML = '';

    if (filtered.length === 0) {
      grid.innerHTML = '<div class="md:col-span-2 xl:col-span-4 p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-low text-center font-body text-body-md text-light-on-surface-variant">No campus locations match that search. Try clearing the filter.</div>';
      return;
    }

    filtered.forEach(loc => {
      const card = document.createElement('article');
      card.className = 'bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full';

      const badges = loc.facilities
        .map(f => `<span class="font-body text-label-sm px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface-variant">${Store.escapeHtml(f)}</span>`)
        .join('');

      card.innerHTML = `
        <div class="flex flex-col gap-gutter-sm">
          <div class="flex items-start justify-between gap-gutter-sm">
            <div class="flex items-center gap-gutter-sm min-w-0">
              <div class="w-9 h-9 rounded bg-light-surface-variant text-light-on-surface-variant flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">${Store.escapeHtml(loc.icon)}</span>
              </div>
              <div class="min-w-0">
                <h3 class="font-headline text-title-md text-light-on-surface leading-snug">${Store.escapeHtml(loc.name)}</h3>
                <p class="font-mono text-mono-sm text-light-on-surface-variant">${Store.escapeHtml(loc.code)} · ${Store.escapeHtml(loc.hours)}</p>
              </div>
            </div>
          </div>
          <p class="font-body text-body-sm text-light-on-surface-variant">${Store.escapeHtml(loc.desc)}</p>
          <div class="flex flex-wrap gap-gutter-xs">${badges}</div>
        </div>
      `;

      const footer = document.createElement('div');
      footer.className = 'flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant';

      const inspectBtn = document.createElement('button');
      inspectBtn.type = 'button';
      inspectBtn.className = 'font-body text-label-sm text-light-primary hover:underline';
      inspectBtn.textContent = 'Show on map';
      inspectBtn.addEventListener('click', () => {
        selectLocation(loc.id);
        document.getElementById('campus-map-section').scrollIntoView({ behavior: 'smooth' });
      });

      const navBtn = document.createElement('button');
      navBtn.type = 'button';
      navBtn.className = 'px-gutter-sm py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-body text-label-sm hover:opacity-90';
      navBtn.textContent = 'Route here';
      navBtn.addEventListener('click', () => {
        toId = loc.id;
        toSelect.value = loc.id;
        selectLocation(loc.id);
        computeRoute();
        document.getElementById('campus-map-section').scrollIntoView({ behavior: 'smooth' });
      });

      footer.appendChild(inspectBtn);
      footer.appendChild(navBtn);
      card.appendChild(footer);
      grid.appendChild(card);
    });
  }

  // Event Listeners
  document.getElementById('locationSearchInput').addEventListener('input', e => {
    searchQuery = e.target.value;
    renderLocationsGrid();
  });

  document.querySelectorAll('.cat-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      document.querySelectorAll('.cat-filter-btn').forEach(b => {
        b.className = b === btn
          ? 'cat-filter-btn px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-body text-label-sm'
          : 'cat-filter-btn px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant font-body text-label-sm';
      });
      renderLocationsGrid();
    });
  });

  document.querySelectorAll('.quick-loc-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.quickLoc;
      selectLocation(id);
      toId = id;
      toSelect.value = id;
      if (fromId === toId) {
        const alt = id === 'gate' ? 'lhc' : 'gate';
        fromId = alt;
        fromSelect.value = alt;
      }
      computeRoute();
    });
  });

  document.getElementById('setAsDestinationBtn').addEventListener('click', () => {
    toId = selectedLocId;
    toSelect.value = selectedLocId;
    computeRoute();
  });

  const setOriginBtn = document.getElementById('setAsOriginBtn');
  if (setOriginBtn) {
    setOriginBtn.addEventListener('click', () => {
      fromId = selectedLocId;
      fromSelect.value = selectedLocId;
      computeRoute();
    });
  }

  document.getElementById('swapRouteBtn').addEventListener('click', () => {
    const prevFrom = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = prevFrom;
    fromId = fromSelect.value;
    toId = toSelect.value;
    computeRoute();
  });

  document.getElementById('directionsForm').addEventListener('submit', e => {
    e.preventDefault();
    fromId = fromSelect.value;
    toId = toSelect.value;
    computeRoute();
  });

  document.addEventListener('cp:theme-changed', () => {
    applySvgTheme();
    renderMapPins();
  });

  // Demo Contacts & Call Simulator
  let callTimerInterval = null;
  let callConnectTimeout = null;
  let activeCallContact = null;

  function formatCallTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function closeDemoCallModal() {
    if (callTimerInterval) {
      clearInterval(callTimerInterval);
      callTimerInterval = null;
    }
    if (callConnectTimeout) {
      clearTimeout(callConnectTimeout);
      callConnectTimeout = null;
    }
    const modal = document.getElementById('demoCallModal');
    if (modal) modal.classList.add('hidden');
  }

  function openDemoCallModal(contact) {
    const modal = document.getElementById('demoCallModal');
    if (!modal) return;
    closeDemoCallModal();
    activeCallContact = contact;

    document.getElementById('demoCallTitle').textContent = contact.name;
    document.getElementById('demoCallSub').textContent = contact.ext + ' · ' + contact.location;
    const statusEl = document.getElementById('demoCallStatus');
    const timerEl = document.getElementById('demoCallTimer');
    const msgEl = document.getElementById('demoCallMessage');
    const quickWrap = document.getElementById('demoCallQuickActions');

    statusEl.textContent = 'Connecting...';
    statusEl.className = 'font-body text-label-lg text-warning';
    timerEl.textContent = '00:00';
    msgEl.textContent = 'Dialing ' + contact.ext + ' (' + contact.name + ')...';

    const presets = contact.id === 'ec1'
      ? ['Request Night Escort', 'Report Lost ID Card', 'Gate Pass Help']
      : contact.id === 'ec2'
        ? ['Request First Aid', 'Request Campus Ambulance', 'Clinic Hours']
        : contact.id === 'ec4'
          ? ['Report Lab Hazard', 'Fire Drill Info']
          : ['Schedule Help', 'Locate Classroom', 'Callback Request'];

    quickWrap.innerHTML = '';
    presets.forEach(label => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-body text-label-sm';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        msgEl.textContent = 'Demo dispatch received: "' + label + '" logged for ' + contact.name + ' (' + contact.location + ').';
        Shell.showToast('Sent demo request: ' + label);
      });
      quickWrap.appendChild(btn);
    });

    const routeBtn = document.getElementById('demoCallRouteBtn');
    if (routeBtn) {
      routeBtn.classList.toggle('hidden', !contact.locId);
    }

    modal.classList.remove('hidden');
    document.getElementById('endDemoCallBtn').focus();

    let seconds = 0;
    callConnectTimeout = setTimeout(() => {
      statusEl.textContent = 'Connected (Demo)';
      statusEl.className = 'font-body text-label-lg text-success';
      msgEl.textContent = contact.desc || ('Connected to ' + contact.name + ' desk at ' + contact.location + '.');
      callTimerInterval = setInterval(() => {
        seconds += 1;
        timerEl.textContent = formatCallTime(seconds);
      }, 1000);
    }, 850);
  }

  function copyContactExt(contact) {
    const text = contact.name + ' — ' + contact.ext + (contact.phone ? ' (' + contact.phone + ')' : '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        Shell.showToast('Copied: ' + contact.ext);
      }).catch(() => {
        Shell.showToast(contact.name + ': ' + contact.ext);
      });
    } else {
      Shell.showToast(contact.name + ': ' + contact.ext);
    }
  }

  function renderContacts() {
    const list = document.getElementById('emergencyContactsList');
    if (!list) return;
    list.innerHTML = '';

    contacts.forEach(contact => {
      const li = document.createElement('li');
      li.className = 'p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col justify-between gap-gutter-sm';

      const top = document.createElement('div');
      top.className = 'flex items-start justify-between gap-gutter-xs';
      top.innerHTML = `
        <div class="min-w-0">
          <p class="font-body text-label-lg text-light-on-surface truncate">${Store.escapeHtml(contact.name)}</p>
          <p class="font-mono text-mono-sm ${contact.urgent ? 'text-light-error' : 'text-light-on-surface-variant'} tabular-nums">${Store.escapeHtml(contact.ext)} · ${Store.escapeHtml(contact.location)}</p>
        </div>
      `;

      if (contact.custom) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.setAttribute('aria-label', 'Delete contact ' + contact.name);
        delBtn.className = 'w-6 h-6 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-error shrink-0';
        delBtn.innerHTML = '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>';
        delBtn.addEventListener('click', () => {
          contacts = contacts.filter(c => c.id !== contact.id);
          Store.safeSet(Store.KEYS.CONTACTS, contacts);
          renderContacts();
          Shell.showToast('Contact removed');
        });
        top.appendChild(delBtn);
      }

      const actions = document.createElement('div');
      actions.className = 'flex flex-wrap items-center gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant';

      const callBtn = document.createElement('button');
      callBtn.type = 'button';
      callBtn.className = 'inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-body text-label-sm';
      callBtn.innerHTML = '<span class="material-symbols-outlined text-[15px]" aria-hidden="true">call</span><span>Call</span>';
      callBtn.addEventListener('click', () => openDemoCallModal(contact));

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.title = 'Copy extension';
      copyBtn.className = 'inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-body text-label-sm';
      copyBtn.innerHTML = '<span class="material-symbols-outlined text-[15px]" aria-hidden="true">content_copy</span><span>Copy</span>';
      copyBtn.addEventListener('click', () => copyContactExt(contact));

      actions.appendChild(callBtn);
      actions.appendChild(copyBtn);

      if (contact.locId && locations.some(l => l.id === contact.locId)) {
        const mapBtn = document.createElement('button');
        mapBtn.type = 'button';
        mapBtn.title = 'Locate on sample campus map';
        mapBtn.className = 'inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-secondary hover:bg-light-surface-container font-body text-label-sm';
        mapBtn.innerHTML = '<span class="material-symbols-outlined text-[15px]" aria-hidden="true">location_on</span><span>Map</span>';
        mapBtn.addEventListener('click', () => {
          selectLocation(contact.locId);
          toId = contact.locId;
          toSelect.value = contact.locId;
          if (fromId === toId) {
            fromId = contact.locId === 'gate' ? 'lhc' : 'gate';
            fromSelect.value = fromId;
          }
          computeRoute();
          document.getElementById('campus-map-section').scrollIntoView({ behavior: 'smooth' });
        });
        actions.appendChild(mapBtn);
      }

      li.appendChild(top);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  const demoCallModal = document.getElementById('demoCallModal');
  if (demoCallModal) {
    document.getElementById('closeDemoCallBtn').addEventListener('click', closeDemoCallModal);
    document.getElementById('endDemoCallBtn').addEventListener('click', () => {
      const name = activeCallContact ? activeCallContact.name : 'contact';
      closeDemoCallModal();
      Shell.showToast('Demo call ended with ' + name);
    });
    demoCallModal.addEventListener('click', e => {
      if (e.target === demoCallModal) closeDemoCallModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !demoCallModal.classList.contains('hidden')) closeDemoCallModal();
    });
    document.getElementById('demoCallRouteBtn').addEventListener('click', () => {
      if (!activeCallContact || !activeCallContact.locId) return;
      const targetLoc = activeCallContact.locId;
      closeDemoCallModal();
      selectLocation(targetLoc);
      toId = targetLoc;
      toSelect.value = targetLoc;
      if (fromId === toId) {
        fromId = targetLoc === 'gate' ? 'lhc' : 'gate';
        fromSelect.value = fromId;
      }
      computeRoute();
      document.getElementById('campus-map-section').scrollIntoView({ behavior: 'smooth' });
    });
  }

  const toggleContactBtn = document.getElementById('toggleContactFormBtn');
  if (toggleContactBtn) {
    const addContactForm = document.getElementById('addContactForm');
    toggleContactBtn.addEventListener('click', () => {
      addContactForm.classList.toggle('hidden');
      addContactForm.classList.toggle('flex');
    });
    document.getElementById('cancelContactBtn').addEventListener('click', () => {
      addContactForm.classList.add('hidden');
      addContactForm.classList.remove('flex');
      document.getElementById('contactErrorMsg').classList.add('hidden');
    });
    addContactForm.addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('contactNameInput').value.trim();
      const ext = document.getElementById('contactExtInput').value.trim();
      const loc = document.getElementById('contactLocInput').value.trim();
      const locId = document.getElementById('contactMapPinInput').value;
      const err = document.getElementById('contactErrorMsg');
      if (!name || !ext || !loc) {
        err.textContent = 'Please fill in contact name, extension/phone, and desk location.';
        err.classList.remove('hidden');
        return;
      }
      err.classList.add('hidden');
      contacts.push({
        id: 'ec' + Date.now(),
        name,
        ext,
        location: loc,
        locId,
        urgent: false,
        custom: true,
        desc: 'Custom campus contact at ' + loc + '.'
      });
      Store.safeSet(Store.KEYS.CONTACTS, contacts);
      e.target.reset();
      if (contactMapPinInput) contactMapPinInput.value = 'admin';
      addContactForm.classList.add('hidden');
      addContactForm.classList.remove('flex');
      renderContacts();
      Shell.showToast('Added contact: ' + name);
    });
  }

  applySvgTheme();
  selectLocation(selectedLocId);
  computeRoute();
  renderLocationsGrid();
  renderContacts();
})();

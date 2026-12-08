(function (global) {
  const KEYS = {
    PROFILE: 'cp_profile_v1',
    TASKS: 'cp_tasks_v1',
    TIMETABLE: 'cp_timetable_v1',
    DEADLINES: 'cp_deadlines_v1',
    STUDY: 'cp_study_v1',
    EVENTS: 'cp_events_v1',
    SUBJECTS: 'campus_pulse_subjects_v1',
    ATT_TARGET: 'cp_att_target_v1',
    GPA: 'cp_gpa_v1',
    CONTACTS: 'cp_contacts_v1',
    THEME: 'cp_theme_v1'
  };

  const DEFAULTS = {
    profile: {
      name: 'Aarav Mehta',
      department: 'Computer Science & Engineering',
      year: '3rd Year · Sem 6'
    },
    tasks: [
      { id: 't1', title: 'Complete DBMS Normalization worksheet', priority: 'High', completed: true },
      { id: 't2', title: 'Review Operating Systems deadlock slides', priority: 'Medium', completed: false },
      { id: 't3', title: 'Submit Computer Networks Wireshark lab', priority: 'High', completed: false },
      { id: 't4', title: 'Solve 3 dynamic programming problems', priority: 'Low', completed: true }
    ],
    timetable: {
      Mon: [
        { id: 'c1', subject: 'Data Structures & Algorithms', time: '09:00 AM', room: 'LH-101' },
        { id: 'c2', subject: 'Operating Systems', time: '10:30 AM', room: 'LH-204' },
        { id: 'c3', subject: 'Database Management Lab', time: '02:00 PM', room: 'Lab-3' }
      ],
      Tue: [
        { id: 'c4', subject: 'Computer Networks', time: '09:30 AM', room: 'LH-108' },
        { id: 'c5', subject: 'Software Engineering', time: '11:30 AM', room: 'LH-202' }
      ],
      Wed: [
        { id: 'c6', subject: 'Data Structures & Algorithms', time: '09:00 AM', room: 'LH-101' },
        { id: 'c7', subject: 'Operating Systems Lab', time: '01:30 PM', room: 'Lab-2' }
      ],
      Thu: [
        { id: 'c8', subject: 'Computer Networks', time: '10:00 AM', room: 'LH-108' },
        { id: 'c9', subject: 'Database Management', time: '12:00 PM', room: 'LH-105' }
      ],
      Fri: [
        { id: 'c10', subject: 'Software Engineering', time: '09:00 AM', room: 'LH-202' },
        { id: 'c11', subject: 'Placement Aptitude Seminar', time: '03:00 PM', room: 'Auditorium' }
      ]
    },
    deadlines: [
      { id: 'd1', title: 'ER Diagram & Schema Design', subject: 'DBMS', dueDate: '2026-12-09', reminder: true, submitted: false },
      { id: 'd2', title: 'Socket Programming Report', subject: 'Networks', dueDate: '2026-12-12', reminder: true, submitted: false },
      { id: 'd3', title: 'SRS Document Draft', subject: 'Software Eng.', dueDate: '2026-12-16', reminder: false, submitted: false }
    ],
    study: [
      { id: 's1', topic: 'OS Process Synchronization', time: '05:30 PM', duration: 45, done: false },
      { id: 's2', topic: 'DSA Trees & Heaps Revision', time: '07:00 PM', duration: 60, done: true }
    ],
    events: [
      { id: 'e1', title: 'Winter Hackathon Kickoff', date: 'Dec 11 · 04:00 PM', venue: 'Innovation Hub', locId: 'labs', category: 'Technical', rsvp: true },
      { id: 'e2', title: 'Alumni Placement Panel', date: 'Dec 14 · 11:00 AM', venue: 'Main Auditorium', locId: 'lhc', category: 'Career', rsvp: false },
      { id: 'e3', title: 'Inter-Department Chess Open', date: 'Dec 18 · 02:30 PM', venue: 'Student Center', locId: 'sports', category: 'Sports', rsvp: false }
    ],
    subjects: [
      { id: 'sub1', name: 'Data Structures & Algorithms', total: 26, attended: 22 },
      { id: 'sub2', name: 'Operating Systems', total: 24, attended: 16 },
      { id: 'sub3', name: 'Database Management', total: 22, attended: 19 },
      { id: 'sub4', name: 'Computer Networks', total: 20, attended: 17 },
      { id: 'sub5', name: 'Software Engineering', total: 18, attended: 14 }
    ],
    attTarget: 75,
    gpa: {
      scale: '10',
      prevCredits: 84,
      prevCgpa: 8.35,
      courses: [
        { id: 'g1', name: 'Data Structures & Algorithms', credits: 4, grade: 'O' },
        { id: 'g2', name: 'Operating Systems', credits: 4, grade: 'A' },
        { id: 'g3', name: 'Database Management', credits: 4, grade: 'A+' },
        { id: 'g4', name: 'Computer Networks', credits: 3, grade: 'A+' },
        { id: 'g5', name: 'Software Engineering', credits: 3, grade: 'A' }
      ]
    },
    contacts: [
      { id: 'ec1', name: 'Campus Security', ext: 'Ext. 100', phone: '+91-000-0100', location: 'Main Gate', locId: 'gate', urgent: true, desc: '24/7 campus patrol, gate security, and night walk escort.' },
      { id: 'ec2', name: 'Medical Center', ext: 'Ext. 108', phone: '+91-000-0108', location: 'East Wing', locId: 'medical', urgent: true, desc: 'Duty nurse, first-aid clinic, and campus ambulance dispatch.' },
      { id: 'ec3', name: 'First-Year Helpdesk', ext: 'Ext. 204', phone: '+91-000-0204', location: 'Admin Block', locId: 'admin', urgent: false, desc: 'Orientation support, ID cards, timetable & classroom help.' },
      { id: 'ec4', name: 'Fire & Safety', ext: 'Ext. 101', phone: '+91-000-0101', location: '24/7 Desk', locId: 'gate', urgent: true, desc: 'Fire alarm response, lab safety, and emergency evacuation.' }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function safeGet(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : clone(fallback);
    } catch (e) {
      return clone(fallback);
    }
  }

  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      // Ignore storage quota or private-mode errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    return String(name || '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(w => (w[0] ? w[0].toUpperCase() : ''))
      .join('') || 'ST';
  }

  const GRADE_POINTS_10 = { O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, C: 5, P: 4, F: 0 };
  const GRADE_POINTS_4 = { A: 4.0, 'A-': 3.7, 'B+': 3.3, B: 3.0, 'B-': 2.7, 'C+': 2.3, C: 2.0, D: 1.0, F: 0.0 };

  function getGradeMap(scale) {
    return scale === '4' ? GRADE_POINTS_4 : GRADE_POINTS_10;
  }

  function calcGpaSummary(gpaData) {
    const scale = gpaData && gpaData.scale === '4' ? '4' : '10';
    const map = getGradeMap(scale);
    const courses = Array.isArray(gpaData && gpaData.courses) ? gpaData.courses : [];
    let semCredits = 0;
    let semPoints = 0;
    courses.forEach(c => {
      const cr = Math.max(0, Number(c.credits) || 0);
      const pts = Object.prototype.hasOwnProperty.call(map, c.grade) ? map[c.grade] : 0;
      semCredits += cr;
      semPoints += cr * pts;
    });
    const sgpa = semCredits > 0 ? semPoints / semCredits : 0;
    const prevCredits = Math.max(0, Number(gpaData && gpaData.prevCredits) || 0);
    const prevCgpa = Math.max(0, Number(gpaData && gpaData.prevCgpa) || 0);
    const totalCredits = prevCredits + semCredits;
    const cgpa = totalCredits > 0 ? (prevCredits * prevCgpa + semPoints) / totalCredits : 0;
    return { scale, semCredits, sgpa, totalCredits, cgpa, courseCount: courses.length };
  }

  function calcSubjectAdvice(attended, total, targetPct) {
    const target = Math.min(95, Math.max(50, Number(targetPct) || 75));
    const ratio = target / 100;
    if (total === 0) {
      return { pct: 100, isLow: false, needed: 0, canMiss: 0, target, msg: 'No lectures conducted yet.' };
    }
    const pct = (attended / total) * 100;
    if (pct < target) {
      const needed = Math.ceil((ratio * total - attended) / (1 - ratio));
      return {
        pct,
        isLow: true,
        needed,
        canMiss: 0,
        target,
        msg: 'Attend the next ' + needed + ' consecutive lecture' + (needed === 1 ? '' : 's') + ' to reach ' + target + '%.'
      };
    }
    const canMiss = Math.floor((attended - ratio * total) / ratio);
    if (canMiss <= 0) {
      return {
        pct,
        isLow: false,
        needed: 0,
        canMiss: 0,
        target,
        msg: 'Right at ' + target + '% — avoid missing the next lecture.'
      };
    }
    return {
      pct,
      isLow: false,
      needed: 0,
      canMiss,
      target,
      msg: 'You can miss up to ' + canMiss + ' lecture' + (canMiss === 1 ? '' : 's') + ' while staying ≥ ' + target + '%.'
    };
  }

  function calcAttendanceSummary(subjects, targetPct) {
    const target = Math.min(95, Math.max(50, Number(targetPct) || 75));
    let totalSum = 0;
    let attendedSum = 0;
    let riskList = [];
    let safeCount = 0;

    subjects.forEach(s => {
      const total = Number(s.total) || 0;
      const attended = Number(s.attended) || 0;
      totalSum += total;
      attendedSum += attended;
      const pct = total > 0 ? (attended / total) * 100 : 100;
      if (pct < target) {
        riskList.push({ name: s.name, pct });
      } else {
        safeCount += 1;
      }
    });

    const overallPct = totalSum > 0 ? (attendedSum / totalSum) * 100 : 100;
    return {
      totalSum,
      attendedSum,
      overallPct,
      riskList,
      safeCount,
      subjectCount: subjects.length,
      target
    };
  }

  function exportAllData() {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        profile: safeGet(KEYS.PROFILE, DEFAULTS.profile),
        tasks: safeGet(KEYS.TASKS, DEFAULTS.tasks),
        timetable: safeGet(KEYS.TIMETABLE, DEFAULTS.timetable),
        deadlines: safeGet(KEYS.DEADLINES, DEFAULTS.deadlines),
        study: safeGet(KEYS.STUDY, DEFAULTS.study),
        events: safeGet(KEYS.EVENTS, DEFAULTS.events),
        subjects: safeGet(KEYS.SUBJECTS, DEFAULTS.subjects),
        attTarget: safeGet(KEYS.ATT_TARGET, DEFAULTS.attTarget),
        gpa: safeGet(KEYS.GPA, DEFAULTS.gpa),
        contacts: safeGet(KEYS.CONTACTS, DEFAULTS.contacts)
      }
    };
  }

  function importAllData(payload) {
    const d = payload && payload.data ? payload.data : payload;
    if (!d || typeof d !== 'object') return false;
    if (d.profile) safeSet(KEYS.PROFILE, d.profile);
    if (Array.isArray(d.tasks)) safeSet(KEYS.TASKS, d.tasks);
    if (d.timetable && typeof d.timetable === 'object') safeSet(KEYS.TIMETABLE, d.timetable);
    if (Array.isArray(d.deadlines)) safeSet(KEYS.DEADLINES, d.deadlines);
    if (Array.isArray(d.study)) safeSet(KEYS.STUDY, d.study);
    if (Array.isArray(d.events)) safeSet(KEYS.EVENTS, d.events);
    if (Array.isArray(d.subjects)) safeSet(KEYS.SUBJECTS, d.subjects);
    if (typeof d.attTarget === 'number') safeSet(KEYS.ATT_TARGET, d.attTarget);
    if (d.gpa && typeof d.gpa === 'object') safeSet(KEYS.GPA, d.gpa);
    if (Array.isArray(d.contacts)) safeSet(KEYS.CONTACTS, d.contacts);
    return true;
  }

  function resetAllData() {
    safeSet(KEYS.PROFILE, clone(DEFAULTS.profile));
    safeSet(KEYS.TASKS, clone(DEFAULTS.tasks));
    safeSet(KEYS.TIMETABLE, clone(DEFAULTS.timetable));
    safeSet(KEYS.DEADLINES, clone(DEFAULTS.deadlines));
    safeSet(KEYS.STUDY, clone(DEFAULTS.study));
    safeSet(KEYS.EVENTS, clone(DEFAULTS.events));
    safeSet(KEYS.SUBJECTS, clone(DEFAULTS.subjects));
    safeSet(KEYS.ATT_TARGET, DEFAULTS.attTarget);
    safeSet(KEYS.GPA, clone(DEFAULTS.gpa));
    safeSet(KEYS.CONTACTS, clone(DEFAULTS.contacts));
  }

  global.CampusPulseStore = {
    KEYS,
    DEFAULTS,
    safeGet,
    safeSet,
    escapeHtml,
    initials,
    getGradeMap,
    calcGpaSummary,
    calcSubjectAdvice,
    calcAttendanceSummary,
    exportAllData,
    importAllData,
    resetAllData
  };
})(window);

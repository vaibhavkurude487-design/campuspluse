# CampusPulse — Unified Smart Campus Portal

CampusPulse brings daily student tasks, class timetables, assignment deadlines, study sessions, 75% attendance tracking, and sample campus navigation into one cohesive web portal with instant `localStorage` persistence and light/dark theme support.

## Project Structure
- `index.html` — Smart Student Dashboard (tasks, timetable, deadlines, study planner + focus timer, events)
- `attendance.html` — Smart Attendance Management System (custom target %, undo history, what-if simulator)
- `navigation.html` — Smart Campus Navigation System (Sample Campus Map, synced search/category pins, walking routes)
- `gpa.html` — GPA & Grade Planner (10.0 / 4.0 scale, live SGPA & CGPA projection, target estimator)
- `tailwind.config.js` — Shared CampusPulse design tokens
- `css/styles.css` — Shared custom styles and dark mode token mapping
- `js/store.js` — Shared `localStorage` persistence, defaults, attendance/GPA math, and JSON export/import
- `js/shell.js` — Shared navigation drawer, theme switcher, profile & backup modal, and toasts
- `js/dashboard.js`, `js/attendance.js`, `js/navigation.js`, `js/gpa.js` — Page-specific interactivity

## How to Run
1. Open `index.html` directly in your browser, **or**
2. Run a static server from the project root:
   - `npx serve .`
   - or VS Code **Live Server** (`ritwickdey.LiveServer`) on `index.html`.

## Problem Statement
Students juggle attendance rules, deadlines, GPA goals and campus navigation across scattered tools, and new students struggle to find their way around campus.

## Chosen Vertical
Campus Environment

## Solution
CampusPulse is a single portal that combines a student dashboard (tasks, timetable, deadlines, study planner), an attendance tracker with a 75% target and what-if simulator, a GPA and grade planner, and a campus navigation map.

## Approach
Built as a lightweight multi-page web app with shared design tokens, shared storage logic and page-specific scripts, so it works instantly with no setup or backend.

## Tech Stack
HTML, CSS, JavaScript, Tailwind CSS, browser localStorage

## Assumptions
- Data is stored in the user's browser (localStorage), so it is private to each device.
- Campus map locations and timetable data are sample data.
- No real login is used; a demo profile is assumed.

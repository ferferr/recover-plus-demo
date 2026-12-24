# Recover+ — Bilingual Booking & Scheduling Web App (Demo)

A dual-mode (client & owner) booking web application built for a sports and deep tissue massage service in Bintulu, Sarawak. Designed to replace manual WhatsApp scheduling with real-time slot availability, deposit holds, and simple owner management.

> **Demo Notice:** This repository uses local mock data (`USE_LOCAL_MOCK = true`) so anyone can test both the client booking flow and the owner dashboard safely without affecting real schedules or customer details. Owner authentication is bypassed in this local demo mode.

## Key Features

### Client View
- **Service & location selection** — Choose between Deep Tissue (90 mins) and Sports Massage (60 mins), select a station location (Kidurong / Jepak), or opt for outcall service.
- **Live slot picker** — View available dates and time slots, with past or fully booked/blocked days clearly marked.
- **Hold & manage booking** — Hold a slot with a deposit notice and manage existing bookings from the **My booking** tab.
- **Bilingual (EN / BM)** — Instant English / Bahasa Melayu toggle covering static UI text, placeholders, modals, error messages, and pre-filled WhatsApp templates.

### Owner Dashboard
- **Schedule overview** — View the upcoming 14-day schedule at a glance, showing booked counts and closed days.
- **Manual booking & blocking** — Add bookings for clients, block whole days, or block specific hours with private notes.
- **Search & rules** — Search bookings by ID, name, or phone number, and view the booking rules enforced by the system.
- **Real-time sync** — Blocking a day immediately updates both the owner and client calendars to show **Closed**.

## Production Architecture Note
The live production version integrates **Firebase Authentication** and **Cloud Firestore**, using `runTransaction()` with a dedicated `busy_slots` collection to prevent double-bookings and race conditions.

## Tech Stack
- **Frontend:** Vanilla JavaScript, HTML5, CSS3
- **Backend / Database (Production):** Firebase Auth & Cloud Firestore
- **Hosting:** Netlify

## Known Limitations & Future Improvements
- **All in one file:** All the JavaScript logic is kept inside a single file, which could be split up later to make it easier to maintain.
- **Slow first load in demo mode:** The fake example bookings might take a quick second to show up the very first time you open the page.
- **No login in demo mode:** Owner login is turned off here so anyone can test the dashboard freely.

## Feedback & Contributions
If you spot anything that can be fixed, refactored, or improved—whether it's code structure, UI/UX, or security—feel free to open an issue, submit a pull request, or let me know!

## Author
**Fernandas Anggit Anak Japar**  
Software Engineering Student, Universiti Malaysia Sarawak (UNIMAS)

# CalDeck — Eng Amer Karim

A calendar that does the date maths properly: month grid, recurring events with real rules,
an agenda per day, ICS export with RRULE, and a TV mode that fills a screen with today.

- **Live (GitHub Pages):** https://amerkarim114-hab.github.io/CalDeck/
- **Live (Vercel):** https://caldeck-ak.vercel.app/
- **Author:** Eng Amer Karim — https://eng-amer-karim.vercel.app/

## What it does

| Area | Detail |
| --- | --- |
| Month grid | Six weeks, Saturday-first, today and the selected day highlighted, up to three events per cell |
| Recurrence | Once, daily, weekly (same weekday) and monthly (same day, clamped to the month's last day) |
| Agenda | Every event for the selected day, sorted by time, with duration and repeat rule |
| ICS export | RFC 5545 file with `UID`, `DTSTART`, `DTEND`, `SUMMARY` and `RRULE`, ready for Google or Apple Calendar |
| TV mode | Full-screen clock with the date and today's events, refreshed every 15 seconds |
| Storage | Events live in `localStorage` on the device; nothing is uploaded |
| UI | Arabic/English (RTL/LTR), dark and light theme |

## The date maths that matters

- **Month-end recurrence**: an event on the 31st happens on the 28th in February, then back to the 31st in March. `addMonths` and `occursOn` both clamp instead of overflowing.
- **Week numbers**: ISO 8601 (the week containing the first Thursday).
- **Grid alignment**: the first week starts on the weekday before the 1st, so the grid always has 42 cells.
- **ICS times**: `DTEND` is derived from `DTSTART` plus the duration in minutes, so an event never ends before it starts.

## Run locally

```bash
python3 -m http.server 8080
```

## Structure

```
index.html            calendar UI
docs.html             documentation (Arabic)
assets/calendar.js    month grid, recurrence, ICS, week numbers (pure functions)
assets/app.js         rendering, agenda, TV mode, persistence
assets/app.css        design system
assets/amer.png       project author
```

Built and maintained by Eng Amer Karim.

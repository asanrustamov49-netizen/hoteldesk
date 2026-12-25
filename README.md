<div align="center">

<img src="src/app/icon.svg" alt="" width="72">

# HotelDesk

A front desk for two small hotels: bookings, rooms, check-in, bills, payments and guest history.

Next.js 16 · React 19 · TypeScript · PostgreSQL

[![CI](https://github.com/asanrustamov49-netizen/hoteldesk/actions/workflows/ci.yml/badge.svg)](https://github.com/asanrustamov49-netizen/hoteldesk/actions/workflows/ci.yml)

</div>

![Guest page: choose a hotel, dates and a room](docs/screenshots/guest.png)

![Board: two weeks of bookings by room](docs/screenshots/board.png)

|                                             |                                              |
| ------------------------------------------- | -------------------------------------------- |
| ![Today](docs/screenshots/today.png)        | ![Booking and bill](docs/screenshots/booking.png) |
| ![Reports](docs/screenshots/reports.png)    | ![Board on a phone](docs/screenshots/phone.png)   |

This is a portfolio project: the hotels and guests are invented, everything else works. The interface is in Russian.

## Try it in two minutes

Start as a guest: pick a hotel, dates and a room on the home page and send a request.
Then, with `DEMO_LOGIN=true`, two buttons at the bottom of the same page let you in without a password:

- **Reception:** open the board, book a free room, check the guest in, add breakfast, take the payment and check out.
- **Administrator:** confirm the request you sent to either hotel, the same daily work, plus prices, staff, reports, settings and the journal.

## What it does

- **Guest page:** free rooms and the full price for the chosen dates, no registration. A request reaches reception, one tap turns it into a booking at the price the guest saw.
- **Board:** 14 days by room, repairs and cleaning included. On a phone it becomes a list for one day.
- **Today:** arrivals, departures, rooms to clean and debts, each with its main action in one tap.
- **Notifications:** new requests, late arrivals and departures, unpaid bills. They are read from the data itself, so a finished task disappears on its own.
- **Stay:** check-in, extension, move to another room, early and late departure, no-show.
- **Bill:** nights, services, prepayments, refunds and a printable invoice. Mistakes are voided with a reason, never deleted.
- **Two hotels:** separate rooms, guests, money and staff roles, one account. Each has its own colour, so it is always clear which one is open.
- **Reports:** occupancy, average night price and daily takings by payment method.

## Decisions worth a look

- **The database forbids double booking.** An exclusion constraint on date ranges covers bookings and repairs, so two receptionists cannot take the same room even at the same moment. See [`db/migrations`](db/migrations).
- **One formula for the bill.** The balance is a view, not a stored number, so the list, the bill and the check-out can never disagree.
- **Hotels are isolated on the server.** Every read and every action starts with a session check, and the hotel comes from it, never from the browser. See [`src/modules/auth`](src/modules/auth).
- **Every change is a transaction with a journal entry.** A repeated request does not create a second booking or payment.
- **SQL without an ORM.** Versioned migrations, parameterized queries, money as `NUMERIC`, stay dates as plain days in the Bishkek time zone.
- **Nothing is more than three clicks away.** Every section is in the sidebar, the header has notifications, a new booking and a search (Ctrl K) over bookings, guests, rooms and sections, and forms live in native `<dialog>` windows. The calendar, selects and switches are custom, keyboard-friendly and add no dependencies.
- **Tested the way it is used.** Integration tests on a real PostgreSQL with parallel bookings, and Playwright for the whole stay and accessibility on a computer and a phone.

## Structure

A modular monolith. Pages call modules, modules own their SQL.

```text
src/app         routes and layouts
src/modules     auth, bookings, requests, billing, rooms, guests, desk, reports, staff, settings, audit, demo
src/components  shared interface parts
src/lib         database, dates, money, formatting
db              migrations and demo data
tests           unit, integration and browser tests
```

## Getting started

You need Node.js 22.18 or newer and a PostgreSQL database, for example a free one on Neon.

```bash
git clone https://github.com/asanrustamov49-netizen/hoteldesk.git
cd hoteldesk
npm install
cp .env.example .env.local
```

| Variable                | Purpose                                                              |
| ----------------------- | -------------------------------------------------------------------- |
| `DATABASE_URL`          | PostgreSQL connection string (pooled on Neon)                        |
| `DATABASE_URL_UNPOOLED` | Direct connection string of the same database, for migrations        |
| `DEMO_LOGIN`            | `true` lets anyone in with the demo buttons. Only for demo data      |
| `CRON_SECRET`           | Protects the daily reset of the demo hotels, only needed when hosted |

```bash
npm run db:migrate
npm run db:seed        # demo hotels, guests and bookings around today
npm run admin:create   # optional: your own administrator
npm run dev
```

`npm run db:reset` restores the demo hotels.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run test:integration   # needs .env.test.local with a SEPARATE database: tests erase it
npm run build
npm run test:e2e           # the built site in Chrome, on the same test database
```

# 福来点餐系统 · Bilingual Restaurant Ordering System

A clean, production-oriented **QR-code restaurant ordering** web app with a
customer ordering flow, a real-time kitchen dashboard, and a full admin back
office. Built bilingual (中文 / English) from the data model up.

> Stack: **Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma**.
> Default database is **SQLite** for zero-config local dev; switch to
> **PostgreSQL / Supabase** with a one-line schema change (see below).

---

## ✨ Features

**Customer (no login, mobile-first)**
- Scan a table QR → menu opens at `/t/<table>` with the table number pre-filled.
- 中文 / English toggle (remembered across visits); every dish has both names + descriptions.
- Categories, search, popular ★ and spicy 🌶️ indicators, sold-out states, image placeholders.
- Item modifiers (size / spice level / add-ons / cooking preference) with required & min/max validation.
- Quantity, per-item notes ("no spicy / less salt / allergy"), order-level note.
- Cart persists per table in `localStorage`; live subtotal / tax / service charge / total.
- Order confirmation page with order number, table, status, items, and **live status polling**.

**Kitchen (login required)**
- Auto-refreshing board (6s) grouped by status: New · Accepted · Preparing · Ready, plus collapsed Completed/Cancelled.
- Large readable cards: order #, table, elapsed time, bilingual items, modifiers, notes.
- One-tap status transitions and per-item "prepared" toggles.
- ⏰ Long-wait warning (orders > 15 min flash red).

**Admin (login required, ADMIN role)**
- Overview with sales summary: total orders, revenue, average order value, most-ordered, sold-out.
- Menu management: create / edit / archive items, set price, image URL, availability (sold out), bilingual text, link modifier groups.
- Category management (create / rename / reorder / activate).
- Modifier group & option management.
- Tables & **auto-generated QR codes** per table (download PNG).
- Order history with filters (status, table, date range, keyword).
- Settings: bilingual restaurant name, logo URL, tax %, service charge %, require customer contact, default language, open/closed.

---

## 🚀 Getting started

### Prerequisites
- **Node.js 18.18+** (or 20+) and npm. _This machine did not have Node installed —
  download it from https://nodejs.org and reopen your terminal so `node`/`npm` are on PATH._

### Install & run
```bash
# 1. install dependencies
npm install

# 2. create your env file (defaults work out of the box for SQLite)
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env

# 3. create the database schema + generate the Prisma client
npm run db:push

# 4. seed sample bilingual data (menu, modifiers, tables, users, demo order)
npm run db:seed

# 5. start the dev server
npm run dev
```
Open http://localhost:3000 — the landing page links to a sample customer menu,
the kitchen board, and the admin dashboard.

### Demo logins
| Role    | Email                   | Password    |
|---------|-------------------------|-------------|
| Admin   | `admin@restaurant.com`  | `admin123`  |
| Kitchen | `kitchen@restaurant.com`| `kitchen123`|

### Try it
1. Customer: open `/t/1`, switch language, add a dish (pick spice level), place the order.
2. Kitchen: log in, open `/kitchen`, watch the new order arrive and advance its status.
3. Customer: the confirmation page updates the status automatically.
4. Admin: `/admin` → mark an item sold out, edit prices, view the table QR codes & order history.

---

## 🗄️ Switching to PostgreSQL / Supabase

1. In [`prisma/schema.prisma`](prisma/schema.prisma) change the datasource:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Put your connection string in `.env`:
   ```
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?schema=public"
   ```
3. Run `npm run db:push && npm run db:seed`.

The schema deliberately avoids enums and JSON columns and stores money as
integer cents, so it runs identically on SQLite and PostgreSQL.

---

## 🔑 Environment variables

| Variable               | Purpose                                              |
|------------------------|------------------------------------------------------|
| `DATABASE_URL`         | Prisma connection string (SQLite file or Postgres).  |
| `AUTH_SECRET`          | HMAC secret for signing session cookies (set a long random value in prod). |
| `NEXT_PUBLIC_BASE_URL` | Base URL used to build table QR links in admin.      |

See [`.env.example`](.env.example).

---

## 🏗️ Architecture notes

- **Data model** (`prisma/schema.prisma`): `Restaurant`, `RestaurantSetting`, `User`,
  `Table`, `MenuCategory`, `MenuItem`, `ModifierGroup`, `ModifierOption`,
  `MenuItemModifier`, `Order`, `OrderItem`, `OrderItemModifier`, `OrderStatusHistory`.
- **Order immutability**: `OrderItem` / `OrderItemModifier` snapshot the name and
  price at order time, so historical orders never change when the menu is edited.
- **Server-side trust**: the client cart is only a request. `src/lib/orders.ts`
  re-reads every item from the DB, re-validates availability + modifier rules,
  re-prices, and computes totals before creating an order.
- **Auth**: stateless HMAC-signed cookie sessions (`src/lib/token.ts`, Edge-safe).
  `src/middleware.ts` protects `/admin/*` (ADMIN) and `/kitchen/*` (ADMIN or KITCHEN).
  Passwords hashed with bcrypt. Customers never log in.
- **i18n**: UI strings in `src/lib/i18n.ts`; domain text stored as `*Zh` / `*En`
  columns on the rows. Easy to extend with more locales.
- **Real-time**: kitchen board and customer confirmation use lightweight polling
  (no websockets needed for a single venue; easy to swap for Supabase Realtime later).

### Project structure
```
prisma/
  schema.prisma          # data model
  seed.ts                # bilingual sample data + demo users/orders
src/
  middleware.ts          # route protection (Edge)
  lib/                   # prisma, token, session, auth, i18n, money, types, orders, menu
  components/
    customer/            # MenuBrowser, ItemModal, CartDrawer, OrderConfirmation, cart hook
    kitchen/             # KitchenBoard
    ui.tsx, LogoutButton.tsx
  app/
    page.tsx                       # dev landing
    t/[table]/                     # customer menu
    order/[id]/                    # confirmation
    kitchen/                       # kitchen dashboard
    admin/login/                   # staff login
    admin/(dash)/                  # authed admin: overview, menu, categories,
                                   #   modifiers, tables, orders, settings
    api/                           # orders, kitchen, order-items, auth
```

---

## 📦 Useful scripts
| Script             | Description                          |
|--------------------|--------------------------------------|
| `npm run dev`      | Start dev server                     |
| `npm run build`    | Production build (`prisma generate` + `next build`) |
| `npm run db:push`  | Apply schema to the database         |
| `npm run db:seed`  | Seed sample data                     |
| `npm run db:reset` | Drop, recreate and reseed (migrate reset) |
| `npm run db:studio`| Open Prisma Studio                   |

---

## 🧭 Extending toward an ERP
The schema and server-side order pipeline are intentionally structured to grow:
add payments, inventory/stock decrement on `OrderItem`, staff shifts, printer
integration, multi-restaurant tenancy (the `Restaurant` row already scopes
everything), and Supabase Realtime in place of polling.

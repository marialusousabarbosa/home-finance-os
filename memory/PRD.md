# Kontas - Personal & Shared Finance Manager (MVP)

## Problem Statement
Build a mobile-first finance app to manage personal and shared (institution) expenses & income with monthly views, categorization, payment methods, recurrence, and per-institution percentage split between participants. Auth: Google + email/password. Language: Portuguese BR. Currency: BRL.

## Architecture
- **Backend**: FastAPI + MongoDB (motor). JWT (HS256) for email/password + Emergent Google OAuth (session_token cookie). All routes prefixed `/api`.
- **Frontend**: React 19 + React Router 7 + Shadcn UI + TailwindCSS + Framer Motion + sonner toasts. Mobile-first with bottom nav, desktop side nav.
- **Design**: "Organic & Earthy" archetype - stone/cream background (#F7F5F0), Outfit (headings) + Manrope (body), terracotta/moss accents.

## Personas
- Solo user managing personal expenses
- User co-managing shared expenses (house, car, pets) with partner(s)

## Core Requirements (delivered in MVP)
- Auth: Email/password (signup, login) + Emergent Google OAuth + logout
- Transactions: CRUD with type (entrada/saida), name, category, value, due date, recurrence (mandatory). Optional: payment method (Pix/crédito/débito/dinheiro), paid date, amount paid, status, payer, notes, institution
- Categories: CRUD; cannot delete if linked to transactions; inline-create during transaction form
- Institutions: CRUD with participants (name/email + percentage); total must be 100%
- Institution detail: monthly KPIs + per-person transfer breakdown
- Credit Cards: CRUD (name, limit, closing day, due day)
- Dashboard: monthly KPIs (despesas, entradas, pago, pendente, dinheiro, crédito), diagnóstico (sobra/déficit), institution shortcuts, transaction list
- Month navigation (prev/next/current)
- Recurring transactions auto-appear every month (virtual projection)

## What's been implemented (2026-02-22)
- All backend endpoints in `/app/backend/server.py`
- All frontend pages: Login, Dashboard, Transactions, Categories, Institutions, InstitutionDetail, Cards
- Auth context with JWT + Google session support
- Patched `react-scripts/config/webpackDevServer.config.js` to be compatible with webpack-dev-server v5 (template fix)

## Backlog (P1)
- Filter transactions by category/status
- Export to CSV
- Charts (despesas por categoria) using recharts
- PWA install prompt + offline support
- Income split per person calculation card on dashboard
- Notification of due dates

## Backlog (P2)
- Multi-currency
- Recurrence patterns beyond monthly (weekly, yearly)
- Attachments (receipts) on transactions
- Settle-up suggestions for institutions

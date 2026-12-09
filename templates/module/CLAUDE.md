# Module: cartera

Example of a module's CLAUDE.md (mauricio-agents v0.10.0). Copy it to `modules/<name>/CLAUDE.md`
(or the project root while the app has a single module) and keep it short. Only Mauricio
edits it, like every CLAUDE.md.

## What it is
Portfolio follow-up: shows each customer's overdue balance and sends payment reminders with a
payment link. Users: the collections team (`gestor`), read-only managers (`consulta`).

## Contract
`modules/cartera/index.ts`: the only file other modules may import. Today it exports
`overdueSummary(customerId)`; nothing else is public.

## Data sources
- `analytics` integration (read): views `mora.v_clientes_mora`, `mora.v_pagos`. The other team
  owns them; a new view is an ADR first.
- `alianza` integration: payment status and payment links (mode decided in ADR-0NN).
- No own tables yet.

## Assistant
`modules/cartera/assistant/`: tells customers in arrears their balance and sends the payment
link. Tools: `getOverdueBalance`, `createPaymentLink`. Every figure, date and link comes from
a tool. It sends only through `messaging` (WhatsApp, purpose `collections`).

# Quickoo architecture

Quickoo is an original quick-commerce grocery application built on Next.js 15 App Router, React, TypeScript, Tailwind CSS, Supabase PostgreSQL, and optional LangChain/LangGraph AI. The app is maintained at the workspace root.

```text
Browser (Next.js client components)
  ├─ location picker ── /api/location ── PostGIS store resolver
  ├─ localStorage cart ── /api/cart/price ── server pricing + inventory
  ├─ checkout ── /api/checkout/session, /pay ── payment session + order
  └─ catalogue/search pages ── server components + Supabase queries
                                      └─ PostgreSQL (RLS, PostGIS, pgvector)
Optional AI routes ── LangChain single-step tasks / LangGraph shopping and support agents
```

## Important boundaries

- Browser state may request quantities and payment method, but the server loads prices, availability, fees, and order ownership.
- Supabase's service-role client is server-only and bypasses RLS. It must only be used after verifying the user's session and authorization.
- Public catalogue reads are constrained by the selected store's inventory. Private addresses and orders are scoped to the authenticated user.
- Payments and delivery progress are simulations. The app does not claim live payment processing or rider GPS.
- AI is optional. Catalog and order facts must come from application tools; the model cannot set prices or execute payment.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for module details and [docs/SETUP.md](docs/SETUP.md) for local setup.

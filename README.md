# mern-stripe-rescue

> A small **MERN + Stripe Checkout** sample built around the Stripe integration mistakes I see in stalled marketplace and SaaS codebases. Each pattern below is implemented in this repo, with file references.

If your Stripe integration is half-broken — webhooks not firing, customers double-charged, refunds not syncing — start here.

---

## Stack

- **Server:** Node 22 + Express 5 + TypeScript (ESM/NodeNext) + Mongoose 9 + Stripe 22
- **Client:** Vite + React 18 + TypeScript + Tailwind v4 + React Router
- **Payments:** Stripe Checkout (test mode) + webhooks
- **DB:** MongoDB (Atlas free tier works)

---

## Quick start

### 1. Install + env

```bash
git clone https://github.com/HaiderAbbas12345/mern-stripe-rescue.git
cd mern-stripe-rescue
cd server && npm install && cp .env.example .env && cd ..
cd client && npm install && cd ..
```

Edit `server/.env`:

```bash
PORT=4242
MONGODB_URI=mongodb+srv://USER:PASS@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=stripe_rescue
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
PUBLIC_APP_URL=http://localhost:5173
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...   # filled in step 3
```

### 2. Run server + client

Two terminals:

```bash
cd server && npm run dev   # http://localhost:4242
cd client && npm run dev   # http://localhost:5173
```

### 3. Forward webhooks via Stripe CLI

```bash
stripe login
stripe listen --forward-to localhost:4242/api/webhook
```

The CLI prints `whsec_...` — copy that into `STRIPE_WEBHOOK_SECRET` in `server/.env` and restart the server.

### 4. Test

Visit http://localhost:5173 → click **Buy** on a plan → use test card `4242 4242 4242 4242` (any future date, any CVC) → success page → check `/orders`.

---

## Rescue patterns

### 1. Webhook signature verification (raw body) &nbsp;`server/src/routes/webhook.ts` + `server/src/index.ts`

**Bug I see most often:** webhook handler mounted *after* `app.use(express.json())`. The JSON middleware consumes the request body, so by the time `stripe.webhooks.constructEvent` runs, the body has been re-stringified — and the signature check fails. Worse, some teams *disable* the signature check to make things "work."

**Fix:** mount the webhook router with `express.raw()` **before** `express.json()`:

```ts
// server/src/index.ts
app.use('/api/webhook', webhookRouter);   // raw body — must come first
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());                  // affects everything below
```

Then verify in the handler:

```ts
// server/src/routes/webhook.ts
event = stripe.webhooks.constructEvent(req.body, signature, secret);
```

If verification fails, the request is dropped with 400 — never trust it.

---

### 2. Idempotency keys on session creation &nbsp;`server/src/routes/checkout.ts`

**Bug I see:** user clicks Buy twice; client retries on flaky network; you create two Checkout Sessions and (depending on flow) charge them twice.

**Fix:** pass an `idempotencyKey` to Stripe. Stripe deduplicates server-side — a duplicated request with the same key returns the same session, never a second one.

```ts
const idempotencyKey = crypto.randomUUID();
const session = await stripe.checkout.sessions.create(
  { /* ... */ },
  { idempotencyKey },
);
```

For production: derive the key from a per-user, per-cart hash so genuine retries deduplicate but a fresh purchase intent gets a fresh session.

---

### 3. Webhook idempotency via `processedEvents` &nbsp;`server/src/models/Order.ts` + `server/src/routes/webhook.ts`

**Bug I see:** Stripe retries failed deliveries (your endpoint returned 500, timed out, or scaled down mid-write). Same `event.id`, same business effect — but if your handler isn't idempotent, you mark an order paid twice, send two receipts, decrement inventory twice.

**Fix:** every Order tracks the events it has already processed:

```ts
processedEvents: { type: [String], default: [] }
```

The handler checks before applying:

```ts
if (order.processedEvents.includes(event.id)) return;
await mutate(order);
order.processedEvents.push(event.id);
await order.save();
```

Stripe can replay all it wants — the second application is a no-op.

---

### 4. Order status driven by webhooks, never by the success redirect

**Bug I see:** success page reads `?session_id=` and immediately marks the order paid. **The redirect is not authenticated** — anyone can craft a URL pointing at someone else's session and "complete" it.

**Fix:** the redirect is purely a UX hint. Status is *always* set by the webhook. The success page polls the order for up to 6 attempts × 1.5s while the webhook arrives:

```ts
// client/src/pages/SuccessPage.tsx
if (fetched.status === 'pending' && attempt < 6) {
  setTimeout(poll, 1500);
}
```

In production replace polling with a websocket or server-sent event subscription.

---

### 5. Refund state synced from `charge.refunded` &nbsp;`server/src/routes/webhook.ts`

**Bug I see:** developer issues a refund via Stripe Dashboard. Customer's order in the app still says "paid." Support tickets follow.

**Fix:** subscribe to `charge.refunded` and look up the order by `payment_intent`:

```ts
case 'charge.refunded': {
  const charge = event.data.object as Stripe.Charge;
  const order = await OrderModel.findOne({
    stripePaymentIntentId: charge.payment_intent,
  });
  if (!order || order.processedEvents.includes(event.id)) return;
  order.status = 'refunded';
  order.processedEvents.push(event.id);
  await order.save();
}
```

We store `stripePaymentIntentId` on the Order at `checkout.session.completed` time — that's the join key for refund events.

---

## File map

```
server/
├── src/
│   ├── config/db.ts                  # Mongoose connection
│   ├── lib/
│   │   ├── stripe.ts                 # Singleton Stripe client
│   │   └── products.ts               # Hardcoded catalog (3 plans)
│   ├── models/Order.ts               # Order schema + processedEvents (Pattern 3)
│   ├── routes/
│   │   ├── products.ts               # GET /api/products
│   │   ├── checkout.ts               # POST /api/checkout (Pattern 2)
│   │   ├── webhook.ts                # POST /api/webhook (Patterns 1, 3, 5)
│   │   └── orders.ts                 # GET /api/orders, GET /api/orders/:sessionId
│   └── index.ts                      # Mount order matters (Pattern 1)
└── .env.example

client/
├── src/
│   ├── lib/api.ts                    # Typed fetch wrapper
│   ├── types.ts                      # Shared API types
│   ├── components/ProductCard.tsx    # Buy button → /api/checkout
│   ├── pages/
│   │   ├── HomePage.tsx              # Plans list
│   │   ├── SuccessPage.tsx           # Polls order while webhook arrives (Pattern 4)
│   │   ├── CancelPage.tsx
│   │   └── OrdersPage.tsx            # Order history (status from webhooks)
│   ├── App.tsx                       # Router shell
│   └── main.tsx                      # BrowserRouter wrap
```

---

## Deliberately not built

These are real concerns but each is a multi-hour add-on; documented for screening-call conversation rather than implemented.

- **Subscriptions / proration** — `mode: 'payment'` only here. Subscription mode requires `customer.subscription.*` event handling and a separate state machine.
- **Manual capture / authorization holds** — `payment_intent_data.capture_method = 'manual'`. Common in marketplaces where the platform holds funds during a dispute window.
- **Connect / split payments** — separate concern; for marketplace payouts to multiple sellers.
- **Webhook retry budgets / dead-letter** — Stripe retries up to 3 days. For events that fail repeatedly, dump to a dead-letter collection for manual review.
- **PII handling on refund webhooks** — store the *last 4 of the card*, not the full source data, on refund records.

---

## License

MIT

---

Built by **[Haider Abbas](https://github.com/HaiderAbbas12345)** — Senior MERN + Next.js engineer. I rescue stalled JavaScript projects.

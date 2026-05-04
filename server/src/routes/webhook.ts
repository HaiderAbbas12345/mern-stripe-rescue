import { Router, type Request, type Response, raw } from 'express';
import type Stripe from 'stripe';
import { stripe } from '../lib/stripe.js';
import { OrderModel } from '../models/Order.js';

const router: Router = Router();

router.post('/', raw({ type: 'application/json' }), async (req: Request, res: Response) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'STRIPE_WEBHOOK_SECRET is not set' });
  }

  const signature = req.headers['stripe-signature'];
  if (typeof signature !== 'string') {
    return res.status(400).json({ error: 'Missing stripe-signature header' });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, secret);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[webhook] signature verification failed:', message);
    return res.status(400).json({ error: `Webhook signature failed: ${message}` });
  }

  try {
    await handleEvent(event);
    res.json({ received: true });
  } catch (err) {
    console.error('[webhook] handler error:', err);
    res.status(500).json({ error: 'Internal handler error' });
  }
});

async function handleEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      await applyOnce(session.id, event.id, async (order) => {
        order.status = 'paid';
        order.stripePaymentIntentId =
          typeof session.payment_intent === 'string' ? session.payment_intent : null;
        order.customerEmail = session.customer_details?.email ?? null;
      });
      return;
    }

    case 'checkout.session.expired':
    case 'checkout.session.async_payment_failed': {
      const session = event.data.object as Stripe.Checkout.Session;
      await applyOnce(session.id, event.id, async (order) => {
        if (order.status === 'pending') {
          order.status = 'failed';
        }
      });
      return;
    }

    case 'charge.refunded': {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId =
        typeof charge.payment_intent === 'string' ? charge.payment_intent : null;
      if (!paymentIntentId) return;

      const order = await OrderModel.findOne({ stripePaymentIntentId: paymentIntentId });
      if (!order) return;
      if (order.processedEvents.includes(event.id)) return;

      order.status = 'refunded';
      order.processedEvents.push(event.id);
      await order.save();
      return;
    }

    default:
      return;
  }
}

async function applyOnce(
  sessionId: string,
  eventId: string,
  mutate: (order: InstanceType<typeof OrderModel>) => Promise<void>,
): Promise<void> {
  const order = await OrderModel.findOne({ stripeSessionId: sessionId });
  if (!order) {
    console.warn(`[webhook] no order found for session ${sessionId}`);
    return;
  }
  if (order.processedEvents.includes(eventId)) {
    return;
  }
  await mutate(order);
  order.processedEvents.push(eventId);
  await order.save();
}

export default router;

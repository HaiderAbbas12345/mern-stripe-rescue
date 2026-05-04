import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import { stripe } from '../lib/stripe.js';
import { findProduct } from '../lib/products.js';
import { OrderModel } from '../models/Order.js';

const router: Router = Router();

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.body as { productId?: string };
    if (!productId || typeof productId !== 'string') {
      return res.status(400).json({ error: 'productId is required' });
    }

    const product = findProduct(productId);
    if (!product) {
      return res.status(404).json({ error: 'Unknown productId' });
    }

    const idempotencyKey = crypto.randomUUID();
    const appUrl = process.env.PUBLIC_APP_URL ?? 'http://localhost:5173';

    const session = await stripe.checkout.sessions.create(
      {
        mode: 'payment',
        line_items: [
          {
            price_data: {
              currency: product.currency,
              product_data: { name: product.name, description: product.description },
              unit_amount: product.amountCents,
            },
            quantity: 1,
          },
        ],
        success_url: `${appUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/cancel`,
        metadata: { productId: product.id },
      },
      { idempotencyKey },
    );

    await OrderModel.create({
      stripeSessionId: session.id,
      productId: product.id,
      productName: product.name,
      amountCents: product.amountCents,
      currency: product.currency,
      status: 'pending',
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    next(err);
  }
});

export default router;

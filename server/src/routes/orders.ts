import { Router, type Request, type Response, type NextFunction } from 'express';
import { OrderModel } from '../models/Order.js';

const router: Router = Router();

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await OrderModel.find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .select('-processedEvents -__v')
      .lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sessionId = String(req.params.sessionId ?? '');
    if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });

    const order = await OrderModel.findOne({ stripeSessionId: sessionId })
      .select('-processedEvents -__v')
      .lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;

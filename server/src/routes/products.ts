import { Router } from 'express';
import { PRODUCTS } from '../lib/products.js';

const router: Router = Router();

router.get('/', (_req, res) => {
  res.json({ products: PRODUCTS });
});

export default router;

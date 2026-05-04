export type Product = {
  id: string;
  name: string;
  description: string;
  amountCents: number;
  currency: 'usd';
};

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type Order = {
  _id: string;
  stripeSessionId: string;
  stripePaymentIntentId: string | null;
  productId: string;
  productName: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  customerEmail: string | null;
  createdAt: string;
  updatedAt: string;
};

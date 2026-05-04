import { Schema, model, type InferSchemaType } from 'mongoose';

export const ORDER_STATUS = ['pending', 'paid', 'failed', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

const OrderSchema = new Schema(
  {
    stripeSessionId: { type: String, required: true, unique: true, index: true },
    stripePaymentIntentId: { type: String, default: null, index: true },
    productId: { type: String, required: true },
    productName: { type: String, required: true },
    amountCents: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'usd' },
    status: { type: String, enum: ORDER_STATUS, required: true, default: 'pending', index: true },
    customerEmail: { type: String, default: null },
    processedEvents: { type: [String], default: [] },
  },
  { timestamps: true },
);

OrderSchema.index({ status: 1, createdAt: -1 });

export type Order = InferSchemaType<typeof OrderSchema>;
export const OrderModel = model('Order', OrderSchema);

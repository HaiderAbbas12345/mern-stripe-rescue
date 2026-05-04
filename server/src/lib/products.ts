export type Product = {
  id: string;
  name: string;
  description: string;
  amountCents: number;
  currency: 'usd';
};

export const PRODUCTS: ReadonlyArray<Product> = [
  {
    id: 'prod_starter',
    name: 'Starter Plan',
    description: 'Single project, email support, 30-day money-back.',
    amountCents: 1900,
    currency: 'usd',
  },
  {
    id: 'prod_team',
    name: 'Team Plan',
    description: 'Up to 10 seats, priority support, audit log.',
    amountCents: 4900,
    currency: 'usd',
  },
  {
    id: 'prod_business',
    name: 'Business Plan',
    description: 'Unlimited seats, SSO, dedicated CSM.',
    amountCents: 19900,
    currency: 'usd',
  },
];

export function findProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

import type { SubscriptionStatus } from "@/lib/domain";

/** A subscription as the payment provider reports it, in the app's own terms. */
export interface ProviderSubscription {
  id: string;
  customerId: string;
  /** The website named when the checkout was created. */
  websiteId: string | null;
  status: SubscriptionStatus;
  /** The monthly price; the owner pays more when tax is added on top. */
  priceMinor: number;
  taxIncluded: boolean;
  currency: string;
  /** Set while the free trial runs. */
  trial: { start: Date; end: Date } | null;
  currentPeriodEnd: Date;
  /** The provider's own deadline for an unpaid renewal, if it has one. */
  graceUntil: Date | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: Date | null;
}

export interface CheckoutInput {
  websiteId: string;
  /** Known to the provider when this owner already has a subscription. */
  customerId: string | null;
  email: string;
  name: string;
  locale: string;
  currency: string;
  trialDays: number;
  returnUrl: string;
  cancelUrl: string;
}

export interface PaymentProvider {
  readonly name: string;
  /** Returns the address of the hosted checkout page. */
  createCheckout(input: CheckoutInput): Promise<string>;
  getSubscription(id: string): Promise<ProviderSubscription>;
  setCancelAtPeriodEnd(id: string, cancel: boolean): Promise<ProviderSubscription>;
  cancelNow(id: string): Promise<ProviderSubscription>;
  /** Hosted page for a new card. Also pays what is owed. */
  updateCardUrl(id: string, returnUrl: string): Promise<string>;
  /** Hosted page with invoices and saved cards. */
  portalUrl(customerId: string, returnUrl: string): Promise<string>;
}

export interface SubscriptionEvent {
  occurredAt: Date;
  subscription: ProviderSubscription;
}

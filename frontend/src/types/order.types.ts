export type OrderStatus =
  | "DRAFT"
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED"
  | "REFUNDED";

export type TicketStatus = "VALID" | "USED";

export interface CreateOrderItemRequest {
  ticketTypeId: number;
  quantity: number;
}

export interface CreateOrderRequest {
  items: CreateOrderItemRequest[];
  contactEmail?: string;
}

export interface OrderItemResponse {
  ticketTypeId: number;
  ticketTypeName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface TicketResponse {
  id: number;
  ticketNumber: string;
  qrCode: string;
  seatInfo: string | null;
  email: string;
  status: TicketStatus;
  checkedInAt: string | null;
  ticketTypeId: number;
  ticketTypeName: string;
  eventId?: number | null;
  eventTitle?: string | null;
  eventDate?: string | null;
  eventThumbnailUrl?: string | null;
  locationName?: string | null;
  locationCity?: string | null;
  orderNumber?: string | null;
}

export interface CheckoutSessionResponse {
  provider: "STRIPE" | "MOCK" | string;
  sessionId?: string | null;
  checkoutUrl?: string | null;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  contactEmail: string;
  subTotalAmount: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  expiresInSeconds?: number | null;
  paymentProvider?: string | null;
  paidAt?: string | null;
  eventId?: number | null;
  eventTitle?: string | null;
  eventDate?: string | null;
  eventThumbnailUrl?: string | null;
  locationName?: string | null;
  items: OrderItemResponse[];
  tickets: TicketResponse[];
}
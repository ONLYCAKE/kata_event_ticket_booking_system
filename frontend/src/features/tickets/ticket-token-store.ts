import { IssuedTicketItem } from '../../types/api.types';

// Short-lived in-memory token store (never persisted to localStorage or sessionStorage)
const issuedTokenStore = new Map<string, string>();

export function setIssuedTicketTokens(tickets: IssuedTicketItem[] | undefined): void {
  if (!tickets || tickets.length === 0) return;
  for (const ticket of tickets) {
    if (ticket.id && ticket.qrToken) {
      issuedTokenStore.set(ticket.id, ticket.qrToken);
    }
  }
}

export function getIssuedTicketToken(ticketId: string): string | null {
  return issuedTokenStore.get(ticketId) ?? null;
}

export function clearIssuedTicketTokens(): void {
  issuedTokenStore.clear();
}

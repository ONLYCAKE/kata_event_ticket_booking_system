/**
 * Multiplies a decimal price string (e.g. "999.50") by an integer quantity
 * using integer cents to avoid IEEE-754 floating-point precision drift.
 */
export function calculateDecimalTotal(priceStr: string, quantity: number): string {
  const normalized = priceStr.trim();
  const [wholePart = '0', fracPart = ''] = normalized.split('.');
  const cents = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0').slice(0, 2));

  if (!Number.isFinite(cents) || !Number.isInteger(quantity) || quantity < 0) {
    return '0.00';
  }

  const totalCents = cents * quantity;
  const whole = Math.floor(totalCents / 100);
  const remainder = String(totalCents % 100).padStart(2, '0');
  return `${whole}.${remainder}`;
}

export function formatCurrency(amount: string): string {
  return `₹${amount}`;
}

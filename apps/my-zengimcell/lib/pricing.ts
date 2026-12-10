import { aiConnectedThisMonth } from './store';

export const AI_PRICE_AZN = 1.8;
export const FREE_PER_MONTH = 1;

/** "1,80 AZN" — Azerbaijani decimal comma. */
export const formatAzn = (v: number) => `${v.toFixed(2).replace('.', ',')} AZN`;

export function nextCreationPrice(msisdn: string, subscribed: boolean, now = new Date()) {
  const used = aiConnectedThisMonth(msisdn, now);
  const free = subscribed && used < FREE_PER_MONTH;
  return { free, amountAzn: free ? 0 : AI_PRICE_AZN, usedThisMonth: used };
}

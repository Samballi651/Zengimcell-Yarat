import { yaratConnectedThisMonth } from './store';

export const YARAT_PRICE_AZN = 1.8;
export const FREE_PER_MONTH = 1;

/** "1,80 AZN" — Azerbaijani decimal comma. */
export const formatAzn = (v: number) => `${v.toFixed(2).replace('.', ',')} AZN`;

export function nextYaratPrice(msisdn: string, subscribed: boolean, now = new Date()) {
  const used = yaratConnectedThisMonth(msisdn, now);
  const free = subscribed && used < FREE_PER_MONTH;
  return { free, amountAzn: free ? 0 : YARAT_PRICE_AZN, usedThisMonth: used };
}

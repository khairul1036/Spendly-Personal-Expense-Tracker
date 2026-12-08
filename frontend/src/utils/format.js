import {
  BookOpen, CarFront, House, HeartPulse, Shapes, ShoppingBag, Utensils, Wifi, Zap,
} from 'lucide-react';

export const sources = ['Salary', 'Business', 'Freelancing', 'Savings', 'Others'];
export const paymentMethods = ['Cash', 'bKash', 'Nagad', 'Bank', 'Card'];
export const icons = {
  utensils: Utensils, car: CarFront, house: House, bag: ShoppingBag, wifi: Wifi,
  zap: Zap, heart: HeartPulse, book: BookOpen, shapes: Shapes,
};
export const colors = ['#059669', '#2563eb', '#7c3aed', '#db2777', '#0891b2', '#d97706', '#dc2626', '#64748b'];

const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
});
const currency = new Intl.NumberFormat('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fullDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const longMonth = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const briefMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
export function today() {
  const parts = Object.fromEntries(clock.formatToParts().map(({ type, value }) => [type, value]));
  return [parts.year, parts.month, parts.day].join('-');
}
export function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
}
export const currencyLabel = (paisa) => (paisa < 0 ? '−' : '') + '৳' + currency.format(Math.abs(paisa) / 100);
export const dateLabel = (date) => fullDate.format(new Date(date + 'T00:00:00Z'));
export const monthLabel = (month) => longMonth.format(new Date(month + '-01T00:00:00Z'));
export const shortMonth = (month) => briefMonth.format(new Date(month + '-01T00:00:00Z'));
export const amountInput = (value) => value == null ? '' : (value / 100).toFixed(2);
export function toPaisa(value) {
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

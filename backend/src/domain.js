import { z } from 'zod';

export const sources = ['Salary', 'Business', 'Freelancing', 'Savings', 'Others'];
export const methods = ['Cash', 'bKash', 'Nagad', 'Bank', 'Card'];
export const defaults = [
  ['Food', '#059669', 'utensils'], ['Transport', '#2563eb', 'car'],
  ['House Rent', '#7c3aed', 'house'], ['Shopping', '#db2777', 'bag'],
  ['Internet', '#0891b2', 'wifi'], ['Electricity', '#d97706', 'zap'],
  ['Medical', '#dc2626', 'heart'], ['Education', '#4f46e5', 'book'],
  ['Others', '#64748b', 'shapes'],
];
export const monthSchema = z.string().regex(/^(19\d\d|20\d\d|21\d\d)-(0[1-9]|1[0-2])$/, 'Choose a valid month');
const dateSchema = z.iso.date().refine((date) => monthSchema.safeParse(date.slice(0, 7)).success, 'Choose a valid date');
export const idSchema = z.string().regex(/^[\da-f]{24}$/i, 'Invalid record ID');
const title = z.string().trim().min(1).max(100);
const amount = z.number().int().min(1).max(99_999_999_999);
const note = z.string().trim().max(500).default('');
const email = z.email().max(254).transform((value) => value.toLowerCase());
const password = z.string().min(8).refine((value) => Buffer.byteLength(value) <= 72, 'Use a password of at most 72 bytes');
const existingPassword = z.string().min(1).refine((value) => Buffer.byteLength(value) <= 72);
const baseExpense = { title, amount, categoryId: idSchema };

export const schema = {
  register: z.object({ name: title, email, password, confirmPassword: z.string() })
    .refine((body) => body.password === body.confirmPassword, { message: 'Passwords must match', path: ['confirmPassword'] }),
  login: z.object({ email, password: existingPassword, remember: z.boolean().default(false) }),
  password: z.object({ currentPassword: existingPassword, password, confirmPassword: z.string() })
    .refine((body) => body.password === body.confirmPassword, { message: 'Passwords must match', path: ['confirmPassword'] }),
  settings: z.object({ carryForward: z.boolean().optional(), theme: z.enum(['light', 'dark']).optional() }),
  balance: z.object({ amount, source: z.enum(sources), date: dateSchema, note }),
  expense: z.object({ ...baseExpense, date: dateSchema, paymentMethod: z.enum(methods), note }),
  fixed: z.object({ ...baseExpense, dueDay: z.number().int().min(1).max(31), autoDeduct: z.boolean(), isActive: z.boolean() }),
  category: z.object({ name: title.max(40), color: z.string().regex(/^#[\da-f]{6}$/i), icon: z.enum(defaults.map((entry) => entry[2])).default('shapes') }),
  list: z.object({
    month: monthSchema.optional(), q: z.string().trim().max(100).optional(),
    categoryId: idSchema.optional(), from: dateSchema.optional(), to: dateSchema.optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
  }).refine(({ from, to }) => !from || !to || from <= to, { message: 'Start date must precede end date' }),
};

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
});
export function today(now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return [parts.year, parts.month, parts.day].join('-');
}
export function currentMonth() {
  return today().slice(0, 7);
}
export function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
}
export function dueDate(month, day) {
  const [year, number] = month.split('-').map(Number);
  const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return month + '-' + String(Math.min(day, last)).padStart(2, '0');
}
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

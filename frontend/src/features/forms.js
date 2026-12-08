import { z } from 'zod';
import { paymentMethods, sources, toPaisa } from '../utils/format.js';

const title = z.string().trim().min(1, 'Enter a title').max(100);
const amount = z.string().trim().regex(/^\d{1,9}(\.\d{1,2})?$/, 'Enter an amount with up to two decimal places')
  .transform(toPaisa).refine((value) => value > 0, 'Amount must be greater than zero');
const date = z.iso.date().refine((value) => /^(19|20|21)/.test(value), 'Choose a valid date');
const note = z.string().trim().max(500, 'Use 500 characters or fewer');
const categoryId = z.string().min(1, 'Choose a category');
const email = z.email('Enter a valid email address').max(254);
const password = z.string().min(8, 'Use at least 8 characters')
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use a password of at most 72 bytes');
const confirm = {
  message: 'Passwords must match', path: ['confirmPassword'],
};
export const forms = {
  balance: z.object({ amount, date, note, source: z.enum(sources) }),
  expense: z.object({ title, amount, date, note, categoryId, paymentMethod: z.enum(paymentMethods) }),
  fixed: z.object({ title, amount, categoryId,
    dueDay: z.number().int().min(1, 'Choose a day from 1 to 31').max(31),
    isActive: z.boolean(), autoDeduct: z.boolean(),
  }),
  category: z.object({ name: z.string().trim().min(1, 'Enter a category name').max(40), color: z.string(), icon: z.string() }),
  login: z.object({ email, password: z.string().min(1, 'Enter your password'), remember: z.boolean() }),
  register: z.object({ name: z.string().trim().min(1, 'Enter your name').max(100), email, password, confirmPassword: z.string() })
    .refine((values) => values.password === values.confirmPassword, confirm),
  password: z.object({ currentPassword: z.string().min(1, 'Enter your current password'), password, confirmPassword: z.string() })
    .refine((values) => values.password === values.confirmPassword, confirm),
};

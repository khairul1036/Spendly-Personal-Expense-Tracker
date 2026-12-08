import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const owner = { type: Schema.Types.ObjectId, required: true };
const date = { type: String, required: true };
const money = { type: Number, required: true, min: 1, validate: Number.isSafeInteger };
const scope = { userId: owner, month: date, date };
const options = { timestamps: true };
const preferences = new Schema({
  carryForward: { type: Boolean, default: false },
  carryHistory: [{ _id: false, month: String, value: Boolean }],
  currency: { type: String, default: 'BDT' },
  theme: { type: String, default: 'light', enum: ['light', 'dark'] },
  timezone: { type: String, default: 'Asia/Dhaka' },
}, { _id: false });

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true, select: false },
  sessionVersion: { type: Number, default: 0 },
  settings: { type: preferences, default: () => ({}) },
}, options));

const balance = new Schema({
  ...scope, amount: money, source: String, note: String,
}, options);
balance.index({ userId: 1, month: 1, date: -1 });
export const Balance = model('Balance', balance);

const expense = new Schema({
  ...scope, title: String, amount: money, categoryId: owner, categoryName: String,
  categoryColor: String, paymentMethod: String,
  type: { type: String, enum: ['regular', 'fixed'], required: true },
  status: { type: String, enum: ['paid', 'pending'], required: true },
  fixedExpenseId: Schema.Types.ObjectId,
  note: String, dueDate: String, paidAt: String, autoDeduct: Boolean,
}, options);
expense.index({ userId: 1, month: 1, date: -1 });
expense.index({ userId: 1, month: 1, fixedExpenseId: 1 }, {
  unique: true,
  partialFilterExpression: { type: 'fixed' },
});
expense.index({ status: 1, autoDeduct: 1, dueDate: 1 });
export const Expense = model('Expense', expense);

const fixedFields = {
  title: String, amount: money, categoryId: owner, categoryName: String,
  categoryColor: String, dueDay: Number, autoDeduct: Boolean, isActive: Boolean,
};
const version = new Schema({ ...fixedFields, month: date }, { _id: false });
const fixed = new Schema({
  userId: owner, ...fixedFields, startMonth: date,
  isDeleted: { type: Boolean, default: false },
  generatedThrough: String,
  versions: [version],
}, options);
fixed.index({ userId: 1, isDeleted: 1 });
fixed.index({ startMonth: 1, generatedThrough: 1 });
export const FixedExpense = model('FixedExpense', fixed);

const category = new Schema({
  userId: owner, name: String, normalizedName: String, color: String, icon: String,
  archived: { type: Boolean, default: false }, isDefault: Boolean, defaultKey: String,
}, options);
category.index({ userId: 1, normalizedName: 1 }, {
  unique: true, partialFilterExpression: { archived: false },
});
category.index({ userId: 1, defaultKey: 1 }, {
  unique: true, partialFilterExpression: { defaultKey: { $exists: true } },
});
export const Category = model('Category', category);

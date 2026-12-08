import mongoose from 'mongoose';
import { Balance, Category, Expense, FixedExpense, User } from './models.js';

let connection;

export function connectDatabase(uri) {
  connection ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
    .then(() => Promise.all([Balance, Category, Expense, FixedExpense, User].map((model) => model.init())))
    .catch((error) => {
      connection = undefined;
      throw error;
    });
  return connection;
}

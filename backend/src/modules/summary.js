import { Balance, Expense } from '../models.js';
import { shiftMonth } from '../domain.js';

export function rollUp(months, income, spending, carryHistory = []) {
  let remaining = 0;
  let carry = false;
  let settingIndex = 0;
  const settings = [...carryHistory].sort((a, b) => a.month.localeCompare(b.month));
  return months.map((month) => {
    while (settingIndex < settings.length && settings[settingIndex].month <= month) {
      carry = settings[settingIndex].value;
      settingIndex += 1;
    }
    const carried = carry ? Math.max(0, remaining) : 0;
    const added = income.get(month) || 0;
    const { fixed = 0, regular = 0 } = spending.get(month) || {};
    const total = added + carried;
    const spent = fixed + regular;
    remaining = total - spent;
    return {
      month, added, carried, total, spent, remaining, fixed, regular,
      percent: total > 0 ? spent / total * 100 : 0
    };
  });
}

export async function monthlySeries(user, through, start) {
  const owner = { userId: user._id, month: { $lte: through } };
  const carryHistory = user.settings.carryHistory || [];
  if (!carryHistory.some(({ value, month }) => value && month <= through)) owner.month.$gte = start;
  const [balances, expenses] = await Promise.all([
    Balance.aggregate([{ $match: owner }, { $group: { _id: '$month', amount: { $sum: '$amount' } } }]),
    Expense.aggregate([
      { $match: { ...owner, status: 'paid' } },
      { $group: { _id: { month: '$month', type: '$type' }, amount: { $sum: '$amount' } } },
    ]),
  ]);
  const income = new Map(balances.map(({ _id, amount }) => [_id, amount]));
  const spending = new Map();
  for (const { _id, amount } of expenses) {
    const month = spending.get(_id.month) || {};
    month[_id.type] = amount;
    spending.set(_id.month, month);
  }
  const first = [start, ...income.keys(), ...spending.keys()].sort()[0];
  const months = [];
  for (let month = first; month <= through; month = shiftMonth(month, 1)) months.push(month);
  return rollUp(months, income, spending, carryHistory).filter(({ month }) => month >= start);
}

export async function breakdown(userId, month) {
  return Expense.aggregate([
    { $match: { userId, month, status: 'paid' } },
    { $sort: { date: -1, _id: -1 } },
    {
      $group: {
        _id: '$categoryId', name: { $first: '$categoryName' },
        color: { $first: '$categoryColor' }, amount: { $sum: '$amount' },
      }
    },
    { $sort: { amount: -1, name: 1 } },
  ]);
}

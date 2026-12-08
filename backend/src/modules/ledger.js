import { Router } from 'express';
import { Balance, Category, Expense, FixedExpense } from '../models.js';
import { currentMonth, defaults, fail, idSchema, monthSchema, schema, shiftMonth, today } from '../domain.js';
import { syncFixed } from '../jobs/monthlyExpense.js';
import { breakdown, monthlySeries } from './summary.js';

const pageSize = 20;
const ledger = Router();
const order = { date: -1, _id: -1 };
const normalize = (name) => name.toLowerCase();
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const owner = (req) => ({ userId: req.user._id });
const keyed = (req) => ({ ...owner(req), _id: idSchema.parse(req.params.id) });
const dateMonth = (date) => date.slice(0, 7);

function found(row) {
  if (!row) fail(404, 'Record not found');
  return row;
}
async function categorySnapshot(req, id) {
  const category = found(await Category.findOne({ ...owner(req), _id: id }));
  if (category.archived && !req.retainedCategory?.equals(category._id)) fail(400, 'Choose an active category');
  return { categoryId: category._id, categoryName: category.name, categoryColor: category.color };
}
async function paginate(model, filter, page) {
  const [items, total] = await Promise.all([
    model.find(filter).sort(order).skip((page - 1) * pageSize).limit(pageSize).lean(),
    model.countDocuments(filter),
  ]);
  return { items, total, page, pageSize };
}
function dateFilter(filter, { from, to }) {
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
}
function readMonth(req) {
  return monthSchema.parse(req.query.month ?? currentMonth());
}

ledger.get('/balances', async (req, res) => {
  const { page, month } = schema.list.parse(req.query);
  res.json(await paginate(Balance, { ...owner(req), ...(month && { month }) }, page));
});
ledger.post('/balances', async (req, res) => {
  const entry = schema.balance.parse(req.body);
  res.status(201).json(await Balance.create({ ...owner(req), ...entry, month: dateMonth(entry.date) }));
});
ledger.patch('/balances/:id', async (req, res) => {
  const entry = schema.balance.parse(req.body);
  res.json(found(await Balance.findOneAndUpdate(keyed(req), { ...entry, month: dateMonth(entry.date) }, { returnDocument: 'after' })));
});
ledger.delete('/balances/:id', async (req, res) => {
  found(await Balance.findOneAndDelete(keyed(req)));
  res.sendStatus(204);
});

ledger.get('/expenses', async (req, res) => {
  const query = schema.list.parse(req.query);
  const { month, categoryId, q, page } = query;
  const filter = { ...owner(req), ...(month && { month }), ...(categoryId && { categoryId }), status: 'paid' };
  dateFilter(filter, query);
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: regex }, { note: regex }, { categoryName: regex }];
  }
  await syncFixed(req.user._id, month);
  res.json(await paginate(Expense, filter, page));
});
ledger.post('/expenses', async (req, res) => {
  const entry = schema.expense.parse(req.body);
  const snapshot = await categorySnapshot(req, entry.categoryId);
  res.status(201).json(await Expense.create({
    ...owner(req), ...entry, ...snapshot, type: 'regular', status: 'paid', month: dateMonth(entry.date),
  }));
});
ledger.patch('/expenses/:id', async (req, res) => {
  const entry = schema.expense.parse(req.body);
  const filter = { ...keyed(req), type: 'regular' };
  const previous = found(await Expense.findOne(filter));
  req.retainedCategory = previous.categoryId;
  const snapshot = await categorySnapshot(req, entry.categoryId);
  res.json(found(await Expense.findOneAndUpdate(filter, {
    ...entry, ...snapshot, month: dateMonth(entry.date),
  }, { returnDocument: 'after' })));
});
ledger.delete('/expenses/:id', async (req, res) => {
  found(await Expense.findOneAndDelete({ ...keyed(req), type: 'regular' }));
  res.sendStatus(204);
});
ledger.patch('/expenses/:id/pay', async (req, res) => {
  const filter = { ...keyed(req), type: 'fixed' };
  const entry = found(await Expense.findOne(filter));
  const paymentDate = today();
  if (entry.month > dateMonth(paymentDate)) fail(400, 'This fixed expense belongs to a future month');
  const paid = await Expense.findOneAndUpdate({ ...filter, status: 'pending' }, {
    status: 'paid', paidAt: paymentDate,
  }, { returnDocument: 'after' });
  res.json(paid || found(await Expense.findOne(filter)));
});

ledger.get('/fixed-expenses', async (req, res) => {
  const month = readMonth(req);
  await syncFixed(req.user._id, month);
  const [templates, entries] = await Promise.all([
    FixedExpense.find({ ...owner(req), isDeleted: false }).select('-versions').sort({ createdAt: -1 }).lean(),
    Expense.find({ ...owner(req), month, type: 'fixed' }).sort({ dueDate: 1, _id: 1 }).lean(),
  ]);
  res.json({ templates, entries, month, currentMonth: currentMonth(), nextMonth: shiftMonth(currentMonth(), 1) });
});
ledger.post('/fixed-expenses', async (req, res) => {
  const entry = schema.fixed.parse(req.body);
  const snapshot = await categorySnapshot(req, entry.categoryId);
  const row = { ...entry, ...snapshot };
  const startMonth = currentMonth();
  const created = await FixedExpense.create({
    ...owner(req), ...row, startMonth, versions: [{ ...row, month: startMonth }],
  });
  await syncFixed(req.user._id);
  res.status(201).json(created);
});
async function recordRevision(req, values, isDeleted = false) {
  const month = shiftMonth(currentMonth(), 1);
  const filter = { ...keyed(req), isDeleted: false };
  const literal = (value) => ({ $literal: value });
  return found(await FixedExpense.findOneAndUpdate(filter, [{
    $set: {
      ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, literal(value)])),
      isDeleted,
      versions: {
        $concatArrays: [
          { $filter: { input: '$versions', as: 'version', cond: { $lt: ['$$version.month', month] } } },
          literal([{ ...values, month }]),
        ]
      },
    },
  }], { returnDocument: 'after', updatePipeline: true }));
}
ledger.patch('/fixed-expenses/:id', async (req, res) => {
  const entry = schema.fixed.parse(req.body);
  const previous = found(await FixedExpense.findOne({ ...keyed(req), isDeleted: false }));
  req.retainedCategory = previous.categoryId;
  const snapshot = await categorySnapshot(req, entry.categoryId);
  // Update the editable template and its next effective snapshot atomically.
  res.json(await recordRevision(req, { ...entry, ...snapshot }));
});
ledger.delete('/fixed-expenses/:id', async (req, res) => {
  await recordRevision(req, { isActive: false }, true);
  res.sendStatus(204);
});

async function seedCategories(userId) {
  const operations = defaults.map(([name, color, icon]) => ({
    updateOne: {
      filter: { userId, defaultKey: icon },
      update: { $setOnInsert: { userId, defaultKey: icon, isDefault: true, name, normalizedName: normalize(name), color, icon } },
      upsert: true,
    }
  }));
  try {
    await Category.bulkWrite(operations, { ordered: false });
  } catch (error) {
    if (!error.writeErrors?.length || error.writeErrors.some(({ code }) => code !== 11000)) throw error;
  }
}

ledger.get('/categories', async (req, res) => {
  await seedCategories(req.user._id);
  res.json(await Category.find({ ...owner(req), ...(req.query.includeArchived === 'true' ? {} : { archived: false }) }).sort({ name: 1 }).lean());
});
ledger.post('/categories', async (req, res) => {
  const entry = schema.category.parse(req.body);
  await seedCategories(req.user._id);
  res.status(201).json(await Category.create({ ...owner(req), ...entry, normalizedName: normalize(entry.name) }));
});
ledger.patch('/categories/:id', async (req, res) => {
  const entry = schema.category.parse(req.body);
  res.json(found(await Category.findOneAndUpdate({ ...keyed(req), archived: false }, {
    ...entry, normalizedName: normalize(entry.name),
  }, { returnDocument: 'after' })));
});
ledger.delete('/categories/:id', async (req, res) => {
  found(await Category.findOneAndUpdate({ ...keyed(req), archived: false }, { archived: true }));
  res.sendStatus(204);
});

ledger.get('/dashboard', async (req, res) => {
  const month = readMonth(req);
  const current = currentMonth();
  await syncFixed(req.user._id, month);
  const yearStart = month.slice(0, 4) + '-01';
  const [history, categories, balances, expenses] = await Promise.all([
    monthlySeries(req.user, month > current || month.slice(0, 4) !== current.slice(0, 4) ? month : current, yearStart),
    breakdown(req.user._id, month),
    Balance.find({ ...owner(req), month }).sort(order).limit(6).lean(),
    Expense.find({ ...owner(req), month, status: 'paid' }).sort(order).limit(6).lean(),
  ]);
  const recent = [
    ...balances.map((item) => ({ ...item, type: 'balance', title: item.source })),
    ...expenses,
  ].sort((a, b) => b.date.localeCompare(a.date) || String(b._id).localeCompare(String(a._id))).slice(0, 6);
  res.json({ summary: history.find((row) => row.month === month), history, categories, recent });
});
ledger.get('/reports', async (req, res) => {
  const month = readMonth(req);
  await syncFixed(req.user._id, month);
  const [history, categories] = await Promise.all([
    monthlySeries(req.user, month, shiftMonth(month, -5).replace(/^1899-\d{2}$/, '1900-01')),
    breakdown(req.user._id, month),
  ]);
  res.json({ history, categories, summary: history.at(-1) });
});

export default ledger;

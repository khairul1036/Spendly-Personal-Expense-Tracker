import { Expense, FixedExpense } from '../models.js';
import { dueDate, shiftMonth, today } from '../domain.js';

function occurrences(template, until, now) {
  const revisions = [...template.versions].sort((a, b) => a.month.localeCompare(b.month));
  const operations = [];
  const timestamp = new Date();
  let revisionIndex = 0;
  const start = template.generatedThrough ? shiftMonth(template.generatedThrough, 1) : template.startMonth;
  for (let month = start; month <= until; month = shiftMonth(month, 1)) {
    while (revisions[revisionIndex + 1]?.month <= month) revisionIndex += 1;
    const entry = revisions[revisionIndex];
    if (!entry?.isActive) continue;
    const due = dueDate(month, entry.dueDay);
    const paid = entry.autoDeduct && due <= now;
    const key = { userId: template.userId, month, fixedExpenseId: template._id, type: 'fixed' };
    operations.push({
      updateOne: {
        filter: key,
        update: { $setOnInsert: {
          ...key, date: due, dueDate: due, title: entry.title, amount: entry.amount,
          categoryId: entry.categoryId, categoryName: entry.categoryName, categoryColor: entry.categoryColor,
          note: '', paymentMethod: '', autoDeduct: entry.autoDeduct,
          status: paid ? 'paid' : 'pending', ...(paid && { paidAt: due }),
          createdAt: timestamp, updatedAt: timestamp,
        } },
        upsert: true,
        timestamps: false,
      },
    });
  }
  return operations;
}

export async function syncFixed(userId, through) {
  const now = today();
  const current = now.slice(0, 7);
  const until = through && through < current ? through : current;
  const owner = userId ? { userId } : {};
  const cursor = FixedExpense.find({
    ...owner, startMonth: { $lte: until },
    $or: [{ generatedThrough: { $exists: false } }, { generatedThrough: { $lt: until } }],
  }).lean().cursor();
  for await (const template of cursor) {
    const operations = occurrences(template, until, now);
    if (operations.length) {
      try {
        await Expense.bulkWrite(operations, { ordered: false });
      } catch (error) {
        if (!error.writeErrors?.length || error.writeErrors.some(({ code }) => code !== 11000)) throw error;
      }
    }
    await FixedExpense.updateOne(
      { _id: template._id, userId: template.userId }, { $max: { generatedThrough: until } }, { timestamps: false },
    );
  }
  await Expense.updateMany({
    ...owner, month: { $lte: until }, status: 'pending', autoDeduct: true, dueDate: { $lte: now },
  }, [{ $set: { status: 'paid', paidAt: '$dueDate', updatedAt: '$$NOW' } }], {
    updatePipeline: true, timestamps: false,
  });
}

export function startMonthlyJob() {
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      await syncFixed();
    } catch (error) {
      console.error('Monthly expense job failed:', error.message);
    } finally {
      running = false;
    }
  }
  void tick();
  return setInterval(tick, 60_000);
}

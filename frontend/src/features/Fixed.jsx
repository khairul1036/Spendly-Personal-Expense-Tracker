import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CalendarClock, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, Empty, ErrorPanel, Loading, MonthPicker, PageHeading } from '../components/ui.jsx';
import { api, url, useApi } from '../services/api.js';
import { currencyLabel, dateLabel, monthLabel } from '../utils/format.js';

export default function Fixed() {
  const { month, setMonth, setDialog, notify, refreshLedger } = useOutletContext();
  const data = useApi(['fixed', month], url('/fixed-expenses', { month }));
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  async function change(key, path, values, message) {
    setBusy(key);
    setError('');
    try {
      await api(path, { method: 'PATCH', body: values });
      notify(message);
      await refreshLedger();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(null);
    }
  }

  return <>
    <PageHeading title="Fixed expenses" detail="Manage recurring bills and record their payments."
      actions={<><MonthPicker month={month} setMonth={setMonth} /><Button icon={Plus} onClick={() => setDialog({ kind: 'fixed' })}>Add fixed expense</Button></>} />
    {error && <p className="form-error" role="alert">{error}</p>}
    {data.isPending ? <Loading /> : data.isError ? <ErrorPanel error={data.error} retry={data.refetch} /> : <>
      <section className="card section-space">
        <header className="card-heading">
          <div><h2>Monthly bills</h2><p>{monthLabel(month)}</p></div>
          <strong className="bill-total">{currencyLabel(data.data.entries.reduce((sum, item) => sum + item.amount, 0))}</strong>
        </header>
        {data.data.entries.length ? <ul className="transactions">{data.data.entries.map((entry) =>
          <li className="transaction fixed-row" key={entry._id}>
            <span className="transaction-icon"><CalendarClock size={19} /></span>
            <div className="transaction-info"><strong>{entry.title}</strong>
              <small>Due {dateLabel(entry.dueDate)} · {entry.autoDeduct ? 'Auto deduct' : 'Manual payment'}</small>
              {entry.paidAt && <small>Paid {dateLabel(entry.paidAt)}</small>}
            </div>
            <span className="transaction-value">{currencyLabel(entry.amount)}</span>
            <div className="transaction-actions">
              <span className={'status ' + entry.status}>{entry.status}</span>
              {entry.status === 'pending' && <Button kind="secondary" disabled={busy !== null}
                onClick={() => change(entry._id, '/expenses/' + entry._id + '/pay', undefined, 'Expense marked as paid')}>Mark as paid</Button>}
            </div>
          </li>)}</ul> : <Empty icon={CalendarClock} title="No fixed expenses for this month" detail="Active recurring bills appear here." />}
      </section>
      <section className="card">
        <header className="card-heading"><div><h2>Recurring templates</h2>
          <p>Edits, pauses, and removals take effect in {monthLabel(data.data.nextMonth)}.</p></div></header>
        {data.data.templates.length ? <ul className="transactions">{data.data.templates.map((item) =>
          <li className="transaction fixed-row" key={item._id}>
            <span className="transaction-icon"><CalendarClock size={19} /></span>
            <div className="transaction-info"><strong>{item.title}</strong><small>Day {item.dueDay} monthly · {item.isActive ? 'Active' : 'Paused'}</small></div>
            <span className="transaction-value">{currencyLabel(item.amount)}</span>
            <div className="transaction-actions">
              <Button kind="secondary" disabled={busy !== null} onClick={() => change(item._id, '/fixed-expenses/' + item._id,
                { title: item.title, categoryId: item.categoryId, amount: item.amount, dueDay: item.dueDay, autoDeduct: item.autoDeduct, isActive: !item.isActive },
                item.isActive ? 'Pause scheduled for next month' : 'Resume scheduled for next month')}>{item.isActive ? 'Pause' : 'Resume'}</Button>
              <button type="button" className="icon-button" aria-label={'Edit ' + item.title} onClick={() => setDialog({ kind: 'fixed', item })}><Pencil size={16} /></button>
              <button type="button" className="icon-button delete" aria-label={'Delete ' + item.title}
                onClick={() => setDialog({ kind: 'fixed', item, remove: true,
                  description: 'Remove this recurring template starting next month? Existing bills and payments will stay in your history.' })}><Trash2 size={16} /></button>
            </div>
          </li>)}</ul> : <Empty icon={CalendarClock} title="No recurring templates" detail="Add rent, utilities, or subscriptions to track them each month." />}
      </section>
    </>}
  </>;
}

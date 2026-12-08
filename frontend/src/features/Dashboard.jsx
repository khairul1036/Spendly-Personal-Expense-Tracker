import { useOutletContext, Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, ChartNoAxesCombined, ChevronRight, CirclePlus, CreditCard, Plus, Wallet, WalletCards } from 'lucide-react';
import { BalanceBreakdown, Transaction } from '../components/Transactions.jsx';
import { Button, Empty, ErrorPanel, Loading, MonthPicker, PageHeading } from '../components/ui.jsx';
import { url, useApi } from '../services/api.js';
import { currencyLabel, monthLabel, today } from '../utils/format.js';

export default function Dashboard() {
  const { user, month, setMonth, setDialog } = useOutletContext();
  const result = useApi(['dashboard', month], url('/dashboard', { month }));
  const localHour = Number(new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Dhaka',
  }).format(new Date()));
  const greeting = localHour < 12 ? 'Good morning' : localHour < 18 ? 'Good afternoon' : 'Good evening';
  const addBalance = () => setDialog({ kind: 'balance' });
  const addExpense = () => setDialog({ kind: 'expense' });
  const summary = result.data?.summary;
  const current = today().slice(0, 7);
  const history = result.data?.history.filter((row) =>
    row.month === month || row.month === current || row.total || row.spent).reverse();

  return <>
    <PageHeading title="My Wallet" detail={greeting + ', ' + user.name.split(/\s+/)[0] + '. Here’s your monthly overview.'}
      actions={<MonthPicker month={month} setMonth={setMonth} />} />
    {result.isPending ? <Loading rows={5} /> : result.isError ? <ErrorPanel error={result.error} retry={result.refetch} /> : <>
      <section className="overview-grid" aria-label="Monthly overview">
        <article className="wallet-card">
          <div className="wallet-top"><span><Wallet size={18} /> Available balance</span><span className="currency-chip">BDT</span></div>
          <div className="wallet-amount">{currencyLabel(summary.remaining)}</div>
          <div className="wallet-period">{monthLabel(month)}{summary.carried > 0 && ' · ' + currencyLabel(summary.carried) + ' carried forward'}</div>
          <div className="wallet-progress" role="meter" aria-label="Balance spent" aria-valuemin={0}
            aria-valuemax={Math.max(100, summary.percent)} aria-valuenow={summary.percent}>
            <span style={{ width: Math.min(100, summary.percent) + '%' }} />
          </div>
          <div className="wallet-progress-label">{summary.total ? summary.percent.toFixed(1) + '% of your balance spent'
            : summary.spent ? 'Expenses recorded before adding balance' : 'Add balance to get started'}</div>
        </article>
        <article className="card metric-card">
          <span className="metric-icon metric-income"><ArrowDownLeft size={23} /></span>
          <div><h2>Total added</h2><strong>{currencyLabel(summary.added)}</strong><small>Balance added this month</small></div>
          <Button kind="secondary" icon={CirclePlus} onClick={addBalance}>Add balance</Button>
        </article>
        <article className="card metric-card">
          <span className="metric-icon metric-expense"><ArrowUpRight size={23} /></span>
          <div><h2>Total expense</h2><strong>{currencyLabel(summary.spent)}</strong><small>Daily and paid fixed expenses</small></div>
          <Button icon={Plus} onClick={addExpense}>Add expense</Button>
        </article>
      </section>
      <div className="dashboard-grid">
        <section className="card">
          <header className="card-heading"><div><h2>Expense breakdown</h2><p>Paid expenses by category</p></div><ChartNoAxesCombined size={20} className="muted" /></header>
          <BalanceBreakdown rows={result.data.categories} total={summary.spent} />
        </section>
        <section className="card">
          <header className="card-heading"><div><h2>Recent transactions</h2><p>Balance and expense activity</p></div>
            <Link className="text-link" to="/expenses">View expenses <ChevronRight size={16} /></Link>
          </header>
          {result.data.recent.length ? <ul className="transactions">{result.data.recent.map((item) => <Transaction key={item._id} item={item} />)}</ul>
            : <Empty icon={CreditCard} title="No transactions yet" detail="Added balance and paid expenses will appear here." />}
        </section>
      </div>
      <section className="card monthly-card">
        <header className="card-heading"><div><h2>Monthly history</h2><p>{month.slice(0, 4)}</p></div>
          <Link className="text-link" to="/reports">View reports <ChevronRight size={16} /></Link>
        </header>
        <div className="history-grid">{history.map((row) =>
          <button type="button" className="history-month" onClick={() => setMonth(row.month)} key={row.month} aria-pressed={row.month === month}>
            <span><strong>{monthLabel(row.month).split(' ')[0]}</strong>{row.month === current && <small>Current</small>}</span>
            <strong className={row.remaining >= 0 ? 'text-positive' : 'text-negative'}>{currencyLabel(row.remaining)} left</strong>
            <small>{currencyLabel(row.total)} balance · {currencyLabel(row.spent)} spent</small>
          </button>)}</div>
        <Link className="text-link balance-link" to="/balance"><WalletCards size={17} /> Balance history <ChevronRight size={16} /></Link>
      </section>
    </>}
  </>;
}

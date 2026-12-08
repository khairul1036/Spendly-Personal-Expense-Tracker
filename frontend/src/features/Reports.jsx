import { useOutletContext } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BalanceBreakdown } from '../components/Transactions.jsx';
import { ErrorPanel, Loading, MonthPicker, PageHeading } from '../components/ui.jsx';
import { url, useApi } from '../services/api.js';
import { currencyLabel, shortMonth } from '../utils/format.js';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const moneyTick = (value) => '৳' + compact.format(value / 100);

export default function Reports() {
  const { month, setMonth } = useOutletContext();
  const report = useApi(['reports', month], url('/reports', { month }));
  const summary = report.data?.summary;
  return <>
    <PageHeading title="Monthly reports" detail="See your spending patterns and compare months."
      actions={<MonthPicker month={month} setMonth={setMonth} />} />
    {report.isPending ? <Loading /> : report.isError ? <ErrorPanel error={report.error} retry={report.refetch} /> : <>
      <section className="report-metrics" aria-label="Month totals">
        {[
          ['Total balance', summary.total], ['Total expense', summary.spent], ['Remaining balance', summary.remaining],
        ].map(([label, value]) => <article className="card report-metric" key={label}><h2>{label}</h2><strong>{currencyLabel(value)}</strong></article>)}
      </section>
      <section className="card section-space">
        <header className="card-heading"><div><h2>Monthly expense report</h2><p>Last {report.data.history.length} months · BDT</p></div></header>
        <div className="comparison-chart">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={report.data.history} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
              <XAxis dataKey="month" tickFormatter={shortMonth} tick={{ fill: 'var(--muted)', fontSize: 13 }} axisLine={false} tickLine={false} />
              <YAxis width={62} tickFormatter={moneyTick} tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => currencyLabel(value)} labelFormatter={shortMonth}
                contentStyle={{ borderRadius: 12, background: 'var(--card)', borderColor: 'var(--line)' }}
                labelStyle={{ color: 'var(--text)' }} cursor={{ fill: 'var(--surface)' }} />
              <Legend />
              <Bar dataKey="total" name="Balance" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={42} />
              <Bar dataKey="spent" name="Expense" fill="#fb7185" radius={[6, 6, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <details className="report-table"><summary>View monthly totals</summary>
          <table><thead><tr><th>Month</th><th>Balance</th><th>Expense</th><th>Remaining</th></tr></thead>
            <tbody>{report.data.history.map((row) => <tr key={row.month}><th scope="row">{shortMonth(row.month)}</th>
              <td>{currencyLabel(row.total)}</td><td>{currencyLabel(row.spent)}</td><td>{currencyLabel(row.remaining)}</td></tr>)}</tbody>
          </table>
        </details>
      </section>
      <div className="dashboard-grid">
        <section className="card"><header className="card-heading"><h2>Expense breakdown</h2></header>
          <BalanceBreakdown rows={report.data.categories} total={summary.spent} />
        </section>
        <section className="card"><header className="card-heading"><h2>Fixed and daily expenses</h2></header>
          <div className="split-spending"><div className="split-track">
            <span style={{ width: (summary.spent ? summary.fixed / summary.spent * 100 : 0) + '%' }} />
          </div><p><span><i /> Paid fixed expenses</span><strong>{currencyLabel(summary.fixed)}</strong></p>
            <p><span><i /> Daily expenses</span><strong>{currencyLabel(summary.regular)}</strong></p>
          </div>
        </section>
      </div>
    </>}
  </>;
}

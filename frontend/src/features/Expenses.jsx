import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, WalletCards } from 'lucide-react';
import { Transaction } from '../components/Transactions.jsx';
import { Button, Empty, ErrorPanel, Loading, MonthPicker, PageHeading, Pager } from '../components/ui.jsx';
import { url, useApi } from '../services/api.js';

export default function Expenses({ balance = false }) {
  const { month, setMonth, setDialog } = useOutletContext();
  const [paging, setPaging] = useState({ month, page: 1 });
  const page = paging.month === month ? paging.page : 1;
  const setPage = (number) => setPaging({ month, page: number });
  const [filters, setFilters] = useState({ q: '', categoryId: '', from: '', to: '' });
  const invalidDates = filters.from && filters.to && filters.from > filters.to;
  const kind = balance ? 'balance' : 'expense';
  const endpoint = balance ? '/balances' : '/expenses';
  const params = balance ? { month, page } : { month, page, ...filters };
  const list = useApi([kind, params], url(endpoint, params), { enabled: !invalidDates });
  const categories = useApi(['categories', 'all'], '/categories?includeArchived=true', { enabled: !balance });
  const options = categories.data || [];

  function update(key, value) {
    setFilters((existing) => ({ ...existing, [key]: value }));
    setPage(1);
  }
  const add = () => setDialog({ kind });

  return <>
    <PageHeading title={balance ? 'Balance history' : 'Expenses'}
      detail={balance ? 'Review the money you’ve added to your wallet.' : 'Track and find your daily spending.'}
      actions={<><MonthPicker month={month} setMonth={setMonth} /><Button icon={Plus} onClick={add}>Add {kind}</Button></>} />
    {!balance && <section className="card filter-card" aria-label="Expense filters">
      <label className="search-field"><Search size={19} /><input type="search" placeholder="Search expenses" aria-label="Search expenses"
        value={filters.q} maxLength={100} onChange={(event) => update('q', event.target.value)} /></label>
      <label className="filter-field"><span>Category</span><select value={filters.categoryId} onChange={(event) => update('categoryId', event.target.value)}>
        <option value="">All categories</option>
        {options.map((category) => <option key={category._id} value={category._id}>{category.name}{category.archived ? ' (archived)' : ''}</option>)}
      </select></label>
      <label className="filter-field"><span>From</span><input type="date" min="1900-01-01" max="2199-12-31" value={filters.from} onChange={(event) => update('from', event.target.value)} /></label>
      <label className="filter-field"><span>To</span><input type="date" min="1900-01-01" max="2199-12-31" value={filters.to} onChange={(event) => update('to', event.target.value)} /></label>
    </section>}
    {invalidDates ? <p className="form-error" role="alert">Choose an end date on or after the start date.</p> : list.isPending ? <Loading />
      : list.isError ? <ErrorPanel error={list.error} retry={list.refetch} /> : <section className="card">
        <header className="card-heading">
          <div><h2>{balance ? 'Balance entries' : 'All expenses'}</h2><p>{list.data.total} {list.data.total === 1 ? 'entry' : 'entries'}</p></div>
          {!balance && <Link className="text-link" to="/settings#categories"><SlidersHorizontal size={17} /> Categories</Link>}
        </header>
        {list.data.items.length ? <ul className="transactions">
          {list.data.items.map((entry) => {
            const editable = entry.type !== 'fixed';
            const item = balance ? { ...entry, type: 'balance' } : entry;
            return <Transaction key={entry._id} item={item} category={options.find(({ _id }) => _id === entry.categoryId)}
              edit={editable ? () => setDialog({ kind, item }) : undefined}
              remove={editable ? () => setDialog({ kind, item, remove: true }) : undefined} />;
          })}
        </ul> : <Empty icon={balance ? WalletCards : undefined} title={Object.values(filters).some(Boolean) ? 'No matching expenses' : 'No entries this month'}
          detail="Choose a different month or adjust your filters." />}
        <Pager data={list.data} page={page} setPage={setPage} />
      </section>}
  </>;
}

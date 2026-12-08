import { ArrowDownLeft, CalendarClock, Pencil, ReceiptText, Trash2, Wallet } from 'lucide-react';
import { currencyLabel, dateLabel, icons } from '../utils/format.js';

export function Transaction({ item, category, edit, remove, children }) {
  const isBalance = item.type === 'balance';
  const Icon = isBalance ? ArrowDownLeft : item.type === 'fixed' ? CalendarClock : icons[category?.icon] || ReceiptText;
  const subtitle = [dateLabel(item.date), isBalance ? 'Balance added' : item.categoryName, item.paymentMethod].filter(Boolean);
  return <li className="transaction">
    <span className={'transaction-icon' + (isBalance ? ' positive' : '')}
      style={!isBalance && item.categoryColor ? { color: item.categoryColor, background: item.categoryColor + '1b' } : undefined}>
      <Icon size={19} aria-hidden="true" />
    </span>
    <div className="transaction-info">
      <strong>{item.title || item.source}</strong>
      <small>{subtitle.join(' · ')}</small>
      {item.note && <small>{item.note}</small>}
    </div>
    <span className={'transaction-value ' + (isBalance ? 'text-positive' : 'text-negative')}>
      {isBalance ? '+' : '−'}{currencyLabel(item.amount)}
    </span>
    {(edit || remove || children) && <div className="transaction-actions">
      {edit && <button type="button" className="icon-button" aria-label={'Edit ' + (item.title || item.source)} onClick={edit}><Pencil size={16} /></button>}
      {remove && <button type="button" className="icon-button delete" aria-label={'Delete ' + (item.title || item.source)} onClick={remove}><Trash2 size={16} /></button>}
      {children}
    </div>}
  </li>;
}

export function BalanceBreakdown({ rows, total }) {
  if (!rows.length) return <div className="breakdown-empty">
    <div className="empty-ring"><Wallet size={26} /></div><p>Paid expenses will appear here.</p>
  </div>;
  let offset = 0;
  const gradient = rows.map(({ amount, color }) => {
    const from = offset;
    offset += amount / total * 100;
    return (color || '#64748b') + ' ' + from + '% ' + offset + '%';
  }).join(', ');
  return <div className="breakdown">
    <div className="expense-ring" style={{ background: 'conic-gradient(' + gradient + ')' }} aria-label="Expense distribution">
      <div><small>Total spent</small><strong>{currencyLabel(total)}</strong></div>
    </div>
    <ul className="breakdown-list">
      {rows.map((row) => <li key={row._id}><span className="category-dot" style={{ background: row.color }} />
        <span>{row.name}</span><strong>{currencyLabel(row.amount)}</strong></li>)}
    </ul>
  </div>;
}

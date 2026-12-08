import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleAlert, ReceiptText, X } from 'lucide-react';
import { monthLabel, shiftMonth } from '../utils/format.js';

export function Button({ children, icon: Icon, kind = 'primary', className = '', ...props }) {
  return <button type="button" className={'button button-' + kind + ' ' + className} {...props}>
    {Icon && <Icon size={18} aria-hidden="true" />}{children}
  </button>;
}

export function Empty({ title, detail, children, icon: Icon = ReceiptText }) {
  return <div className="empty">
    <span className="empty-icon"><Icon size={23} /></span>
    <strong>{title}</strong>
    {detail && <p>{detail}</p>}
    {children}
  </div>;
}

export function Loading({ rows = 3 }) {
  return <div className="card skeleton-list" aria-label="Loading" role="status">
    {Array.from({ length: rows }, (_, index) => <div className="skeleton" key={index} />)}
  </div>;
}

export function ErrorPanel({ error, retry }) {
  return <div className="card"><Empty icon={CircleAlert} title="Unable to load this page" detail={error?.message}>
    {retry && <Button kind="secondary" onClick={retry}>Try again</Button>}
  </Empty></div>;
}

export function PageHeading({ title, detail, actions }) {
  return <header className="page-heading">
    <div><h1>{title}</h1>{detail && <p>{detail}</p>}</div>
    {actions && <div className="heading-actions">{actions}</div>}
  </header>;
}

export function MonthPicker({ month, setMonth }) {
  const [draft, setDraft] = useState(null);
  function apply(event) {
    event.preventDefault();
    setMonth(Number(draft.year) + '-' + draft.month);
    setDraft(null);
  }
  return <><div className="month-picker" aria-label="Reporting month">
    <button type="button" className="icon-button" aria-label="Previous month" disabled={month === '1900-01'}
      onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={19} /></button>
    <button type="button" className="month-field" aria-label={'Select month and year, ' + monthLabel(month)}
      onClick={() => setDraft({ year: month.slice(0, 4), month: month.slice(5) })}>{monthLabel(month)}</button>
    <button type="button" className="icon-button" aria-label="Next month" disabled={month === '2199-12'}
      onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={19} /></button>
  </div>
    {draft && <Modal title="Select month and year" onClose={() => setDraft(null)}>
      <form className="form-stack" onSubmit={apply}>
        <div className="form-grid">
          <Field label="Month"><select value={draft.month} onChange={(event) => setDraft({ ...draft, month: event.target.value })}>
            {Array.from({ length: 12 }, (_, index) => {
              const number = String(index + 1).padStart(2, '0');
              return <option value={number} key={number}>{monthLabel('2000-' + number).split(' ')[0]}</option>;
            })}
          </select></Field>
          <Field label="Year"><input type="number" min="1900" max="2199" required value={draft.year}
            onChange={(event) => setDraft({ ...draft, year: event.target.value })} /></Field>
        </div>
        <div className="form-actions"><Button kind="secondary" onClick={() => setDraft(null)}>Cancel</Button>
          <Button type="submit">Apply</Button></div>
      </form>
    </Modal>}
  </>;
}

export function Modal({ title, onClose, children, busy = false }) {
  const node = useRef(null);
  useEffect(() => {
    const dialog = node.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={node} className="sheet" aria-label={title}
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
    onClick={(event) => { if (!busy && event.target === event.currentTarget) onClose(); }}>
    <section className="sheet-content">
      <div className="sheet-handle" />
      <header className="card-heading">
        <h2>{title}</h2>
        <button type="button" className="icon-button" disabled={busy} aria-label="Close dialog" onClick={onClose}><X size={20} /></button>
      </header>
      {children}
    </section>
  </dialog>;
}

export function Field({ label, error, children }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>;
}

export function Pager({ data, page, setPage }) {
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  if (pages === 1 && page === 1) return null;
  return <div className="pager">
    <Button kind="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
    <span>Page {page} of {pages}</span>
    <Button kind="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
  </div>;
}

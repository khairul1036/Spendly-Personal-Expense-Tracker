import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Field, Modal } from '../components/ui.jsx';
import { api, useApi } from '../services/api.js';
import { amountInput, colors, icons, paymentMethods, sources, today } from '../utils/format.js';
import { forms } from './forms.js';

const kinds = {
  balance: { label: 'balance', path: '/balances', removed: 'Balance entry removed' },
  expense: { label: 'expense', path: '/expenses', removed: 'Expense removed' },
  fixed: { label: 'fixed expense', path: '/fixed-expenses', removed: 'Fixed expense removed from future months' },
  category: { label: 'category', path: '/categories', removed: 'Category archived' },
};

export function LedgerDialog({ dialog, month, close, onSaved }) {
  const { kind, item, remove, title, description } = dialog;
  const metadata = kinds[kind];
  const needsCategory = !remove && (kind === 'expense' || kind === 'fixed');
  const categories = useApi(['categories', 'all'], '/categories?includeArchived=true', { enabled: needsCategory });
  const now = today();
  const defaults = {
    title: item?.title || '', name: item?.name || '', amount: amountInput(item?.amount),
    note: item?.note || '', date: item?.date || (month === now.slice(0, 7) ? now : month + '-01'),
    source: item?.source || 'Salary', paymentMethod: item?.paymentMethod || 'Cash',
    categoryId: item?.categoryId || '', dueDay: item?.dueDay || 1,
    isActive: item?.isActive ?? true, autoDeduct: item?.autoDeduct ?? false,
    color: item?.color || colors[0], icon: item?.icon || 'shapes',
  };
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: remove ? undefined : zodResolver(forms[kind]), defaultValues: defaults,
  });
  async function save(values) {
    clearErrors('root');
    try {
      const path = metadata.path + (item ? '/' + item._id : '');
      await api(path, { method: remove ? 'DELETE' : item ? 'PATCH' : 'POST', body: remove ? undefined : values });
      await onSaved(remove ? metadata.removed : item ? 'Changes saved' : kind === 'balance' ? 'Balance added' : 'New ' + metadata.label + ' added');
    } catch (error) {
      if (error.fields?.length) {
        for (const field of error.fields) setError(field.path[0] || 'root', { message: field.message });
      } else setError('root', { message: error.message });
    }
  }
  const options = categories.data?.filter((category) => !category.archived || category._id === item?.categoryId) || [];
  const action = remove ? 'Delete' : item ? 'Edit' : 'Add';
  return <Modal title={title || action + ' ' + metadata.label} onClose={close} busy={isSubmitting}>
    <form className="form-stack" onSubmit={handleSubmit(save)} noValidate>
      {remove ? <p className="muted">{description || 'Delete this entry? This will update your monthly totals.'}</p> : <>
        {kind === 'category' ? <>
          <Field label="Category name" error={errors.name?.message}><input {...register('name')} placeholder="e.g. Subscriptions" /></Field>
          <div className="form-grid">
            <Field label="Color" error={errors.color?.message}><input type="color" {...register('color')} /></Field>
            <Field label="Icon" error={errors.icon?.message}><select {...register('icon')}>
              {Object.keys(icons).map((icon) => <option key={icon} value={icon}>{icon}</option>)}
            </select></Field>
          </div>
        </> : <>
          {kind !== 'balance' && <Field label="Title" error={errors.title?.message}><input {...register('title')} placeholder={kind === 'fixed' ? 'e.g. House rent' : 'e.g. Lunch'} /></Field>}
          <div className="form-grid">
            <Field label="Amount (৳)" error={errors.amount?.message}><input inputMode="decimal" {...register('amount')} placeholder="0.00" /></Field>
            {kind === 'fixed'
              ? <Field label="Due day" error={errors.dueDay?.message}><input type="number" min="1" max="31" {...register('dueDay', { valueAsNumber: true })} /></Field>
              : <Field label="Date" error={errors.date?.message}><input type="date" min="1900-01-01" max="2199-12-31" {...register('date')} /></Field>}
          </div>
          {kind === 'balance' && <Field label="Source" error={errors.source?.message}><select {...register('source')}>
            {sources.map((source) => <option key={source}>{source}</option>)}
          </select></Field>}
          {needsCategory && <Field label="Category" error={errors.categoryId?.message || categories.error?.message}>
            {categories.isPending ? <select disabled aria-label="Category"><option>Loading categories…</option></select>
              : <select key={item?.categoryId || 'category'} {...register('categoryId')}>
                <option value="">Choose a category</option>
                {options.map((category) => <option key={category._id} value={category._id}>{category.name}{category.archived ? ' (archived)' : ''}</option>)}
              </select>}
          </Field>}
          {kind === 'expense' && <Field label="Payment method" error={errors.paymentMethod?.message}><select {...register('paymentMethod')}>
            {paymentMethods.map((method) => <option key={method}>{method}</option>)}
          </select></Field>}
          {kind !== 'fixed' ? <Field label="Note (optional)" error={errors.note?.message}>
            <textarea {...register('note')} rows="2" placeholder="Add a note" />
          </Field> : <>
            {item && <p className="muted">Changes take effect next month. This month's bill keeps its current amount and payment settings.</p>}
            <label className="check"><input type="checkbox" {...register('isActive')} /> Active</label>
            <label className="check"><input type="checkbox" {...register('autoDeduct')} /> Auto deduct on the due date</label>
          </>}
        </>}
      </>}
      {errors.root && <p className="form-error" role="alert">{errors.root.message}</p>}
      <div className="form-actions">
        <Button kind="secondary" onClick={close} disabled={isSubmitting}>Cancel</Button>
        <Button kind={remove ? 'danger' : 'primary'} type="submit" disabled={isSubmitting || (needsCategory && !options.length)}>
          {isSubmitting ? 'Saving…' : remove ? (kind === 'category' ? 'Archive' : 'Delete') : item ? 'Save changes' : 'Add ' + metadata.label}
        </Button>
      </div>
    </form>
  </Modal>;
}

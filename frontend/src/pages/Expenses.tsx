import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, ReceiptText, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { Expense, Group } from '../types';
import { formatDate, formatMoney } from '../components/format';
import { useAsyncData } from '../hooks/useAsyncData';
import Loading from '../components/Loading';
import Notice from '../components/Notice';
import EmptyState from '../components/EmptyState';

export default function Expenses() {
  const location = useLocation();
  const { data, loading, error, refresh } = useAsyncData(async () => {
    const [expenseResponse, groupResponse] = await Promise.all([api.get<Expense[]>('/expenses'), api.get<Group[]>('/groups')]);
    return { expenses: expenseResponse.data, groups: groupResponse.data };
  }, []);
  const [message, setMessage] = useState((location.state as { message?: string } | null)?.message || '');
  const [filter, setFilter] = useState('all');

  async function removeExpense(expense: Expense) {
    if (!window.confirm(`Delete "${expense.title}" (${formatMoney(expense.amount)})? This cannot be undone.`)) return;
    try {
      await api.delete(`/expenses/${expense._id}`);
      setMessage('Expense deleted.');
      await refresh();
    } catch (caught) {
      setMessage(getErrorMessage(caught));
    }
  }

  if (loading) return <Loading label="Loading expense history…" />;
  const expenses = data?.expenses.filter((expense) => filter === 'all' || expense.groupId === filter) || [];
  const groupName = (id: string) => data?.groups.find((group) => group._id === id)?.name || 'Deleted group';
  const memberName = (expense: Expense) => data?.groups.find((group) => group._id === expense.groupId)?.members.find((member) => member._id === expense.paidBy)?.name || 'Unknown member';
  return <>
    <div className="page-heading heading-with-action"><div><span className="eyebrow">TRANSACTION LOG</span><h1>Expense history</h1><p>Every shared expense, all in one place.</p></div><Link className="button button-primary" to="/expenses/new"><Plus size={18} /> Add expense</Link></div>
    <Notice message={message || error} success={Boolean(message && !error)} />
    <section className="panel table-panel"><div className="panel-heading"><div><h2>All expenses</h2><p>{expenses.length} transaction{expenses.length === 1 ? '' : 's'} · Total {formatMoney(expenses.reduce((sum, expense) => sum + expense.amount, 0))}</p></div><label className="filter-label">Group<select className="input filter-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All groups</option>{data?.groups.map((group) => <option key={group._id} value={group._id}>{group.name}</option>)}</select></label></div>
      {expenses.length ? <div className="table-scroll"><table><thead><tr><th>EXPENSE</th><th>GROUP</th><th>PAID BY</th><th>DATE</th><th className="align-right">AMOUNT</th><th /></tr></thead><tbody>{expenses.map((expense) => <tr key={expense._id}><td><span className="expense-name-cell"><span className="table-icon"><ReceiptText size={17} /></span><span><strong>{expense.title}</strong><small className="table-subtext">{expense.description || (expense.splitMethod === 'equal' ? 'Split equally' : 'Custom split')}</small></span></span></td><td>{groupName(expense.groupId)}</td><td>{memberName(expense)}</td><td>{formatDate(expense.createdAt)}</td><td className="align-right amount-cell">{formatMoney(expense.amount)}</td><td className="align-right"><button className="icon-button danger-hover" title={`Delete ${expense.title}`} onClick={() => void removeExpense(expense)}><Trash2 size={16} /></button></td></tr>)}</tbody></table></div> : <EmptyState title="No expenses found" description={filter === 'all' ? 'Your group transactions will appear here.' : 'There are no expenses for this group yet.'} />}
    </section>
  </>;
}

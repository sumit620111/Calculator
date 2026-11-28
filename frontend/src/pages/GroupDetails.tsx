import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Plus, UsersRound } from 'lucide-react';
import api from '../services/api';
import { Expense, Group, GroupBalances } from '../types';
import { formatDate, formatMoney, initials } from '../components/format';
import { useAsyncData } from '../hooks/useAsyncData';
import Loading from '../components/Loading';
import Notice from '../components/Notice';
import EmptyState from '../components/EmptyState';

interface GroupPageData {
  group: Group;
  expenses: Expense[];
  balances: GroupBalances;
}

export default function GroupDetails() {
  const { id = '' } = useParams();
  const { data, loading, error } = useAsyncData(async (): Promise<GroupPageData> => {
    const [groupResponse, expenseResponse, balanceResponse] = await Promise.all([
      api.get<Group>(`/groups/${id}`),
      api.get<Expense[]>(`/expenses?groupId=${encodeURIComponent(id)}`),
      api.get<GroupBalances>(`/groups/${id}/balances`),
    ]);
    return { group: groupResponse.data, expenses: expenseResponse.data, balances: balanceResponse.data };
  }, [id]);

  if (loading) return <Loading label="Loading group details…" />;
  if (error || !data) return <><Link className="back-link" to="/groups"><ArrowLeft size={16} /> All groups</Link><Notice message={error || 'Group not found.'} /></>;
  const { group, expenses, balances } = data;
  const member = (memberId: string) => group.members.find((item) => item._id === memberId)?.name || 'Unknown member';
  return <>
    <Link className="back-link" to="/groups"><ArrowLeft size={16} /> All groups</Link>
    <div className="page-heading heading-with-action"><div><span className="eyebrow">GROUP DETAILS</span><h1>{group.name}</h1><p>{group.members.length} members · Created {formatDate(group.createdAt)}</p></div><Link className="button button-primary" to={`/expenses/new?group=${group._id}`}><Plus size={18} /> Add expense</Link></div>
    <div className="group-detail-grid">
      <section className="panel"><div className="panel-heading"><div><h2>Members & balances</h2><p>Net position in this group</p></div><span className="panel-heading-icon"><UsersRound size={18} /></span></div>
        <div className="member-balance-list">{balances.members.map((person) => <div className="member-balance-row" key={person.memberId}><span className="avatar">{initials(person.name)}</span><div className="balance-person"><strong>{person.name}</strong><small>Paid {formatMoney(person.totalPaid)} · Share {formatMoney(person.totalOwed)}</small></div><span className={`balance-value ${person.netBalance >= 0 ? 'positive' : 'negative'}`}>{person.netBalance >= 0 ? '+' : '−'}{formatMoney(Math.abs(person.netBalance))}</span></div>)}</div>
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Suggested settlements</h2><p>Optimized transfers to settle up</p></div></div>
        {balances.suggestions.length ? <div className="suggestion-list">{balances.suggestions.map((suggestion, index) => <div className="suggestion-card" key={`${suggestion.fromMemberId}-${suggestion.toMemberId}-${index}`}><div><strong>{suggestion.from}</strong><small>pays</small><strong>{suggestion.to}</strong></div><span>{formatMoney(suggestion.amount)}</span></div>)}</div> : <EmptyState title="All settled up" description="There are no outstanding balances in this group." />}
        <Link className="text-link lower-link" to="/settlements">Go to settlements <ArrowRight size={15} /></Link>
      </section>
    </div>
    <section className="panel table-panel"><div className="panel-heading"><div><h2>Group expenses</h2><p>{expenses.length} recorded transaction{expenses.length === 1 ? '' : 's'}</p></div><span className="group-expense-total">{formatMoney(expenses.reduce((sum, expense) => sum + expense.amount, 0))}</span></div>
      {expenses.length ? <div className="table-scroll"><table><thead><tr><th>EXPENSE</th><th>PAID BY</th><th>DATE</th><th className="align-right">AMOUNT</th></tr></thead><tbody>{expenses.map((expense) => <tr key={expense._id}><td><strong>{expense.title}</strong><small className="table-subtext">{expense.description || (expense.splitMethod === 'equal' ? 'Split equally' : 'Custom split')}</small></td><td>{member(expense.paidBy)}</td><td>{formatDate(expense.createdAt)}</td><td className="align-right amount-cell">{formatMoney(expense.amount)}</td></tr>)}</tbody></table></div> : <EmptyState title="No expenses in this group" description="Add an expense to start tracking balances." />}
    </section>
  </>;
}

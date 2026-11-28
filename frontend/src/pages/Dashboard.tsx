import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, UsersRound, Wallet, ReceiptText, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { Expense, Group, GroupBalances } from '../types';
import { formatDate, formatMoney, initials } from '../components/format';
import Loading from '../components/Loading';
import Notice from '../components/Notice';
import EmptyState from '../components/EmptyState';

export default function Dashboard() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<GroupBalances[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [groupResponse, expenseResponse] = await Promise.all([
          api.get<Group[]>('/groups'),
          api.get<Expense[]>('/expenses'),
        ]);
        const balanceResponses = await Promise.all(
          groupResponse.data.map((group) => api.get<GroupBalances>(`/groups/${group._id}/balances`)),
        );
        if (active) {
          setGroups(groupResponse.data);
          setExpenses(expenseResponse.data);
          setBalances(balanceResponses.map((response) => response.data));
        }
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  if (loading) return <Loading label="Loading your dashboard…" />;
  const memberCount = groups.reduce((count, group) => count + group.members.length, 0);
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const allBalances = balances.flatMap((balance) => balance.members.map((member) => ({
    ...member,
    groupName: groups.find((group) => group._id === balance.groupId)?.name || 'Group',
  }))).filter((member) => Math.abs(member.netBalance) >= 0.01);
  const recent = [...expenses].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 5);
  const groupName = (id: string) => groups.find((group) => group._id === id)?.name || 'Deleted group';
  const memberName = (groupId: string, memberId: string) =>
    groups.find((group) => group._id === groupId)?.members.find((member) => member._id === memberId)?.name || 'Member';

  return (
    <>
      <div className="page-heading heading-with-action">
        <div><span className="eyebrow">YOUR OVERVIEW</span><h1>Good to see you again <span className="wave">✦</span></h1><p>Here’s what’s happening across your groups.</p></div>
        <Link className="button button-primary" to="/expenses/new"><Plus size={18} /> Add an expense</Link>
      </div>
      <Notice message={error} />
      <section className="stats-grid">
        <article className="stat-card"><div className="stat-top"><span>Total group expenses</span><span className="stat-icon purple"><Wallet size={19} /></span></div><strong>{formatMoney(totalSpent)}</strong><small className="stat-foot"><span className="stat-caption">Across all your groups</span></small></article>
        <article className="stat-card"><div className="stat-top"><span>Active groups</span><span className="stat-icon blue"><UsersRound size={19} /></span></div><strong>{groups.length}</strong><small className="stat-foot"><span className="stat-caption">Shared spaces</span></small></article>
        <article className="stat-card"><div className="stat-top"><span>Total members</span><span className="stat-icon orange"><UsersRound size={19} /></span></div><strong>{memberCount}</strong><small className="stat-foot"><span className="stat-caption">Across all groups</span></small></article>
        <article className="stat-card"><div className="stat-top"><span>Recorded expenses</span><span className="stat-icon green"><ReceiptText size={19} /></span></div><strong>{expenses.length}</strong><small className="stat-foot"><span className="stat-caption">So far, so good</span></small></article>
      </section>
      <div className="dashboard-columns">
        <section className="panel recent-panel">
          <div className="panel-heading"><div><h2>Recent expenses</h2><p>Your latest group activity</p></div><Link to="/expenses" className="text-link">View all <ArrowRight size={15} /></Link></div>
          {recent.length ? <div className="activity-list">{recent.map((expense) => <div className="activity-row" key={expense._id}>
            <div className="activity-icon"><ReceiptText size={18} /></div>
            <div className="activity-main"><strong>{expense.title}</strong><small>{groupName(expense.groupId)} · Paid by {memberName(expense.groupId, expense.paidBy)}</small></div>
            <div className="activity-amount"><strong>{formatMoney(expense.amount)}</strong><small>{formatDate(expense.createdAt)}</small></div>
          </div>)}</div> : <EmptyState title="No expenses yet" description="Add your first expense to see activity here." />}
        </section>
        <section className="panel balance-panel">
          <div className="panel-heading"><div><h2>Balances</h2><p>Who owes and who’s owed</p></div><Link to="/settlements" className="text-link">Settle up <ArrowRight size={15} /></Link></div>
          {allBalances.length ? <div className="balance-list">{allBalances.slice(0, 6).map((balance, index) => {
            const owed = balance.netBalance < 0;
            return <div className="balance-row" key={`${balance.memberId}-${balance.groupName}-${index}`}>
              <div className="avatar">{initials(balance.name)}</div>
              <div className="balance-person"><strong>{balance.name}</strong><small>{balance.groupName}</small></div>
              <div className={`balance-value ${owed ? 'negative' : 'positive'}`}><span>{owed ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}</span>{formatMoney(Math.abs(balance.netBalance))}</div>
            </div>;
          })}</div> : <EmptyState title="All settled up" description="Once you add expenses, member balances will appear here." />}
        </section>
      </div>
      <section className="panel groups-panel">
        <div className="panel-heading"><div><h2>Your groups</h2><p>Manage shared expenses in one place</p></div><Link to="/groups" className="text-link">See groups <ArrowRight size={15} /></Link></div>
        {groups.length ? <div className="group-cards">{groups.slice(0, 3).map((group, index) => <Link className="mini-group-card" to={`/groups/${group._id}`} key={group._id}>
          <span className={`group-symbol color-${index % 4}`}><UsersRound size={20} /></span><strong>{group.name}</strong><small>{group.members.length} members · {formatMoney(expenses.filter((item) => item.groupId === group._id).reduce((sum, item) => sum + item.amount, 0))}</small><ArrowRight size={16} className="mini-arrow" />
        </Link>)}</div> : <EmptyState title="Create your first group" description="Trips, roommates, and dinner plans—all in one place." />}
      </section>
    </>
  );
}

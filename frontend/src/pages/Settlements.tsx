import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowRight, Check, CircleDollarSign } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { Group, GroupBalances, Settlement } from '../types';
import { formatDate, formatMoney } from '../components/format';
import { useAsyncData } from '../hooks/useAsyncData';
import Loading from '../components/Loading';
import Notice from '../components/Notice';
import EmptyState from '../components/EmptyState';

interface SettlementData {
  groups: Group[];
  settlements: Settlement[];
  balances: GroupBalances[];
}

export default function Settlements() {
  const { data, loading, error, refresh } = useAsyncData(async (): Promise<SettlementData> => {
    const [groupResponse, settlementResponse] = await Promise.all([api.get<Group[]>('/groups'), api.get<Settlement[]>('/settlements')]);
    const balanceResponses = await Promise.all(groupResponse.data.map((group) => api.get<GroupBalances>(`/groups/${group._id}/balances`)));
    return { groups: groupResponse.data, settlements: settlementResponse.data, balances: balanceResponses.map((response) => response.data) };
  }, []);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');

  const suggestions = useMemo(() => data?.balances.flatMap((balance) => {
    const group = data.groups.find((item) => item._id === balance.groupId);
    return balance.suggestions.map((suggestion, index) => ({ ...suggestion, groupId: balance.groupId, groupName: group?.name || 'Group', key: `${balance.groupId}-${suggestion.fromMemberId}-${suggestion.toMemberId}-${index}` }));
  }) || [], [data]);

  async function recordSuggestion(suggestion: typeof suggestions[number]) {
    setBusy(suggestion.key);
    setMessage('');
    try {
      await api.post('/settlements', { groupId: suggestion.groupId, fromMemberId: suggestion.fromMemberId, toMemberId: suggestion.toMemberId, amount: suggestion.amount, status: 'pending' });
      setMessage('Settlement recorded. Mark it complete once the payment has been made.');
      await refresh();
    } catch (caught) {
      setMessage(getErrorMessage(caught));
    } finally {
      setBusy('');
    }
  }

  async function completeSettlement(settlement: Settlement) {
    setBusy(settlement._id);
    setMessage('');
    try {
      await api.patch(`/settlements/${settlement._id}`, { status: 'completed' });
      setMessage('Settlement marked complete. Balances have been updated.');
      await refresh();
    } catch (caught) {
      setMessage(getErrorMessage(caught));
    } finally {
      setBusy('');
    }
  }

  if (loading) return <Loading label="Calculating balances…" />;
  const groupName = (id: string) => data?.groups.find((group) => group._id === id)?.name || 'Deleted group';
  const personName = (groupId: string, id: string) => data?.groups.find((group) => group._id === groupId)?.members.find((member) => member._id === id)?.name || 'Member';
  const pending = data?.settlements.filter((settlement) => settlement.status === 'pending') || [];
  const completed = data?.settlements.filter((settlement) => settlement.status === 'completed') || [];
  return <>
    <div className="page-heading"><span className="eyebrow">CLEAR THE TAB</span><h1>Settlements</h1><p>Fair, simple transfers to bring everyone’s group balance to zero.</p></div>
    <Notice message={message || error} success={Boolean(message && !error)} />
    <section className="panel settlement-summary"><span className="settlement-summary-icon"><CircleDollarSign size={23} /></span><div><strong>{suggestions.length ? `${suggestions.length} transfer${suggestions.length === 1 ? '' : 's'} suggested` : 'You’re all settled up'}</strong><p>{suggestions.length ? 'Record a suggestion, then mark it complete after payment.' : 'No outstanding balances across your groups.'}</p></div><span className="settlement-summary-count">{suggestions.length}</span></section>
    <div className="settlement-columns">
      <section className="panel"><div className="panel-heading"><div><h2>Suggested transfers</h2><p>Optimized to minimize the number of payments</p></div></div>
        {suggestions.length ? <div className="settlement-list">{suggestions.map((suggestion) => <article className="settlement-card" key={suggestion.key}><span className="settlement-arrow"><ArrowDownLeft size={19} /></span><div className="settlement-info"><div className="settlement-flow"><strong>{suggestion.from}</strong><ArrowRight size={15} /><strong>{suggestion.to}</strong></div><small>{suggestion.groupName}</small></div><strong className="settlement-amount">{formatMoney(suggestion.amount)}</strong><button className="button button-outline button-small" disabled={busy === suggestion.key} onClick={() => void recordSuggestion(suggestion)}>{busy === suggestion.key ? 'Saving…' : 'Record'}</button></article>)}</div> : <EmptyState title="Nothing to settle" description="New suggestions appear as soon as group expenses are added." />}
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Recorded settlements</h2><p>Track pending and completed payments</p></div></div>
        {pending.length || completed.length ? <div className="settlement-list">{[...pending, ...completed].map((settlement) => <article className="settlement-card recorded-card" key={settlement._id}><span className={`settlement-arrow ${settlement.status === 'completed' ? 'settlement-complete' : ''}`}>{settlement.status === 'completed' ? <Check size={18} /> : <ArrowDownLeft size={19} />}</span><div className="settlement-info"><div className="settlement-flow"><strong>{personName(settlement.groupId, settlement.fromMemberId)}</strong><ArrowRight size={15} /><strong>{personName(settlement.groupId, settlement.toMemberId)}</strong></div><small>{groupName(settlement.groupId)} · {formatDate(settlement.createdAt)}</small></div><strong className="settlement-amount">{formatMoney(settlement.amount)}</strong>{settlement.status === 'pending' ? <button className="button button-primary button-small" disabled={busy === settlement._id} onClick={() => void completeSettlement(settlement)}>{busy === settlement._id ? 'Saving…' : 'Mark paid'}</button> : <span className="completed-label"><Check size={14} /> Completed</span>}</article>)}</div> : <EmptyState title="No settlements recorded" description="Record a suggested transfer to track payments here." />}
      </section>
    </div>
  </>;
}

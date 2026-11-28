import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ReceiptText } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { Group } from '../types';
import { formatMoney } from '../components/format';
import { useAsyncData } from '../hooks/useAsyncData';
import Loading from '../components/Loading';
import Notice from '../components/Notice';

export default function AddExpense() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: groups, loading, error } = useAsyncData(async () => (await api.get<Group[]>('/groups')).data);
  const [groupId, setGroupId] = useState(params.get('group') || '');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [description, setDescription] = useState('');
  const [splitMethod, setSplitMethod] = useState<'equal' | 'custom'>('equal');
  const [shares, setShares] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const selectedGroup = groups?.find((group) => group._id === groupId);

  useEffect(() => {
    if (selectedGroup && !selectedGroup.members.some((member) => member._id === paidBy)) setPaidBy(selectedGroup.members[0]?._id || '');
  }, [selectedGroup, paidBy]);

  const amountNumber = Number(amount);
  const equalShares = useMemo(() => {
    const memberCount = selectedGroup?.members.length || 0;
    if (!memberCount || !Number.isFinite(amountNumber) || amountNumber <= 0) return {};
    const totalCents = Math.round(amountNumber * 100);
    const baseCents = Math.floor(totalCents / memberCount);
    const extraCents = totalCents % memberCount;
    return Object.fromEntries(selectedGroup!.members.map((member, index) => [
      member._id,
      (baseCents + (index < extraCents ? 1 : 0)) / 100,
    ])) as Record<string, number>;
  }, [amountNumber, selectedGroup]);
  const customTotal = useMemo(() => Object.values(shares).reduce((sum, share) => sum + (Number(share) || 0), 0), [shares]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    const splits = selectedGroup?.members.map((member) => ({
      memberId: member._id,
      amount: splitMethod === 'equal' ? equalShares[member._id] : Number(shares[member._id] || 0),
    })) || [];
    if (splitMethod === 'custom' && Math.round(customTotal * 100) !== Math.round(amountNumber * 100)) {
      setMessage('Custom member shares must add up exactly to the expense amount.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/expenses', { groupId, title, amount: amountNumber, paidBy, description, splitMethod, splits });
      navigate('/expenses', { state: { message: 'Expense added successfully.' } });
    } catch (caught) {
      setMessage(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading label="Loading groups…" />;
  return <>
    <Link className="back-link" to="/expenses"><ArrowLeft size={16} /> Expense history</Link>
    <div className="page-heading"><span className="eyebrow">NEW TRANSACTION</span><h1>Add an expense</h1><p>Record a shared cost and SplitSmart will update everyone’s balances.</p></div>
    <div className="expense-form-layout">
      <form className="panel form-panel expense-form" onSubmit={(event) => void submit(event)}>
        <Notice message={message || error} />
        <label className="field-label">Which group?<select className="input" required value={groupId} onChange={(event) => { setGroupId(event.target.value); setShares({}); }}><option value="">Select a group</option>{groups?.map((group) => <option key={group._id} value={group._id}>{group.name}</option>)}</select></label>
        {!groups?.length && <div className="inline-hint">Create a group first to record shared expenses. <Link to="/groups">Go to groups</Link></div>}
        <label className="field-label">Expense title<input className="input" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Dinner at the beach" /></label>
        <label className="field-label">Amount (INR)<div className="currency-input"><span>₹</span><input className="input" required type="number" min="0.01" step="0.01" max="100000000" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></div></label>
        <label className="field-label">Paid by<select className="input" required value={paidBy} onChange={(event) => setPaidBy(event.target.value)}><option value="">Choose who paid</option>{selectedGroup?.members.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}</select></label>
        <label className="field-label">Description <span className="optional">Optional</span><textarea className="input textarea" rows={3} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add a note about this expense" /></label>
        <fieldset className="split-fieldset"><legend>Split method</legend><div className="split-options">
          <label className={`split-option ${splitMethod === 'equal' ? 'selected' : ''}`}><input type="radio" name="splitMethod" checked={splitMethod === 'equal'} onChange={() => setSplitMethod('equal')} /><span><strong>Split equally</strong><small>Divide the total evenly</small></span></label>
          <label className={`split-option ${splitMethod === 'custom' ? 'selected' : ''}`}><input type="radio" name="splitMethod" checked={splitMethod === 'custom'} onChange={() => setSplitMethod('custom')} /><span><strong>Custom split</strong><small>Enter each person’s share</small></span></label>
        </div></fieldset>
        {selectedGroup && splitMethod === 'equal' && amountNumber > 0 && <div className="share-preview"><span>Average share for {selectedGroup.members.length} members</span><strong>{formatMoney(amountNumber / selectedGroup.members.length)}</strong><small>Any leftover paise are distributed evenly, starting with the first member.</small></div>}
        {selectedGroup && splitMethod === 'custom' && <div className="custom-shares">{selectedGroup.members.map((member) => <label className="share-input-row" key={member._id}><span>{member.name}</span><div className="currency-input"><span>₹</span><input className="input" type="number" min="0" step="0.01" max="100000000" value={shares[member._id] || ''} onChange={(event) => setShares({ ...shares, [member._id]: event.target.value })} placeholder="0.00" /></div></label>)}<div className={`share-total ${Math.round(customTotal * 100) === Math.round(amountNumber * 100) ? 'positive' : 'negative'}`}><span>Shares total</span><strong>{formatMoney(customTotal)}</strong></div></div>}
        <div className="form-actions"><Link className="button button-quiet" to="/expenses">Cancel</Link><button className="button button-primary" disabled={saving || !groups?.length}>{saving ? 'Saving…' : 'Save expense'}</button></div>
      </form>
      <aside className="expense-tip panel"><span className="tip-icon"><ReceiptText size={21} /></span><h2>Good to know</h2><p>Your expense is split only among the members of the selected group. Everyone’s balance updates automatically.</p><div className="tip-divider" /><small>Amounts are stored in INR and rounded to paise for accurate splits.</small></aside>
    </div>
  </>;
}

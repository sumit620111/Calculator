import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Trash2, UsersRound, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { Group } from '../types';
import { formatDate, initials } from '../components/format';
import { useAsyncData } from '../hooks/useAsyncData';
import Loading from '../components/Loading';
import Notice from '../components/Notice';
import EmptyState from '../components/EmptyState';

export default function Groups() {
  const { data: groups, loading, error, refresh } = useAsyncData(async () => (await api.get<Group[]>('/groups')).data);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [members, setMembers] = useState([{ name: '', email: '' }, { name: '', email: '' }]);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function createGroup(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setSaving(true);
    try {
      await api.post('/groups', { name, members: members.filter((member) => member.name.trim()) });
      setName('');
      setMembers([{ name: '', email: '' }, { name: '', email: '' }]);
      setShowForm(false);
      setMessage('Your group was created.');
      await refresh();
    } catch (caught) {
      setMessage(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function deleteGroup(id: string, groupName: string) {
    if (!window.confirm(`Delete "${groupName}" and all of its expenses and settlements? This cannot be undone.`)) return;
    try {
      await api.delete(`/groups/${id}`);
      setMessage(`"${groupName}" was deleted.`);
      await refresh();
    } catch (caught) {
      setMessage(getErrorMessage(caught));
    }
  }

  if (loading) return <Loading label="Loading groups…" />;
  return <>
    <div className="page-heading heading-with-action"><div><span className="eyebrow">YOUR PEOPLE</span><h1>Groups</h1><p>Bring your people together and keep shared costs simple.</p></div><button className="button button-primary" onClick={() => setShowForm(!showForm)}><Plus size={18} /> New group</button></div>
    <Notice message={message || error} success={Boolean(message && !error && !message.toLowerCase().includes('failed'))} />
    {showForm && <form className="panel form-panel group-form" onSubmit={createGroup}>
      <div className="panel-heading"><div><h2>Create a group</h2><p>Add a name and at least two members.</p></div><button type="button" className="icon-button" aria-label="Close form" onClick={() => setShowForm(false)}><X size={19} /></button></div>
      <label className="field-label">Group name<input className="input" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Goa getaway" /></label>
      <div className="members-fields"><div className="member-fields-heading"><span>MEMBERS</span><button type="button" className="text-button" onClick={() => setMembers([...members, { name: '', email: '' }])}><Plus size={15} /> Add member</button></div>
        {members.map((member, index) => <div className="member-input-row" key={index}><input className="input" required={index < 2} value={member.name} maxLength={80} onChange={(event) => setMembers(members.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} placeholder={`Member ${index + 1} name`} /><input className="input" type="email" value={member.email} maxLength={254} onChange={(event) => setMembers(members.map((item, i) => i === index ? { ...item, email: event.target.value } : item))} placeholder="Email (optional)" />{members.length > 2 && <button type="button" className="icon-button remove-member" aria-label="Remove member" onClick={() => setMembers(members.filter((_, i) => i !== index))}><Trash2 size={16} /></button>}</div>)}
      </div><div className="form-actions"><button type="button" className="button button-quiet" onClick={() => setShowForm(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Creating…' : 'Create group'}</button></div>
    </form>}
    {groups?.length ? <div className="groups-grid">{groups.map((group, index) => <article className="panel group-card" key={group._id}>
      <div className="group-card-top"><span className={`group-symbol color-${index % 4}`}><UsersRound size={21} /></span><button className="icon-button danger-hover" title="Delete group" onClick={() => void deleteGroup(group._id, group.name)}><Trash2 size={17} /></button></div>
      <Link to={`/groups/${group._id}`} className="group-card-title">{group.name}</Link><span className="group-meta">{group.members.length} members · Created {formatDate(group.createdAt)}</span>
      <div className="avatar-stack">{group.members.slice(0, 5).map((member) => <span className="avatar stack-avatar" title={member.name} key={member._id}>{initials(member.name)}</span>)}{group.members.length > 5 && <span className="avatar stack-more">+{group.members.length - 5}</span>}</div>
      <div className="group-card-footer"><span>{group.members.slice(0, 3).map((member) => member.name).join(', ')}{group.members.length > 3 ? ` +${group.members.length - 3}` : ''}</span><Link className="round-arrow" aria-label={`Open ${group.name}`} to={`/groups/${group._id}`}><ArrowRight size={16} /></Link></div>
    </article>)}</div> : <div className="panel"><EmptyState title="No groups yet" description="Create a group to start splitting your shared expenses." /></div>}
  </>;
}

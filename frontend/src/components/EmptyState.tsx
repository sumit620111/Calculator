import { Inbox } from 'lucide-react';

export default function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Inbox size={23} /></span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

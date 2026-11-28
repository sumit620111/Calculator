import { LogOut, X } from 'lucide-react';

export default function LogoutDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="logout-title">
        <button className="dialog-close icon-button" onClick={onCancel} aria-label="Close dialog"><X size={18} /></button>
        <span className="dialog-icon"><LogOut size={21} /></span>
        <h2 id="logout-title">Log out of SplitSmart?</h2>
        <p>You’ll need to sign in again to view your groups and expenses.</p>
        <div className="dialog-actions">
          <button className="button button-quiet" onClick={onCancel}>Stay signed in</button>
          <button className="button button-primary" onClick={onConfirm}>Log out</button>
        </div>
      </section>
    </div>
  );
}

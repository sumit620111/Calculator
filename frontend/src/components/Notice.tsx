import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Notice({ message, success = false }: { message: string; success?: boolean }) {
  if (!message) return null;
  const Icon = success ? CheckCircle2 : AlertCircle;
  return (
    <div className={`notice ${success ? 'notice-success' : 'notice-error'}`} role="status">
      <Icon size={18} />
      <span>{message}</span>
    </div>
  );
}

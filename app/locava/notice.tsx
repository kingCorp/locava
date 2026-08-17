export function Notice({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  if (!message) return null;
  return <button className="notice" onClick={onDismiss}>{message}<span>×</span></button>;
}

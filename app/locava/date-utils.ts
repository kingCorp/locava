export function timeAgo(date: string) {
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 60_000));
  return minutes < 60 ? `${minutes}m ago` : `${Math.floor(minutes / 60)}h ago`;
}

export function timeLeft(date: string) {
  const minutes = Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / 60_000));
  return `${minutes} min left`;
}


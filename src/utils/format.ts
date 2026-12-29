import { SESSION_TOKEN_KEY } from '../config';

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export function getAuthHeaders(): Record<string, string> {
  const token = sessionStorage.getItem(SESSION_TOKEN_KEY);
  return token && token !== 'validated' ? { Authorization: `Bearer ${token}` } : {};
}

export function isToday(dateStr: string): boolean {
  const d = new Date(dateStr);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diff === 0) {
    return 'Today ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getMonthOptions(leads: { createdAt: string }[]): { value: string; label: string }[] {
  const unique = Array.from(
    new Set(
      leads
        .map((l) => {
          const d = new Date(l.createdAt);
          if (Number.isNaN(d.getTime())) return null;
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        })
        .filter((v): v is string => v !== null)
    )
  )
    .sort()
    .reverse();

  return unique.map((m) => {
    const [y, mo] = m.split('-');
    const monthNum = parseInt(mo, 10);
    return {
      value: String(monthNum),
      label: `${MONTH_NAMES[monthNum - 1]} ${y}`,
    };
  });
}

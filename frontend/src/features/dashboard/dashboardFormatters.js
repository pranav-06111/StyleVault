export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getDisplayName(user) {
  if (!user) return 'Member';
  const rawName = typeof user.name === 'string' ? user.name : user.fullName;
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (name) return name;
  if (typeof user.email === 'string' && user.email.includes('@')) {
    return user.email.split('@')[0];
  }
  return 'Member';
}

export function formatCategoryBreakdown(byCategory = {}) {
  return Object.entries(byCategory)
    .filter(([, count]) => Number(count) > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, count]) => `${String(category).replace(/_/g, ' ').toUpperCase()} ${count}`);
}

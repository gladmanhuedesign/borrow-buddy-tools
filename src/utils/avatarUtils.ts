/**
 * Generates consistent avatar initials from a display name
 * Returns first 2 letters (uppercase) from the name
 */
export function getAvatarInitials(displayName: string): string {
  if (!displayName || displayName.trim() === '') {
    return 'U';
  }

  const trimmedName = displayName.trim();
  const words = trimmedName.split(/\s+/).filter(word => word.length > 0);

  const [first, second] = words;

  if (!first) {
    return trimmedName.slice(0, 2).toUpperCase();
  }

  if (!second) {
    return first.slice(0, 2).toUpperCase();
  }

  // Take first letter of first two words
  return (first.charAt(0) + second.charAt(0)).toUpperCase();
}

/**
 * Generates a consistent background color based on display name
 * Uses a hash function to ensure the same name always gets the same color
 */
export function getAvatarColor(displayName: string): string {
  const colors = [
    'bg-blue-700',
    'bg-green-700',
    'bg-purple-700',
    'bg-orange-700',
    'bg-pink-700',
    'bg-teal-700',
    'bg-indigo-700',
    'bg-amber-700',
  ];

  // Simple hash function for consistent color assignment
  let hash = 0;
  const name = displayName.toLowerCase().trim();
  
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash; // Convert to 32-bit integer
  }

  const index = Math.abs(hash) % colors.length;
  return colors[index] ?? "bg-blue-700";
}

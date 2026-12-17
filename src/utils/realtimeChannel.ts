let counter = 0;

/**
 * Returns a channel name that is never reused. Supabase hands back the
 * existing channel when a name is asked for twice, and adding a listener to a
 * channel that is already subscribed throws.
 */
export const uniqueChannelName = (base: string): string => {
  counter += 1;
  return `${base}-${counter}`;
};

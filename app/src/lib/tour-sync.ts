type TourListener = (payload: { type: string; tourId: number; ts: string }) => void;

const channels = new Map<number, Set<TourListener>>();

export function subscribeTourEvents(tourId: number, listener: TourListener): () => void {
  const set = channels.get(tourId) ?? new Set<TourListener>();
  set.add(listener);
  channels.set(tourId, set);
  return () => {
    set.delete(listener);
    if (set.size === 0) channels.delete(tourId);
  };
}

export function broadcastTourEvent(tourId: number, type: string): void {
  const set = channels.get(tourId);
  if (!set) return;
  const payload = { type, tourId, ts: new Date().toISOString() };
  for (const listener of set) {
    try {
      listener(payload);
    } catch {
      // Ignore closed SSE subscriber
    }
  }
}

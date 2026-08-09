export default function LoadingState({ label = 'Loading tasks…' }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      {label}
    </div>
  );
}

export function OfflineBanner({ visible }) {
  if (!visible) return null;
  return (
    <div className="offline-banner" role="status">
      You're offline. Showing your last synced tasks — changes are disabled until you're back online.
    </div>
  );
}

import { useApp } from '../store.tsx';

/** One line under the bar at the top while there is no connection, with how much waits for one. */
export function OfflineLine() {
  const { offline: isOffline, waiting } = useApp();
  if (!isOffline) {
    return null;
  }
  return (
    <div
      className="border-b px-4 py-1.5 text-center text-[13px] text-muted-foreground"
      role="status"
    >
      Offline{waiting > 0 && ` · ${waiting} to send`}
    </div>
  );
}

import { Reveal } from '../../components/ui/Reveal.tsx';
import { useApp } from '../store.tsx';

/** One line under the bar at the top while there is no connection, or while something did not get to the server. */
export function OfflineLine() {
  const { offline: isOffline, waiting } = useApp();
  const parts = [isOffline && 'Offline', waiting > 0 && `${waiting} to send`].filter(Boolean);
  return (
    <Reveal>
      {parts.length > 0 && (
        <div
          id="offline"
          className="border-b px-4 py-1.5 text-center text-[13px] text-muted-foreground"
          role="status"
        >
          {parts.join(' · ')}
        </div>
      )}
    </Reveal>
  );
}

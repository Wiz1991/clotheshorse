import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import { cleared, settle, turn } from '../lib/who.ts';

export interface Session {
  /** Null: nobody is signed in. */
  role: string | null;
  /** What this server is set up for. */
  google: boolean;
  owner: boolean;
  who?: string;
}

type PersonChange = CustomEvent<{ role: string; who: string }>;

/** Who is signed in here. `visit` goes up when a tablet starts showing somebody else's wall. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [visit, setVisit] = useState(0);

  const check = async () => {
    let answer: Session;
    try {
      answer = await api<Session>('GET', '/api/session');
    } catch (problem) {
      setError((problem as Error).message);
      return;
    }
    if (!answer.role) {
      await cleared();
    } else if (answer.who && !(await settle(answer.who))) {
      location.reload();
      return;
    }
    setSession(answer);
    setError('');
  };

  // a page keeps things of its person in memory, so it starts afresh when they are out or somebody else is in. Only a tablet on the wall changes places without a reload, which would end its full screen
  useEffect(() => {
    check();
    const startAfresh = () => location.reload();
    const changePerson = async (event: Event) => {
      const { role, who } = (event as PersonChange).detail;
      if (role !== 'tablet') {
        startAfresh();
        return;
      }
      await turn(who);
      setVisit(count => count + 1);
    };
    addEventListener('dresser:signed-out', startAfresh);
    addEventListener('dresser:who', changePerson);
    return () => {
      removeEventListener('dresser:signed-out', startAfresh);
      removeEventListener('dresser:who', changePerson);
    };
  }, []);
  return { session, error, visit, check };
}

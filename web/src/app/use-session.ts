import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import { readKeptAnswer } from '../lib/offline/kept-answer.ts';
import { cleared, isStillHere, settle, turn } from '../lib/who.ts';

export interface Session {
  /** Null: nobody is signed in. */
  role: string | null;
  /** What this server is set up for. */
  google: boolean;
  owner: boolean;
  who?: string;
  /** How people get in, when it is not with Google. */
  way?: 'password' | 'none';
  /** With passwords: nobody has used this server yet. */
  isNew?: boolean;
  /** With passwords: the owner has one. */
  hasPassword?: boolean;
  /** Without a sign-in: who to choose from. */
  profiles?: Profile[];
  /** Without a sign-in: why it does not open here. */
  refused?: string;
}
export interface Profile {
  id: string;
  name: string;
}

type PersonChange = CustomEvent<{ role: string; who: string }>;

/** Who is signed in here. `visit` goes up when a tablet starts showing somebody else's wall. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [visit, setVisit] = useState(0);

  /** Whoever was signed in here last still is, until the server says something else. */
  const showKept = async () => {
    const kept = await readKeptAnswer<Session>('/api/session');
    if (kept?.role && kept.who && isStillHere(kept.who)) {
      setSession(current => current ?? kept);
    }
  };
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
    showKept();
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

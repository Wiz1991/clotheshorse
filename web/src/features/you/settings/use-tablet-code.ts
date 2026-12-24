import { useEffect, useState } from 'react';
import { api } from '../../../lib/api.ts';

/** A code of six digits that lets another device in. Made straight away, and again with `makeCode` once it has run out. */
export function useTabletCode() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [endsAt, setEndsAt] = useState(0);
  const [, setTick] = useState(0);
  const makeCode = () => {
    setError('');
    api<{ code: string; minutes: number }>('POST', '/api/tablets/code').then(
      answer => {
        setCode(answer.code);
        setEndsAt(Date.now() + answer.minutes * 60_000);
      },
      problem => setError(problem.message),
    );
  };
  useEffect(makeCode, []);
  // draws again every second, so that the code goes away when it has run out
  useEffect(() => {
    const timer = setInterval(() => setTick(tick => tick + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const isValid = Math.round((endsAt - Date.now()) / 1000) > 0;
  return { code, isValid, error, makeCode };
}

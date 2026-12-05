import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import type { Step } from './brew';
import { remaining } from './brew';
import { cancelSteepAlarm, scheduleSteepAlarm } from './alarm';

const KEEP_AWAKE = 'steeping';
const AUTO_ADVANCE_MS = 2500;

export const stepLabel = (s: Step, total: number) => (s.rinse ? 'Rinse' : `Infusion ${s.n} of ${total}`);

/**
 * Countdown for one brewing session. Time is kept as an absolute end timestamp so it stays
 * right after the app is backgrounded; a scheduled notification rings if the phone is locked.
 * `resetKey` restarts the session when the tea, method or times change.
 */
export function useBrewTimer(steps: Step[], teaName: string, resetKey: string) {
  const infusions = steps.filter((s) => !s.rinse).length;
  const [idx, setIdx] = useState(0);
  const [dur, setDur] = useState(steps[0]?.sec ?? 0);
  const [rem, setRem] = useState(steps[0]?.sec ?? 0);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAdvance = () => {
    if (advance.current) clearTimeout(advance.current);
    advance.current = null;
  };

  const goTo = useCallback(
    (i: number) => {
      clearAdvance();
      const j = Math.max(0, Math.min(i, steps.length - 1));
      const sec = steps[j]?.sec ?? 0;
      setIdx(j);
      setDur(sec);
      setRem(sec);
      setRunning(false);
      void cancelSteepAlarm();
    },
    [steps],
  );

  useEffect(() => {
    goTo(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const finish = useCallback(() => {
    setRunning(false);
    setRem(0);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (idx < steps.length - 1) {
      clearAdvance();
      advance.current = setTimeout(() => goTo(idx + 1), AUTO_ADVANCE_MS);
    }
  }, [idx, steps.length, goTo]);

  const sync = useCallback(() => {
    const r = remaining(endAt.current, Date.now());
    setRem(r);
    if (r <= 0) finish();
  }, [finish]);

  useEffect(() => {
    if (!running) {
      deactivateKeepAwake(KEEP_AWAKE).catch(() => {});
      return;
    }
    activateKeepAwakeAsync(KEEP_AWAKE).catch(() => {});
    const t = setInterval(sync, 200);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && sync());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [running, sync]);

  useEffect(() => () => clearAdvance(), []);

  const toggle = useCallback(() => {
    clearAdvance();
    if (running) {
      setRem(remaining(endAt.current, Date.now()));
      setRunning(false);
      void cancelSteepAlarm();
      return;
    }
    const from = rem > 0 ? rem : dur;
    endAt.current = Date.now() + from * 1000;
    setRem(from);
    setRunning(true);
    const s = steps[idx];
    if (s) void scheduleSteepAlarm(endAt.current, teaName, stepLabel(s, infusions));
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, [running, rem, dur, steps, idx, teaName, infusions]);

  const bump = useCallback(
    (d: number) => {
      const nextDur = Math.max(1, dur + d);
      setDur(nextDur);
      if (running) {
        endAt.current += d * 1000;
        const r = remaining(endAt.current, Date.now());
        setRem(r);
        const s = steps[idx];
        if (s) void scheduleSteepAlarm(endAt.current, teaName, stepLabel(s, infusions));
      } else {
        setRem((r) => Math.max(0, Math.min(nextDur, r + d)));
      }
    },
    [dur, running, steps, idx, teaName, infusions],
  );

  return { idx, dur, rem, running, infusions, goTo, toggle, bump };
}

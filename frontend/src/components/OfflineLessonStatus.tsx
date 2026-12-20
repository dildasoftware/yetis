import { useEffect, useState } from 'react';
import type { Package, StudentPackageCard } from '../api/types';
import {
  configureOffline,
  savedLesson,
  offlineEvent,
  saveLesson,
  syncState,
} from '../lib/offlineQueue';
import { strings } from '../lib/strings';

export function OfflineLessonStatus({
  student,
  pkg,
  card,
  enabled,
}: {
  student: string;
  pkg: Package;
  card: StudentPackageCard;
  enabled?: boolean;
}) {
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    let saved = false;
    const update = async () => {
      if (!saved || !active) return;
      const state = await syncState(student, pkg.id);
      const label = !navigator.onLine && state !== 'checking' ? 'offline' : state;
      if (active) setMessage(strings.offline[label]);
    };
    const refresh = () => {
      void update().catch(() => {});
    };
    async function prepare() {
      if (enabled && navigator.onLine) {
        if (await configureOffline(true)) saved = await saveLesson(student, pkg, card);
      } else if (enabled !== false) saved = !!(await savedLesson(student, pkg.id));
      if (saved) await update();
      else if (active) setMessage(enabled ? strings.offline.unavailable : '');
    }
    void prepare().catch(() => {
      if (active) setMessage(strings.offline.unavailable);
    });
    window.addEventListener(offlineEvent, refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    return () => {
      active = false;
      window.removeEventListener(offlineEvent, refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
    };
  }, [student, pkg, card, enabled]);
  return message ? <p role="status">{message}</p> : null;
}

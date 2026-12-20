import { ApiError, NETWORK_ERROR, postProgress } from '../api/client';
import type { Package, ProgressRequest, ProgressResponse, StudentPackageCard } from '../api/types';

type Lesson = {
  student: string;
  pkg: Package;
  card: StudentPackageCard;
  wrong: Record<string, number>;
};
type Answer = { seq?: number; body: ProgressRequest; sending: boolean };
const marker = 'yetis.offline.student';
const scope = '/student/';
const changed = 'yetis-offline-change';
const signal = () => window.dispatchEvent(new Event(changed));
export const offlineEvent = changed;
export const networkFailure = (err: unknown) =>
  err instanceof ApiError && err.code === NETWORK_ERROR;

let database: Promise<IDBDatabase> | undefined;
function db() {
  if (!database)
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('yetis-student-packages', 1);
      request.onupgradeneeded = () => {
        const lessons = request.result.createObjectStore('lessons', {
          keyPath: ['student', 'pkg.id'],
        });
        lessons.createIndex('student', 'student');
        request.result.createObjectStore('answers', { keyPath: 'seq', autoIncrement: true });
      };
      request.onerror = () => {
        database = undefined;
        reject(request.error);
      };
      request.onsuccess = () => resolve(request.result);
    });
  return database;
}
function read<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function committed(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}
export function offlineEnabled() {
  try {
    return localStorage.getItem(marker) === '1' && !!navigator.serviceWorker && !!window.indexedDB;
  } catch {
    return false;
  }
}

let setup: Promise<boolean> | undefined;
export async function configureOffline(enabled: boolean) {
  if (!navigator.serviceWorker || !window.indexedDB || !navigator.locks) return false;
  if (!enabled) {
    if (!offlineEnabled()) return false;
    localStorage.removeItem(marker);
    setup = undefined;
    signal();
    const registration = await navigator.serviceWorker.getRegistration(scope);
    if (registration?.active?.scriptURL === new URL('sw.js', location.origin + scope).href) {
      await registration.unregister();
    }
    for (const key of await caches.keys())
      if (key.startsWith('yetis-student-shell-')) await caches.delete(key);
    const tx = (await db()).transaction('lessons', 'readwrite');
    tx.objectStore('lessons').clear();
    await committed(tx);
    return false;
  }
  if (!setup)
    setup = (async () => {
      const registration = await navigator.serviceWorker.register('/student/sw.js', { scope });
      const worker = registration.installing ?? registration.waiting ?? registration.active;
      if (!worker) throw Error('Missing student worker');
      if (worker.state !== 'activated')
        await new Promise<void>((resolve, reject) => {
          function check() {
            if (worker!.state === 'activated') resolve();
            else if (worker!.state === 'redundant') reject(Error('Student shell unavailable'));
            else return;
            worker!.removeEventListener('statechange', check);
          }
          worker.addEventListener('statechange', check);
          check();
        });
      localStorage.setItem(marker, '1');
      signal();
      return true;
    })().catch(() => {
      setup = undefined;
      return false;
    });
  return setup;
}

export async function savedLesson(student: string, id: string): Promise<Lesson | undefined> {
  if (!offlineEnabled()) return;
  return read((await db()).transaction('lessons').objectStore('lessons').get([student, id]));
}
export async function savedCards(student: string): Promise<StudentPackageCard[]> {
  const store = (await db()).transaction('lessons').objectStore('lessons');
  const lessons: Lesson[] = await read(store.index('student').getAll(student));
  return lessons
    .map((row) => row.card)
    .sort((a, b) => b.date.localeCompare(a.date) || b.slot_id.localeCompare(a.slot_id));
}
export async function forgetLesson(student: string, id: string) {
  if (!offlineEnabled()) return;
  const tx = (await db()).transaction('lessons', 'readwrite');
  tx.objectStore('lessons').delete([student, id]);
  await committed(tx);
}
export async function pruneLessons(student: string, allowed: string[]) {
  if (!offlineEnabled()) return;
  const tx = (await db()).transaction('lessons', 'readwrite');
  const store = tx.objectStore('lessons');
  const keys = await read(store.index('student').getAllKeys(student));
  for (const key of keys)
    if (Array.isArray(key) && !allowed.includes(String(key[1]))) store.delete(key);
  await committed(tx);
}
export async function saveLesson(student: string, pkg: Package, card: StudentPackageCard) {
  if (pkg.status !== 'approved' || card.package_id !== pkg.id || !offlineEnabled()) return false;
  const tx = (await db()).transaction(['lessons', 'answers'], 'readwrite');
  const store = tx.objectStore('lessons');
  const previous: Lesson | undefined = await read(store.get([student, pkg.id]));
  const pending: Answer[] = await read(tx.objectStore('answers').getAll());
  const keepLocal =
    previous?.pkg.version === pkg.version &&
    pending.some((a) => a.body.student_id === student && a.body.package_id === pkg.id);
  store.put({
    student,
    pkg: { ...pkg, quality: null, match: { ...pkg.match, evidence_quote: null } },
    card: keepLocal ? previous.card : card,
    wrong: previous?.pkg.version === pkg.version ? previous.wrong : {},
  });
  await committed(tx);
  return true;
}
export function applyOfflineAnswer(lesson: Lesson, body: ProgressRequest): ProgressResponse {
  const q = lesson.pkg.questions.find((q) => q.id === body.question_id);
  if (
    !q ||
    !Number.isInteger(body.choice_index) ||
    body.choice_index < 0 ||
    body.choice_index >= q.choices.length
  )
    throw Error('Unknown choice');
  const correct = q.answer_index === body.choice_index;
  const count = correct ? 0 : (lesson.wrong[q.id] ?? 0) + 1;
  if (!correct) lesson.wrong[q.id] = count;
  const solved = new Set(lesson.card.solved_question_ids ?? []);
  if (correct || count >= 2) solved.add(q.id);
  lesson.card.solved_question_ids = [...solved];
  if (lesson.card.state !== 'stuck' && count >= 2) lesson.card.state = 'stuck';
  if (lesson.card.state !== 'stuck' && lesson.card.state !== 'done') {
    lesson.card.state = solved.size === lesson.pkg.questions.length ? 'done' : 'in_progress';
  }
  return {
    correct,
    hint: count === 1 ? q.hint : null,
    steps: count >= 2 ? q.steps : null,
    state: lesson.card.state,
  };
}

export async function answerLesson(body: ProgressRequest) {
  if (!offlineEnabled()) return postProgress(body);
  const tx = (await db()).transaction(['lessons', 'answers'], 'readwrite');
  const store = tx.objectStore('lessons');
  const lesson: Lesson | undefined = await read(store.get([body.student_id, body.package_id]));
  const queue = tx.objectStore('answers');
  const pending: Answer[] = await read(queue.getAll());
  if (
    !lesson ||
    (navigator.onLine &&
      !pending.some(
        (a) => a.body.student_id === body.student_id && a.body.package_id === body.package_id,
      ))
  ) {
    const response = await postProgress(body);
    if (lesson) {
      const update = (await db()).transaction('lessons', 'readwrite');
      const saved = update.objectStore('lessons');
      const current: Lesson | undefined = await read(saved.get([body.student_id, body.package_id]));
      if (current && current.pkg.version === lesson.pkg.version) {
        applyOfflineAnswer(current, body);
        current.card.state = response.state;
        saved.put(current);
      }
      await committed(update);
    }
    return response;
  }
  const response = applyOfflineAnswer(lesson, body);
  store.put(lesson);
  queue.add({ body: { ...body, channel: 'school_device' }, sending: false });
  await committed(tx);
  signal();
  if (navigator.onLine) void flushAnswers().catch(() => {});
  return response;
}

async function answers(): Promise<Answer[]> {
  return read((await db()).transaction('answers').objectStore('answers').getAll());
}
export async function syncState(student: string, id: string) {
  const rows = (await answers()).filter(
    (a) => a.body.student_id === student && a.body.package_id === id,
  );
  return rows.some((row) => row.sending) ? 'checking' : rows.length ? 'pending' : 'ready';
}
export async function flushAnswers() {
  if (!offlineEnabled() || !navigator.onLine || !navigator.locks) return;
  await navigator.locks.request('yetis-progress-sync', async () => {
    const blocked = new Set<string>();
    for (const row of await answers()) {
      if (!navigator.onLine || !offlineEnabled()) break;
      const group = JSON.stringify([row.body.student_id, row.body.package_id]);
      if (row.sending) blocked.add(group);
      if (blocked.has(group)) continue;
      // A lost response may follow a committed POST. Keep the receipt for review instead of counting twice.
      const mark = (await db()).transaction('answers', 'readwrite');
      mark.objectStore('answers').put({ ...row, sending: true });
      await committed(mark);
      try {
        await postProgress(row.body);
      } catch {
        blocked.add(group);
        signal();
        continue;
      }
      const remove = (await db()).transaction('answers', 'readwrite');
      remove.objectStore('answers').delete(row.seq!);
      await committed(remove);
      signal();
    }
  });
}

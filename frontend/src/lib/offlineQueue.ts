import { ApiError, NETWORK_ERROR, getSchoolSession, postProgress } from '../api/client';
import { offlineStudent } from './offlineSession';
import type { Package, ProgressRequest, ProgressResponse, StudentPackageCard } from '../api/types';

type Lesson = {
  student: string;
  pkg: Package;
  card: StudentPackageCard;
  wrong: Record<string, number>;
};
type Answer = { seq?: number; body: ProgressRequest; sending: boolean; needsReview?: boolean };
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
  if (!offlineEnabled() || offlineStudent()?.student !== student) return;
  return read((await db()).transaction('lessons').objectStore('lessons').get([student, id]));
}
export async function savedCards(student: string): Promise<StudentPackageCard[]> {
  if (!offlineEnabled() || offlineStudent()?.student !== student) return [];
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
  if (
    pkg.status !== 'approved' ||
    card.package_id !== pkg.id ||
    !offlineEnabled() ||
    offlineStudent()?.student !== student
  )
    return false;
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
  const previousState = lesson.card.question_states?.[q.id];
  const wrong =
    previousState === 'stuck' ? 2 : previousState === 'in_progress' ? 1 : (lesson.wrong[q.id] ?? 0);
  const count = correct ? 0 : wrong + 1;
  if (!correct) lesson.wrong[q.id] = count;
  lesson.card.question_states = {
    ...lesson.card.question_states,
    [q.id]:
      previousState === 'stuck' || count >= 2
        ? 'stuck'
        : correct || previousState === 'done'
          ? 'done'
          : 'in_progress',
  };
  const solved = new Set([
    ...(lesson.card.solved_question_ids ?? []),
    ...Object.keys(lesson.card.question_states).filter((id) =>
      ['done', 'stuck'].includes(lesson.card.question_states![id]),
    ),
  ]);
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
  if (!offlineEnabled() || offlineStudent()?.student !== body.student_id) return postProgress(body);
  const tx = (await db()).transaction(['lessons', 'answers'], 'readwrite');
  const lessons = tx.objectStore('lessons');
  const lesson: Lesson | undefined = await read(lessons.get([body.student_id, body.package_id]));
  if (!lesson) return postProgress(body);
  const response = applyOfflineAnswer(lesson, body);
  const submission = {
    ...body,
    channel: navigator.onLine ? body.channel : 'school_device',
    submission_id: crypto.randomUUID(),
  };
  lessons.put(lesson);
  tx.objectStore('answers').add({ body: submission, sending: false });
  await committed(tx);
  signal();
  if (navigator.onLine) void flushAnswers(body.student_id).catch(() => {});
  return response;
}

async function answers(): Promise<Answer[]> {
  return read((await db()).transaction('answers').objectStore('answers').getAll());
}
export async function syncState(student: string, id: string) {
  const rows = (await answers()).filter(
    (a) => a.body.student_id === student && a.body.package_id === id,
  );
  return rows.some((row) => row.needsReview || (row.sending && !row.body.submission_id))
    ? 'checking'
    : rows.length
      ? 'pending'
      : 'ready';
}
export async function flushAnswers(student: string) {
  if (
    !offlineEnabled() ||
    !navigator.onLine ||
    !navigator.locks ||
    offlineStudent()?.student !== student
  )
    return;
  await navigator.locks.request('yetis-progress-sync', async () => {
    const rows = (await answers()).filter((row) => row.body.student_id === student);
    if (!rows.length) return;
    const session = await getSchoolSession();
    if (session.role !== 'student' || session.student_id !== student || !session.offline_until)
      return;
    const blocked = new Set<string>();
    for (const row of rows) {
      if (!navigator.onLine || !offlineEnabled() || offlineStudent()?.student !== student) break;
      const group = row.body.package_id;
      // Older clients may already have posted an answer without an idempotency key.
      if (row.needsReview || (row.sending && !row.body.submission_id)) blocked.add(group);
      if (blocked.has(group)) continue;
      if (!row.body.submission_id) {
        row.body.submission_id = crypto.randomUUID();
        const mark = (await db()).transaction('answers', 'readwrite');
        mark.objectStore('answers').put(row);
        await committed(mark);
      }
      try {
        await postProgress(row.body);
      } catch (error) {
        blocked.add(group);
        if (error instanceof ApiError && [404, 409, 422].includes(error.status ?? 0)) {
          const update = (await db()).transaction('answers', 'readwrite');
          update.objectStore('answers').put({ ...row, needsReview: true });
          await committed(update);
          signal();
        }
        continue;
      }
      const remove = (await db()).transaction('answers', 'readwrite');
      remove.objectStore('answers').delete(row.seq!);
      await committed(remove);
      signal();
    }
  });
}

export async function pendingCards(student: string, cards: StudentPackageCard[]) {
  if (!offlineEnabled() || offlineStudent()?.student !== student) return cards;
  const pending = new Set(
    (await answers()).filter((r) => r.body.student_id === student).map((r) => r.body.package_id),
  );
  if (!pending.size) return cards;
  const local = new Map((await savedCards(student)).map((c) => [c.package_id, c]));
  return cards.map((c) => (pending.has(c.package_id) ? (local.get(c.package_id) ?? c) : c));
}

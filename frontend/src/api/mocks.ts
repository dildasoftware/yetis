// VITE_USE_MOCKS=1 iken istemci sunucuya gitmez; docs/contracts/ örneklerinden döner.
// Paket ve ilerleme için küçük bir bellek içi durum tutulur ki demo akışı (incele → düzelt →
// onayla, yanlış → ipucu → adımlar) sunucusuz da baştan sona oynansın. Kurallar sozlesme-ek F'deki
// sunucu kurallarının kopyasıdır; gerçekte kararı sunucu verir.
import type { Method } from './client';
import { ApiError } from './errors';
import type {
  DashboardResponse,
  FamilyMessageItem,
  FamilyOverview,
  GenerateRequest,
  LessonNote,
  MissedResponse,
  NoteRequest,
  Package,
  ProgressRequest,
  ProgressState,
  ProgressResponse,
  StudentPackageCard,
} from './types';

type Loader = () => Promise<unknown>;

const fixtures = {
  health: () => import('@contracts/health_demo.json'),
  class6a: () => import('@contracts/class_6a.json'),
  missed: () => import('@contracts/missed_2026-12-14.json'),
  note: () => import('@contracts/note_response.json'),
  review: () => import('@contracts/package_review_v1.json'),
  passV2: () => import('@contracts/package_pass_v2.json'),
  approved: () => import('@contracts/package_approved.json'),
  studentPackages: () => import('@contracts/student_packages_S6A-01.json'),
  parentMessage: () => import('@contracts/parent_message.json'),
  dashboard: () => import('@contracts/dashboard_2026-12-15.json'),
  contentLinks: () => import('@contracts/content_links_MAT.6.1.2.json'),
  evalSummary: () => import('@contracts/eval_summary_empty.json'),
} satisfies Record<string, Loader>;

type FixtureName = keyof typeof fixtures;

const MOCK_DELAY_MS = 250;
const WRONG_TRIES_FOR_STEPS = 2;

let currentPackage: Package | null = null;
const savedNotes = new Map<string, LessonNote>();
const wrongTries = new Map<string, number>();
const solved = new Set<string>();
// Gerçek sunucudaki kural: herhangi bir soruda ipucuna rağmen ikinci yanlış = stuck; stuck, done'dan önce gelir.
const stuck = new Set<string>();
let familyMessages: FamilyMessageItem[] = [];
let nextFamilyMessageId = 1;

export function resetMocks(): void {
  currentPackage = null;
  savedNotes.clear();
  wrongTries.clear();
  solved.clear();
  stuck.clear();
  familyMessages = [];
  nextFamilyMessageId = 1;
}

async function load<T>(name: FixtureName): Promise<T> {
  const mod = (await fixtures[name]()) as { default: unknown };
  return structuredClone(mod.default) as T;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function packageState(): Promise<Package> {
  currentPackage ??= await load<Package>('review');
  return currentPackage;
}

// Öğretmen henüz üretmediyse paketi açan (ör. öğrenci) onaylı demo paketini görür.
async function viewPackage(): Promise<Package> {
  return currentPackage ?? load<Package>('approved');
}

async function setPackage(name: FixtureName): Promise<Package> {
  const next = await load<Package>(name);
  if (currentPackage) next.match = currentPackage.match;
  currentPackage = next;
  return currentPackage;
}

async function rejectPackage(): Promise<Package> {
  const pkg = await packageState();
  currentPackage = { ...pkg, status: 'rejected' };
  return currentPackage;
}

async function approvePackage(body: unknown): Promise<Package> {
  const pkg = await packageState();
  const verdict = pkg.quality?.verdict;
  if (
    verdict !== 'PASS' &&
    !(
      verdict === 'REVIEW' &&
      (body as { acknowledged_warnings?: boolean })?.acknowledged_warnings === true
    )
  ) {
    throw new ApiError('CONFLICT', 'Paket onaylanamadı.', 409);
  }
  currentPackage = { ...pkg, status: 'approved' };
  return currentPackage;
}

async function editFixture(body: unknown): Promise<Package> {
  const draft = body as Package;
  const checked = await load<Package>('passV2');
  const matchesFixture =
    draft?.questions?.length === checked.questions.length &&
    checked.questions.every((q, i) => {
      const edit = draft.questions[i];
      return (
        q.text === edit.text &&
        q.answer_index === edit.answer_index &&
        JSON.stringify(q.choices) === JSON.stringify(edit.choices)
      );
    });
  if (!matchesFixture) throw new ApiError('CONFLICT', 'Örnek paketin soruları doğrulanamadı.', 409);
  return setPackage('passV2');
}

async function answer(req: ProgressRequest): Promise<ProgressResponse> {
  const pkg = await load<Package>('approved');
  if (req.package_id !== pkg.id) throw new ApiError('NOT_FOUND', 'Package not found', 404);
  const question = pkg.questions.find((item) => item.id === req.question_id);
  if (!question) throw new ApiError('NOT_FOUND', 'Question not found', 404);
  const key = `${req.student_id}:${req.question_id}`;
  if (req.choice_index === question.answer_index) {
    solved.add(key);
    return { correct: true, hint: null, steps: null, state: progressState(pkg, req.student_id) };
  }
  const tries = (wrongTries.get(key) ?? 0) + 1;
  wrongTries.set(key, tries);
  if (tries < WRONG_TRIES_FOR_STEPS) {
    return {
      correct: false,
      hint: question.hint,
      steps: null,
      state: progressState(pkg, req.student_id),
    };
  }
  solved.add(key);
  stuck.add(key);
  return { correct: false, hint: null, steps: question.steps, state: 'stuck' };
}

function progressState(pkg: Package, studentId: string): ProgressState {
  const keys = pkg.questions.map((item) => `${studentId}:${item.id}`);
  if (keys.some((key) => stuck.has(key))) return 'stuck';
  return keys.every((key) => solved.has(key)) ? 'done' : 'in_progress';
}

function questionStates(pkg: Package, studentId: string): Record<string, ProgressState> {
  return Object.fromEntries(
    pkg.questions.map(({ id }) => {
      const key = `${studentId}:${id}`;
      if (stuck.has(key)) return [id, 'stuck'];
      if (solved.has(key)) return [id, 'done'];
      return [id, wrongTries.has(key) ? 'in_progress' : 'not_started'];
    }),
  );
}

async function studentCards(path: string) {
  const pkg = await viewPackage();
  if (pkg.status !== 'approved') return [];
  const id = decodeURIComponent(path.split('/')[2]);
  const cards = await load<StudentPackageCard[]>('studentPackages');
  for (const card of cards) {
    card.question_states = questionStates(pkg, id);
    card.solved_question_ids = pkg.questions
      .filter((q) => solved.has(`${id}:${q.id}`))
      .map((q) => q.id);
    if (Object.values(card.question_states).some((state) => state !== 'not_started')) {
      card.state = progressState(pkg, id);
    }
  }
  return cards;
}

async function dashboard() {
  const board = await load<DashboardResponse>('dashboard');
  const pkg = await viewPackage();
  for (const row of board.rows) {
    const states = questionStates(pkg, row.student_id);
    if (Object.values(states).every((state) => state === 'not_started')) continue;
    board.counts[row.state]--;
    row.question_states = states;
    row.state = progressState(pkg, row.student_id);
    board.counts[row.state]++;
    const stuckQuestions = pkg.questions.filter((q) => states[q.id] === 'stuck');
    row.stuck_on = stuckQuestions.map((q) => q.id);
    row.stuck_on_text = stuckQuestions.map((q) => q.text);
  }
  return board;
}

// Paket üretildiyse "Bugün" ekranı onu görsün: gerçek sunucu da missed yanıtına paketi koyar.
async function missed(): Promise<MissedResponse> {
  const data = await load<MissedResponse>('missed');
  for (const slot of data.slots) {
    slot.note = savedNotes.get(`${data.date}/${slot.slot_id}`) ?? null;
  }
  if (!currentPackage) return data;
  const { id, status, slot_id } = currentPackage;
  const verdict = currentPackage.quality?.verdict ?? null;
  const slots = data.slots.map((slot) =>
    slot.slot_id === slot_id ? { ...slot, package: { id, status, verdict } } : slot,
  );
  return { ...data, slots };
}

async function saveNote(body: unknown): Promise<LessonNote> {
  const note = { ...(await load<LessonNote>('note')), ...(body as NoteRequest) };
  savedNotes.set(`${note.date}/${note.slot_id}`, note);
  return note;
}

async function generate(body: unknown): Promise<Package> {
  const { slot_id, date } = body as GenerateRequest;
  const pkg = await packageState();
  if (slot_id === pkg.slot_id && date === pkg.date && !savedNotes.has(`${date}/${slot_id}`)) {
    pkg.match = { ...pkg.match, confidence: 'low', evidence_quote: '', is_estimated: true };
  }
  return pkg;
}

type Route = [Method, RegExp, (body: unknown, path: string) => unknown];

const routes: Route[] = [
  ['GET', /^\/health$/, () => load('health')],
  ['GET', /^\/classes\/[^/]+$/, () => load('class6a')],
  ['GET', /^\/missed\?/, () => missed()],
  ['POST', /^\/notes$/, saveNote],
  [
    'DELETE',
    /^\/notes\?/,
    (_, path) => {
      const query = new URLSearchParams(path.split('?')[1]);
      savedNotes.delete(`${query.get('date')}/${query.get('slot_id')}`);
    },
  ],
  ['POST', /^\/packages\/generate/, generate],
  ['PUT', /^\/packages\/[^/?]+$/, editFixture],
  ['POST', /^\/packages\/[^/]+\/approve$/, approvePackage],
  ['POST', /^\/packages\/[^/]+\/reject$/, () => rejectPackage()],
  ['GET', /^\/packages\/[^/]+\/parent-message\?/, () => load('parentMessage')],
  ['GET', /^\/packages\/[^/?]+$/, () => viewPackage()],
  ['GET', /^\/students\/[^/]+\/packages$/, (_, path) => studentCards(path)],
  ['POST', /^\/progress$/, (body) => answer(body as ProgressRequest)],
  ['GET', /^\/dashboard\?/, dashboard],
  ['GET', /^\/content-links\?/, () => load('contentLinks')],
  ['GET', /^\/eval\/summary$/, () => load('evalSummary')],
  [
    'GET',
    /^\/students\/[^/]+\/family-overview$/,
    (_, path) => mockFamilyOverview(decodeURIComponent(path.split('/')[2])),
  ],
  [
    'GET',
    /^\/students\/[^/]+\/family-messages$/,
    (_, path) => {
      const sid = decodeURIComponent(path.split('/')[2]);
      return familyMessages.filter((item) => item.student_id === sid);
    },
  ],
  [
    'POST',
    /^\/students\/[^/]+\/family-messages$/,
    (body, path) => {
      const sid = decodeURIComponent(path.split('/')[2]);
      const req = (body ?? {}) as { body?: string; package_id?: string };
      const text = (req.body ?? '').trim();
      if (text.length < 2 || text.length > 500) {
        throw new ApiError('VALIDATION_ERROR', 'Mesaj 2 ile 500 karakter arasında olmalıdır.', 422);
      }
      const item: FamilyMessageItem = {
        id: nextFamilyMessageId++,
        student_id: sid,
        student_name: sid === 'S6A-01' ? 'Zeynep K.' : sid,
        package_id: req.package_id ?? null,
        sender_role: 'parent',
        body: text,
        created: Math.floor(Date.now() / 1000),
      };
      familyMessages = [item, ...familyMessages];
      return item;
    },
  ],
  ['GET', /^\/family-messages$/, () => familyMessages],
  [
    'POST',
    /^\/chat\/science$/,
    (body) => {
      const q = ((body as { question?: string } | undefined)?.question ?? '').trim();
      return {
        answer: `MEB 6. Sınıf Fen Bilimleri ders kitabına göre (s. 56): "${q}" sorusuyla ilgili olarak bileşke kuvvet, birden fazla kuvvetin yaptığı etkiyi tek başına yapabilen net kuvvettir.`,
        sources: [
          {
            page: '56',
            excerpt:
              'Bir cisme birden fazla kuvvet etki edebilir. Birden fazla kuvvetin yaptığı etkiyi tek başına yapabilen kuvvet, bileşke kuvvet (net kuvvet) olarak adlandırılır.',
          },
        ],
        mode: 'RAG_LOCAL',
      };
    },
  ],
];

async function mockFamilyOverview(studentId: string): Promise<FamilyOverview> {
  const pkgCards = await studentCards(`/students/${studentId}/packages`);
  const doneCount = pkgCards.filter((card) => card.state === 'done').length;
  const total = pkgCards.length;
  const todayIso = new Date().toISOString().slice(0, 10);
  const entries = pkgCards.map((card) => ({
    date: card.date,
    slot_id: card.slot_id,
    period: Number(card.slot_id.split('-')[1]) || 1,
    subject: card.subject,
    topic: card.topic,
    package_id: card.package_id,
    state: card.state,
    caught_up_at: card.state === 'done' ? todayIso : null,
  }));
  const absentDays = new Set(entries.map((entry) => entry.date)).size;
  const caughtUpDates = entries
    .map((entry) => entry.caught_up_at)
    .filter((d): d is string => Boolean(d));
  return {
    student_id: studentId,
    display_name: studentId === 'S6A-01' ? 'Zeynep K.' : studentId,
    class_id: '6A',
    grade: 6,
    stats: {
      absent_days: absentDays,
      missed_lessons: total,
      caught_up_lessons: doneCount,
      caught_up_days: doneCount === total && total > 0 ? absentDays : 0,
      pending_lessons: total - doneCount,
      completion_percent: total ? Math.round((doneCount / total) * 100) : 100,
      caught_up_dates: Array.from(new Set(caughtUpDates)),
    },
    attendance: entries,
    curriculum: [
      {
        subject: 'MATH',
        current_outcome_id: 'MAT.6.1.2',
        current_theme: 'Sayılar ve Nicelikler (1)',
        current_topic: 'Bölünebilme Kriterleri',
        current_outcome_text:
          'Bir doğal sayının 2, 3, 4, 5, 6, 9 ve 10 ile tam bölünebilme kriterlerine ilişkin çıkarım yapabilme',
        latest_note: '3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği.',
        latest_lesson_date: '2026-12-14',
        completed_outcomes: 1,
        total_outcomes: 4,
        progress_percent: 25,
        next_outcome_id: 'MAT.6.1.1',
        next_outcome_text: 'Karşılaştığı problem durumlarında bir doğal sayının çarpan ve katlarına yönelik muhakeme yapabilme',
      },
      {
        subject: 'SCI',
        current_outcome_id: null,
        current_theme: null,
        current_topic: null,
        current_outcome_text: null,
        latest_note: null,
        latest_lesson_date: null,
        completed_outcomes: 0,
        total_outcomes: 9,
        progress_percent: 0,
        next_outcome_id: 'FB.6.5.1',
        next_outcome_text: 'Isı etkisiyle maddelerin genleşip büzüleceğine yönelik bilimsel gözleme dayalı tahmin edebilme',
      },
    ],
  };
}

export async function mockRequest<T>(method: Method, path: string, body?: unknown): Promise<T> {
  await wait(MOCK_DELAY_MS);
  const route = routes.find(([m, pattern]) => m === method && pattern.test(path));
  if (!route) throw new ApiError('NOT_FOUND', 'No mock for this request', 404);
  return (await route[2](body, path)) as T;
}

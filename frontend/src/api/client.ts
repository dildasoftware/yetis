import { readLivePin, storeLivePin } from '../lib/livePin';
import {
  changeAccount,
  deferSignOut,
  finishSignOut,
  offlineStudent,
  pendingSignOut,
} from '../lib/offlineSession';
import { ApiError, NETWORK_ERROR } from './errors';
import { mockRequest } from './mocks';
import type {
  Attendance,
  ChatRequest,
  ChatResponse,
  Question,
  ReturnPlanItem,
  ApproveRequest,
  ClassResponse,
  ContentLink,
  DashboardResponse,
  ErrorEnvelope,
  EvalSummary,
  FamilyMessageItem,
  FamilyOverview,
  GenerateRequest,
  HealthResponse,
  LessonNote,
  MissedResponse,
  NoteRequest,
  Package,
  ParentMessage,
  ProgressRequest,
  ProgressResponse,
  StudentPackageCard,
} from './types';

export { ApiError, NETWORK_ERROR };

const API_BASE = import.meta.env.VITE_API_BASE ?? '/api/v1';
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === '1';

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

function isErrorEnvelope(body: unknown): body is ErrorEnvelope {
  const error = (body as ErrorEnvelope | null)?.error;
  return typeof error?.code === 'string' && typeof error?.message === 'string';
}

/** Sunucunun hata zarfını ApiError'a çevirir; zarf yoksa HTTP durumundan kod üretir. */
export async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  if (isErrorEnvelope(body)) {
    const { code, message, details } = body.error;
    return new ApiError(code, message, response.status, details ?? {});
  }
  return new ApiError(`HTTP_${response.status}`, response.statusText, response.status);
}

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  if (USE_MOCKS && !path.startsWith('/auth/')) return mockRequest<T>(method, path, body);
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const protectedRequest =
    (method === 'POST' &&
      (path.split('?')[0] === '/packages/generate' ||
        path.split('?')[0] === '/chat/science' ||
        /^\/students\/[^/?]+\/return-plan\/packages\/[^/?]+\?/.test(path))) ||
    (method === 'PUT' && /^\/packages\/[^/?]+$/.test(path));
  if (protectedRequest) {
    const pin = readLivePin();
    if (pin) headers['X-Live-Pin'] = pin;
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      redirect: headers['X-Live-Pin'] ? 'error' : 'follow',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(NETWORK_ERROR, 'Network request failed');
  }
  if (!response.ok) {
    const error = await toApiError(response);
    if (response.status === 401 && error.code === 'AUTH_REQUIRED' && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('yetis-session-change'));
    }
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

const q = encodeURIComponent;

export const getHealth = () => request<HealthResponse>('GET', '/health');

export const getClass = (classId: string) =>
  request<ClassResponse>('GET', `/classes/${q(classId)}`);

export const getMissed = (classId: string, date: string) =>
  request<MissedResponse>('GET', `/missed?class_id=${q(classId)}&date=${q(date)}`);

export const postNote = (note: NoteRequest) => request<LessonNote>('POST', '/notes', note);

export const deleteNote = (slotId: string, date: string) =>
  request<void>('DELETE', `/notes?slot_id=${q(slotId)}&date=${q(date)}`);

export const generatePackage = (
  body: GenerateRequest,
  regenerate = false,
  returnPackageId?: string,
) =>
  request<Package>(
    'POST',
    `/packages/generate${regenerate ? '?regenerate=true' : ''}${regenerate && returnPackageId ? '&return_package_id=' + q(returnPackageId) : ''}`,
    body,
  );

export const getReturnPlan = (student: string, start: string, end: string) =>
  request<ReturnPlanItem[]>(
    'GET',
    `/students/${q(student)}/return-plan?from=${q(start)}&to=${q(end)}`,
  );

export const prepareReturnPackage = (
  student: string,
  outcome: string,
  start: string,
  end: string,
) =>
  request<{ package_id: string }>(
    'POST',
    `/students/${q(student)}/return-plan/packages/${q(outcome)}?from=${q(start)}&to=${q(end)}`,
  );

export const getPackage = (id: string) => request<Package>('GET', `/packages/${q(id)}`);

export const updatePackage = (id: string, pkg: Package) =>
  request<Package>('PUT', `/packages/${q(id)}`, pkg);

export const approvePackage = (id: string, body: ApproveRequest) =>
  request<Package>('POST', `/packages/${q(id)}/approve`, body);

export const rejectPackage = (id: string, reason: string) =>
  request<Package>('POST', `/packages/${q(id)}/reject`, { reason });

export const getStudentPackages = (studentId: string) =>
  request<StudentPackageCard[]>('GET', `/students/${q(studentId)}/packages`);

export const postProgress = (body: ProgressRequest) =>
  request<ProgressResponse>('POST', '/progress', body);

export const getParentMessage = (packageId: string, studentId: string) =>
  request<ParentMessage>(
    'GET',
    `/packages/${q(packageId)}/parent-message?student_id=${q(studentId)}`,
  );

export const getDashboard = (classId: string, date: string) =>
  request<DashboardResponse>('GET', `/dashboard?class_id=${q(classId)}&date=${q(date)}`);

export const getContentLinks = (outcomeId: string) =>
  request<ContentLink[]>('GET', `/content-links?outcome_id=${q(outcomeId)}`);

export const postAttendance = (date: string, slot_id: string, absent_student_ids: string[]) =>
  request<Attendance>('POST', '/attendance', { date, slot_id, absent_student_ids });
export const postRange = (student_id: string, from_date: string, to_date: string) =>
  request<Attendance[]>('POST', '/attendance/range', { student_id, from_date, to_date });
export const getWarmup = (id: string, subject: string, date: string) =>
  request<Question[]>(
    'GET',
    '/warmup?class_id=' + q(id) + '&subject=' + q(subject) + '&date=' + q(date),
  );

export const getEvalSummary = () => request<EvalSummary>('GET', '/eval/summary');

export const askScienceChatbot = (body: ChatRequest) =>
  request<ChatResponse>('POST', '/chat/science', body);

export type SchoolRole = 'teacher' | 'student' | 'parent';
export type SchoolSession = {
  quick_demo?: boolean;
  secure_entry_required?: boolean;
  demo_registration?: boolean;
  role: SchoolRole | null;
  student_id?: string | null;
  setup: boolean;
  offline_until?: number;
};
export const loginSchool = async (role: SchoolRole, student_id: string, pin: string) => {
  await completePendingSignOut();
  const result = await request<SchoolSession>('POST', '/auth/login', { role, student_id, pin });
  changeAccount();
  return result;
};
export type Delivery = {
  status: 'simulated';
  text: string;
  created: number;
  package_id: string;
  student_id: string;
};
export const getSmsHistory = () => request<Delivery[]>('GET', '/sms/outbox');
let closingSession: Promise<void> | undefined;
async function completePendingSignOut() {
  if (!pendingSignOut()) return;
  closingSession ??= request<void>('POST', '/auth/logout')
    .then(finishSignOut)
    .finally(() => {
      closingSession = undefined;
    });
  await closingSession;
}
export const getSchoolSession = async () => {
  await completePendingSignOut();
  return request<SchoolSession>('GET', '/auth/session');
};
export const enrollTeacher = (pin: string) => request<void>('POST', '/auth/setup', { pin });
export const loginTeacher = (pin: string) => loginSchool('teacher', '', pin);
export const logoutTeacher = async () => {
  try {
    await request<void>('POST', '/auth/logout');
    finishSignOut();
    changeAccount();
  } catch (error) {
    if (!(error instanceof ApiError && error.code === NETWORK_ERROR && offlineStudent()))
      throw error;
    deferSignOut();
  }
  storeLivePin('');
  window.dispatchEvent(new Event('yetis-session-change'));
};
export const acknowledgeParentMessage = (packageId: string) =>
  request<{ acknowledged_at: number }>(
    'POST',
    '/packages/' + q(packageId) + '/parent-message/acknowledge',
  );

export const recordSms = (packageId: string, studentId: string) =>
  request<Delivery & { duplicate: boolean }>('POST', '/packages/' + q(packageId) + '/sms', {
    student_id: studentId,
  });

export const getFamilyOverview = (studentId: string) =>
  request<FamilyOverview>('GET', `/students/${q(studentId)}/family-overview`);

export const getFamilyMessages = (studentId: string) =>
  request<FamilyMessageItem[]>('GET', `/students/${q(studentId)}/family-messages`);

export const sendFamilyMessage = (studentId: string, body: string, packageId?: string) =>
  request<FamilyMessageItem>('POST', `/students/${q(studentId)}/family-messages`, {
    body,
    ...(packageId ? { package_id: packageId } : {}),
  });

export const getAllFamilyMessages = () => request<FamilyMessageItem[]>('GET', '/family-messages');

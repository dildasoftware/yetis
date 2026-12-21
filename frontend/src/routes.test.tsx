import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { getSchoolSession } from './api/client';
import { strings } from './lib/strings';
import { routes } from './routes';

vi.mock('./api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api/client')>()),
  getSchoolSession: vi.fn(),
  getPackage: async (id: string) =>
    (await import('./api/mocks')).mockRequest('GET', `/packages/${id}`),
  getStudentPackages: async (id: string) =>
    (await import('./api/mocks')).mockRequest('GET', `/students/${id}/packages`),
  getHealth: vi
    .fn()
    .mockResolvedValue({ status: 'ok', mode: 'DEMO', ai_ready: false, features: {} }),
}));

const pages = strings.pages;
const cases: [string, string][] = [
  ['/', strings.login.choose],
  ['/giris/ogretmen', strings.login.teacher],
  ['/giris/veli', strings.login.parent],
  ['/giris/ogrenci', strings.login.student],
  ['/tanitim', pages.home.title],
  ['/teacher', pages.teacherToday.title],
  ['/teacher/package/PKG-1', pages.packageReview.title],
  ['/teacher/dashboard', pages.dashboard.title],
  ['/teacher/warmup/6A/MATH', pages.warmup.title],
  ['/student/S6A-01', pages.studentPackages.title],
  ['/student/S6A-01/lessons', pages.studentLessons.title],
  ['/student/S6A-01/lab', pages.studentLab.title],
  ['/lab', pages.studentLab.title],
  [
    '/student/S6A-01/package/PKG-2026-12-14-MON-2-6A',
    pages.studentPackage.missedTitle(strings.subjects.MATH),
  ],
  ['/print/PKG-1', pages.printA4.title],
  ['/eval', pages.eval.title],
  ['/parent', pages.parentMessage.title],
  ['/olmayan-sayfa', pages.notFound.title],
];

describe('routes', () => {
  it.each(cases)('%s shows its page title', async (path, title) => {
    vi.mocked(getSchoolSession).mockResolvedValue({
      role: path === '/' || path.startsWith('/giris') ? null : 'teacher',
      setup: false,
    });
    const router = createMemoryRouter(routes, { initialEntries: [path] });
    render(<RouterProvider router={router} />);
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('keeps the top bar off the A4 print page', async () => {
    vi.mocked(getSchoolSession).mockResolvedValue({ role: 'teacher', setup: false });
    const router = createMemoryRouter(routes, { initialEntries: ['/print/PKG-1'] });
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { name: pages.printA4.title });
    expect(screen.queryByRole('navigation', { name: strings.roles.label })).toBeNull();
  });

  it('shows the science chatbot launcher to a student session', async () => {
    vi.mocked(getSchoolSession).mockResolvedValue({
      role: 'student',
      student_id: 'S6A-01',
      setup: false,
    });
    const router = createMemoryRouter(routes, { initialEntries: ['/student/S6A-01'] });
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { name: pages.studentPackages.title });
    const banner = screen
      .getByRole('heading', { name: pages.studentPackages.title })
      .closest('header');
    const launcher = screen.getByRole('button', { name: new RegExp(strings.chatbot.askBilge) });
    expect(banner).toContainElement(launcher);
    expect(screen.queryByRole('button', { name: strings.chatbot.bubblePrompt })).toBeNull();
  });

  it('hides the science chatbot launcher from a parent session', async () => {
    vi.mocked(getSchoolSession).mockResolvedValue({ role: 'parent', setup: false });
    const router = createMemoryRouter(routes, { initialEntries: ['/parent'] });
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { name: pages.parentMessage.title });
    expect(screen.queryByRole('button', { name: strings.chatbot.openLabel })).toBeNull();
  });

  it('hides the science chatbot launcher without a session', async () => {
    vi.mocked(getSchoolSession).mockResolvedValue({ role: null, setup: false });
    const router = createMemoryRouter(routes, { initialEntries: ['/teacher'] });
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { name: strings.login.choose });
    expect(screen.queryByRole('button', { name: strings.chatbot.openLabel })).toBeNull();
  });
});

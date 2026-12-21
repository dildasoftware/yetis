import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, enrollTeacher, getSchoolSession, loginSchool } from '../api/client';
import { loginPaths } from '../lib/schoolSession';
import { strings } from '../lib/strings';
import Login from './Login';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  getSchoolSession: vi.fn(),
  loginSchool: vi.fn(),
  enrollTeacher: vi.fn(),
}));

function renderLogin(path: string) {
  render(
    <RouterProvider
      router={createMemoryRouter(
        [
          { path: '/giris/:kind', element: <Login /> },
          { path: '/student/:id', element: <h1>Örnek öğrenci ekranı</h1> },
          { path: '/teacher', element: <h1>Örnek öğretmen ekranı</h1> },
          { path: '/parent', element: <h1>Örnek veli ekranı</h1> },
        ],
        { initialEntries: [path] },
      )}
    />,
  );
}

describe('public demo entry', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getSchoolSession).mockResolvedValue({ role: null, setup: false, quick_demo: true });
  });

  it.each([
    ['student', '1', 'Örnek öğrenci ekranı'],
    ['teacher', '', 'Örnek öğretmen ekranı'],
    ['parent', '1', 'Örnek veli ekranı'],
  ] as const)('opens the %s demo with one click', async (role, code, heading) => {
    vi.mocked(loginSchool).mockResolvedValue({ role, student_id: 'S6A-01', setup: false });
    renderLogin(loginPaths[role]);

    await userEvent.click(await screen.findByRole('button', { name: strings.login.demoEnter }));

    expect(await screen.findByRole('heading', { name: heading })).toBeVisible();
    expect(loginSchool).toHaveBeenCalledExactlyOnceWith(role, code, '1');
    expect(enrollTeacher).not.toHaveBeenCalled();
  });

  it('keeps the ordinary sign-in form in non-demo schools', async () => {
    vi.mocked(getSchoolSession).mockResolvedValue({ role: null, setup: false });
    vi.mocked(loginSchool).mockResolvedValue({ role: 'teacher', setup: false });
    renderLogin(loginPaths.teacher);

    await userEvent.type(await screen.findByLabelText(strings.login.pin), '123456');
    expect(screen.queryByRole('button', { name: strings.login.demoEnter })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: strings.login.submit }));

    expect(await screen.findByRole('heading', { name: 'Örnek öğretmen ekranı' })).toBeVisible();
    expect(loginSchool).toHaveBeenCalledExactlyOnceWith('teacher', '', '123456');
  });

  it('allows retry when demo sign-in fails', async () => {
    vi.mocked(loginSchool).mockRejectedValueOnce(new ApiError('AUTH_REQUIRED', 'denied', 401));
    vi.mocked(loginSchool).mockResolvedValue({ role: 'teacher', setup: false });
    renderLogin(loginPaths.teacher);

    const demo = await screen.findByRole('button', { name: strings.login.demoEnter });
    await userEvent.click(demo);
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.login.invalid);
    expect(demo).toBeEnabled();
    await userEvent.click(demo);
    expect(await screen.findByRole('heading', { name: 'Örnek öğretmen ekranı' })).toBeVisible();
  });
});

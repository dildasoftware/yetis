import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetMocks } from '../api/mocks';
import { SchoolIdentity } from '../lib/schoolSession';
import { strings } from '../lib/strings';
import ParentMessagePage from './ParentMessage';

vi.mock('../api/client', async (importOriginal) => {
  const { mockRequest } = await import('../api/mocks');
  return {
    ...(await importOriginal<typeof import('../api/client')>()),
    getStudentPackages: (id: string) => mockRequest('GET', `/students/${id}/packages`),
    getParentMessage: (packageId: string, studentId: string) =>
      mockRequest(
        'GET',
        `/packages/${encodeURIComponent(packageId)}/parent-message?student_id=${encodeURIComponent(studentId)}`,
      ),
    getFamilyOverview: (studentId: string) =>
      mockRequest('GET', `/students/${encodeURIComponent(studentId)}/family-overview`),
    getFamilyMessages: (studentId: string) =>
      mockRequest('GET', `/students/${encodeURIComponent(studentId)}/family-messages`),
    sendFamilyMessage: (studentId: string, body: string, packageId?: string) =>
      mockRequest('POST', `/students/${encodeURIComponent(studentId)}/family-messages`, {
        body,
        ...(packageId ? { package_id: packageId } : {}),
      }),
  };
});

const ov = strings.pages.parentMessage.overview;
const m = strings.pages.parentMessage.messaging;

afterEach(() => {
  resetMocks();
  vi.unstubAllEnvs();
});

describe('Parent panel overview and messaging', () => {
  it('shows numeric attendance, curriculum progress, and sends a message to the teacher', async () => {
    vi.stubEnv('VITE_USE_MOCKS', '0');
    const user = userEvent.setup();
    render(
      <SchoolIdentity.Provider value={{ role: 'parent', student_id: 'S6A-01', setup: false }}>
        <MemoryRouter initialEntries={['/parent']}>
          <ParentMessagePage />
        </MemoryRouter>
      </SchoolIdentity.Provider>,
    );

    expect(await screen.findByText(ov.absentDaysUnit(1), {}, { timeout: 4000 })).toBeVisible();
    expect(screen.getByText(ov.curriculumTitle)).toBeVisible();
    expect(screen.getByText('MAT.6.1.2')).toBeVisible();
    expect(screen.getByText('%50')).toBeVisible();
    expect(screen.getByText('FB.6.6.1')).toBeVisible();
    expect(screen.getByText('%78')).toBeVisible();

    const attendanceHeading = screen.getByRole('heading', { name: ov.attendanceTitle });
    const attendanceSection = attendanceHeading.closest('section') as HTMLElement;
    expect(within(attendanceSection).getByText(ov.notCaughtUp)).toBeVisible();

    const input = screen.getByRole('textbox', { name: m.title });
    await user.type(input, 'Evde hangi örnekleri çözebiliriz?');
    await user.click(screen.getByRole('button', { name: m.send }));

    expect(await screen.findByText(m.sent)).toBeVisible();
    expect(screen.getByText('Evde hangi örnekleri çözebiliriz?')).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

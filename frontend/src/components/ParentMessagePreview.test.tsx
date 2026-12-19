import messageFixture from '@contracts/parent_message.json';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getParentMessage } from '../api/client';
import type { ParentMessage } from '../api/types';
import { strings } from '../lib/strings';
import ParentMessagePage from '../pages/ParentMessage';
import { ParentMessagePreview } from './ParentMessagePreview';

vi.mock('../api/client', async (importOriginal) => {
  const { mockRequest } = await import('../api/mocks');
  return {
    ...(await importOriginal<typeof import('../api/client')>()),
    getHealth: vi.fn(async () => ({ mode: 'DEMO' })),
    getStudentPackages: vi.fn(async () => [
      {
        package_id: messageFixture.package_id,
        subject: 'MATH',
        topic: 'Bölünebilme',
        date: '2026-12-14',
      },
    ]),
    getParentMessage: vi.fn((packageId: string, studentId: string) =>
      mockRequest<ParentMessage>(
        'GET',
        `/packages/${encodeURIComponent(packageId)}/parent-message?student_id=${encodeURIComponent(studentId)}`,
      ),
    ),
  };
});

const copy = strings.pages.parentMessage;
const { package_id: packageId, student_id: studentId } = messageFixture;
const parentPath = `/parent?package=${packageId}&student=${studentId}`;

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe('ParentMessagePreview', () => {
  it('counts only the SMS text and shows the school note outside the message', () => {
    render(<ParentMessagePreview message={messageFixture} />);

    const preview = within(screen.getByRole('figure', { name: copy.previewTitle }));
    const message = preview.getByText(messageFixture.text);
    expect(preview.getByText('153 / 300')).toBeVisible();
    expect(preview.getByText(copy.previewOnly)).toBeVisible();
    expect(preview.getByText(copy.schoolNote)).toBeVisible();
    expect(message).not.toHaveTextContent(copy.schoolNote);
    expect(preview.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([300, 301])('shows the correct count for %i characters', (count) => {
    render(
      <ParentMessagePreview
        message={{ ...messageFixture, text: '🙂'.repeat(count), char_count: count }}
      />,
    );

    expect(screen.getByText(copy.characterCount(count, 300))).toBeVisible();
    if (count === 301) {
      expect(screen.getByRole('alert')).toHaveTextContent(copy.tooLong(300));
    } else {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    }
  });
});

function renderParentPage(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ParentMessagePage />
    </MemoryRouter>,
  );
}

describe('/parent', () => {
  it('loads the contract example for the selected package and student', async () => {
    vi.stubEnv('VITE_USE_MOCKS', '0');
    renderParentPage(parentPath);

    expect(screen.getByRole('status')).toHaveTextContent(copy.loading);
    expect(await screen.findByText(messageFixture.text)).toBeVisible();
    expect(getParentMessage).toHaveBeenCalledWith(packageId, studentId);
  });

  it('opens an approved lesson from the real API family menu', async () => {
    vi.stubEnv('VITE_USE_MOCKS', '0');
    renderParentPage('/parent');
    expect(await screen.findByRole('combobox')).toHaveValue(packageId);
    expect(await screen.findByText(messageFixture.text)).toBeVisible();
    expect(screen.getByRole('link', { name: strings.journey.sms })).toHaveAttribute(
      'href',
      'sms:?body=' + encodeURIComponent(messageFixture.text),
    );
  });

  it('opens the sample message from the parent menu in mock mode', async () => {
    vi.stubEnv('VITE_USE_MOCKS', '1');
    renderParentPage('/parent');

    expect(await screen.findByText(messageFixture.text)).toBeVisible();
    expect(getParentMessage).toHaveBeenCalledWith(packageId, studentId);
  });

  it('requires both query parameters when a selection is present', () => {
    vi.stubEnv('VITE_USE_MOCKS', '1');
    renderParentPage(`/parent?package=${packageId}`);

    expect(screen.getByText(copy.missingSelection)).toBeVisible();
    expect(getParentMessage).not.toHaveBeenCalled();
  });

  it('shows the empty state if the returned message belongs to another student', async () => {
    renderParentPage(`/parent?package=${packageId}&student=S6A-02`);

    expect(await screen.findByText(copy.empty)).toBeVisible();
    expect(screen.queryByText(messageFixture.text)).not.toBeInTheDocument();
  });
});

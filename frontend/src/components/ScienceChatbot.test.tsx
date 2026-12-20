import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { askScienceChatbot } from '../api/client';
import { strings } from '../lib/strings';
import { ScienceChatbot } from './ScienceChatbot';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  askScienceChatbot: vi.fn(),
}));

const c = strings.chatbot;

describe('ScienceChatbot', () => {
  beforeEach(() => {
    vi.mocked(askScienceChatbot).mockReset().mockResolvedValue({
      answer: 'MEB 6. Sınıf Fen Bilimleri ders kitabına göre (s. 56): Bileşke kuvvet net kuvvettir.',
      sources: [{ page: '56', excerpt: 'Birden fazla kuvvetin yaptığı etkiyi tek başına yapabilen kuvvet.' }],
      mode: 'RAG_LOCAL',
    });
  });

  it('shows the turtle launcher with the prompt bubble and opens on click', async () => {
    const user = userEvent.setup();
    render(<ScienceChatbot />);

    expect(screen.getByRole('button', { name: c.bubblePrompt })).toBeVisible();
    await user.click(screen.getByRole('button', { name: c.openLabel }));

    const dialog = screen.getByRole('dialog', { name: c.title });
    expect(dialog).toBeVisible();
    expect(within(dialog).getByText(c.welcome)).toBeVisible();
  });

  it('submits a starter question and displays the textbook answer and source page', async () => {
    const user = userEvent.setup();
    render(<ScienceChatbot />);

    await user.click(screen.getByRole('button', { name: c.bubblePrompt }));
    await user.click(screen.getByRole('button', { name: c.suggestions[0] }));

    expect(askScienceChatbot).toHaveBeenCalledWith({
      question: c.suggestions[0],
      history: [],
    });
    expect(await screen.findByText(/Bileşke kuvvet net kuvvettir/)).toBeVisible();
    expect(screen.getByText(c.pageLabel('56'))).toBeInTheDocument();
  });

  it('submits custom text and closes cleanly with Escape', async () => {
    const user = userEvent.setup();
    render(<ScienceChatbot />);

    await user.click(screen.getByRole('button', { name: c.openLabel }));
    await user.type(screen.getByLabelText(c.inputLabel), 'Güneş tutulması');
    await user.click(screen.getByRole('button', { name: c.sendLabel }));

    expect(askScienceChatbot).toHaveBeenCalledWith({
      question: 'Güneş tutulması',
      history: [],
    });
    await screen.findByText(/Bileşke kuvvet net kuvvettir/);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: c.title })).toBeNull();
  });
});

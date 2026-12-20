import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { getEvalSummary } from '../api/client';
import { strings } from '../lib/strings';
import Eval from './Eval';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  getEvalSummary: vi.fn(),
}));
const e = strings.pages.eval;
const metric = (name: string, root: HTMLElement = document.body) =>
  within(root).getByText(name, { selector: 'dt' }).parentElement!;
describe('eval results', () => {
  it('uses placeholders until the server has a report', async () => {
    vi.mocked(getEvalSummary).mockResolvedValue({ available: false });
    render(<Eval />);
    expect(await screen.findByText(e.noReport)).toBeVisible();
    expect(metric(e.ai)).toHaveTextContent(e.noValue);
    expect(metric(e.falseAlarmRate)).toHaveTextContent(e.noValue);
    expect(screen.queryByText(/%\d+$/, { selector: 'dd' })).toBeNull();
  });
  it('renders the runner fields, including zero rates, both passes, n, and confidence bounds', async () => {
    const rate = { n: 10, rate: 0, ci95: [0, 0.28] };
    vi.mocked(getEvalSummary).mockResolvedValue({
      generated_at: '2026-12-15T09:00:00Z',
      mode: 'DEMO',
      split: 'test',
      set1: {
        available: true,
        n: 10,
        accuracy: 0.7,
        ci95: [0.397, 0.892],
        baseline: { n: 10, accuracy: 0.5, ci95: [0.237, 0.763] },
      },
      set2: {
        per_type: { ANSWER: rate },
        false_alarm: { ...rate, n: 1, rate: 1, ci95: [0.2, 1] },
        rules_only: { per_type: { ANSWER: { ...rate, rate: 0.5 } }, false_alarm: rate },
      },
      not_measured: ['Öğrenme kazancı'],
    });
    render(<Eval />);
    await screen.findByText(e.ai);
    expect(metric(e.ai)).toHaveTextContent('%70');
    expect(metric(e.ai)).toHaveTextContent('%40 – %89');
    expect(metric(e.ai)).toHaveTextContent(e.sampleSize + ' 10');
    expect(metric(e.baseline)).toHaveTextContent('%50');
    const gate = screen.getByRole('region', { name: e.qualityTitle });
    expect(metric('Cevap', gate)).toHaveTextContent('%0');
    expect(metric(e.falseAlarmRate, gate)).toHaveTextContent('%100');
    expect(metric('Cevap', screen.getByRole('region', { name: e.rulesGate }))).toHaveTextContent(
      '%50',
    );
    expect(screen.getByText('test')).toBeVisible();
    expect(screen.getByText('Demo')).toBeVisible();
    expect(document.querySelector('time')).toHaveAttribute('datetime', '2026-12-15T09:00:00.000Z');
    expect(screen.getByText(e.learning)).toBeVisible();
  });
  it('keeps the model result empty for a rules-only run and supports missing set 1', async () => {
    vi.mocked(getEvalSummary).mockResolvedValue({
      mode: 'RULES',
      set1: { available: false },
      set2: { false_alarm: { n: 0, rate: 0, ci95: [0, 0] } },
    });
    render(<Eval />);
    await screen.findByText(e.rulesGate);
    expect(metric(e.ai)).toHaveTextContent(e.noValue);
    expect(metric(e.falseAlarmRate)).toHaveTextContent(e.noValue);
  });
});

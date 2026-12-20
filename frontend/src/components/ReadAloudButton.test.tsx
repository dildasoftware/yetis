import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ReadAloudButton } from './ReadAloudButton';

const sentence = 'Rakamları topla.';
function speech(languages: string[]) {
  const getVoices = vi.fn(() => languages.map((lang) => ({ lang, localService: true })));
  const synth = Object.assign(new EventTarget(), { getVoices, speak: vi.fn(), cancel: vi.fn() });
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(public text: string) {}
    },
  );
  return synth;
}
afterEach(() => vi.unstubAllGlobals());
it('uses the selected speed and volume for the utterance', async () => {
  const synth = speech(['tr-TR']);
  const user = userEvent.setup();
  render(<ReadAloudButton text={sentence} />);
  await user.click(screen.getByText('Dinleme ayarları'));
  await user.selectOptions(screen.getByRole('combobox'), '0.75');
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0.4' } });
  await user.click(screen.getByRole('button', { name: 'Dinle' }));
  expect(synth.speak.mock.calls[0][0]).toMatchObject({ text: sentence, rate: 0.75, volume: 0.4 });
});
it('stays hidden without Turkish and reacts to late voices', () => {
  const synth = speech(['en-US']);
  render(<ReadAloudButton text={sentence} />);
  expect(screen.queryByRole('button')).toBeNull();
  synth.getVoices.mockReturnValue([{ lang: 'tr-TR', localService: true }]);
  act(() => {
    synth.dispatchEvent(new Event('voiceschanged'));
  });
  expect(screen.getByRole('button', { name: 'Dinle' })).toBeVisible();
});
it('reads exactly the supplied text with the Turkish voice and supports keyboard stop', async () => {
  const synth = speech(['en-US', 'tr-TR']);
  const user = userEvent.setup();
  render(<ReadAloudButton text={sentence} />);
  await user.tab();
  await user.keyboard('{Enter}');
  const utterance = synth.speak.mock.calls[0][0];
  expect(utterance.text).toBe(sentence);
  expect(utterance.voice.lang).toBe('tr-TR');
  expect(screen.getByRole('button', { name: 'Okumayı durdur' })).toHaveFocus();
  await user.keyboard(' ');
  expect(synth.cancel).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Dinle' })).toHaveFocus();
});
it('resets on completion and cancels an active question when the reader leaves', async () => {
  const synth = speech(['tr']);
  const user = userEvent.setup();
  const view = render(<ReadAloudButton text={sentence} />);
  await user.click(screen.getByRole('button'));
  act(() => synth.speak.mock.calls[0][0].onend());
  expect(screen.getByRole('button', { name: 'Dinle' })).toBeVisible();
  await user.click(screen.getByRole('button'));
  view.unmount();
  expect(synth.cancel).toHaveBeenCalledOnce();
});

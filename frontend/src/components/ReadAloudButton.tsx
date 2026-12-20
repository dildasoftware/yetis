import { useEffect, useRef, useState } from 'react';
import { strings } from '../lib/strings';

const s = strings.pages.studentPackage;

export function ReadAloudButton({ text, className }: { text: string; className?: string }) {
  const synth = window.speechSynthesis;
  const active = useRef<SpeechSynthesisUtterance | null>(null);
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const [reading, setReading] = useState(false);
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const update = () => {
      const turkish = synth.getVoices().filter((v) => /^tr(?:[-_]|$)/i.test(v.lang));
      setVoice(turkish.find((v) => v.localService) ?? turkish[0]);
    };
    synth.addEventListener('voiceschanged', update);
    update();
    return () => synth.removeEventListener('voiceschanged', update);
  }, [synth]);

  useEffect(() => {
    return () => {
      if (active.current) {
        active.current = null;
        synth.cancel();
        setReading(false);
      }
    };
  }, [synth, text, voice]);

  if (!voice || !text.trim()) return null;
  function toggle() {
    if (!voice) return;
    if (active.current) {
      active.current = null;
      synth.cancel();
      setReading(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    utterance.volume = volume;
    const finish = () => {
      if (active.current === utterance) {
        active.current = null;
        setReading(false);
      }
    };
    utterance.onend = utterance.onerror = finish;
    active.current = utterance;
    setReading(true);
    try {
      synth.speak(utterance);
    } catch {
      finish();
    }
  }
  return (
    <div>
      <button type="button" className={className} onClick={toggle}>
        {reading ? s.stopReading : s.listen}
      </button>
      <details>
        <summary>{s.voiceSettings}</summary>
        <label>
          {s.voiceSpeed}{' '}
          <select
            value={rate}
            onChange={(event) => setRate(Number(event.target.value))}
            disabled={reading}
          >
            {[0.75, 1, 1.25, 1.5].map((value) => (
              <option key={value} value={value}>
                {value.toLocaleString('tr-TR')}×
              </option>
            ))}
          </select>
        </label>
        <label>
          {s.voiceVolume}{' '}
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={volume}
            disabled={reading}
            onChange={(event) => setVolume(Number(event.target.value))}
          />
        </label>
      </details>
    </div>
  );
}

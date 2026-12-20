import { useEffect, useRef, useState } from 'react';
import { strings } from '../lib/strings';

const s = strings.pages.studentPackage;

export function ReadAloudButton({ text, className }: { text: string; className?: string }) {
  const synth = window.speechSynthesis;
  const active = useRef<SpeechSynthesisUtterance | null>(null);
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const [reading, setReading] = useState(false);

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
    <button type="button" className={className} onClick={toggle}>
      {reading ? s.stopReading : s.listen}
    </button>
  );
}

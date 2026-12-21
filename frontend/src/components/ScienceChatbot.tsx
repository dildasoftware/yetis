import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { askScienceChatbot } from '../api/client';
import type { ChatSource } from '../api/types';
import { strings } from '../lib/strings';
import { IconClose, IconSend } from './Icons';
import { Mascot } from './Mascot';
import styles from './ScienceChatbot.module.css';

const c = strings.chatbot;

interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
}

interface ScienceChatbotProps {
  /** Öğretmen görünümünde mobilde alt gezinti çubuğunun üstünde konumlandırır. */
  hasBottomNav?: boolean;
  slot?: HTMLElement | null;
}

/** "Bilge Kaplumbağa" maskotu ve Fen Bilimleri RAG sohbet penceresi. */
export function ScienceChatbot({ hasBottomNav = false, slot = null }: ScienceChatbotProps) {
  const [open, setOpen] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const inputId = useId();
  const titleId = useId();
  const panelId = useId();
  const nextId = useRef(1);

  useEffect(() => {
    if (!open) {
      if (restoreFocus.current) launcherRef.current?.focus();
      restoreFocus.current = false;
      return;
    }
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeChat();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.scrollTo?.({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy, open]);

  async function submitQuestion(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || busy) return;

    const userMsg: DisplayMessage = {
      id: `u-${nextId.current++}`,
      role: 'user',
      content: question,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setError(null);
    setBusy(true);
    try {
      const response = await askScienceChatbot({ question });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${nextId.current++}`,
          role: 'assistant',
          content: response.answer,
          sources: response.sources,
        },
      ]);
    } catch {
      setError(c.errorFallback);
    } finally {
      setBusy(false);
    }
  }

  function openChat() {
    setShowBubble(false);
    setOpen(true);
  }

  function closeChat() {
    restoreFocus.current = true;
    setOpen(false);
  }

  return (
    <div className={`${styles.root} ${hasBottomNav ? styles.aboveNav : ''}`}>
      {open ? (
        <section id={panelId} className={styles.panel} role="dialog" aria-labelledby={titleId}>
          <header className={styles.header}>
            <div className={styles.headerIdentity}>
              <span className={styles.headerAvatar}>
                <Mascot size={36} variant="turtle" expressive />
              </span>
              <div>
                <p id={titleId} className={styles.title}>
                  {c.title}
                </p>
                <p className={styles.subtitle}>{c.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label={c.closeLabel}
              onClick={closeChat}
            >
              <IconClose size={18} />
            </button>
          </header>

          <div ref={listRef} className={styles.body}>
            <div className={styles.assistantBubble}>
              <p>{c.welcome}</p>
            </div>

            {messages.length === 0 ? (
              <div className={styles.suggestions} role="group" aria-label={c.suggestionsLabel}>
                {c.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className={styles.suggestionBtn}
                    onClick={() => void submitQuestion(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={msg.role === 'user' ? styles.userBubble : styles.assistantBubble}
              >
                <p>{msg.content}</p>
                {msg.sources && msg.sources.length > 0 ? (
                  <details className={styles.sources}>
                    <summary>{c.sourcesTitle}</summary>
                    <ul>
                      {msg.sources.map((src, idx) => (
                        <li key={`${msg.id}-s${idx}`}>
                          <strong>{c.pageLabel(src.page)}</strong>
                          <span>{src.excerpt}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            ))}

            {busy ? (
              <p className={styles.thinking} role="status">
                {c.thinking}
              </p>
            ) : null}

            {error ? (
              <p className={styles.error} role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <form
            className={styles.footer}
            onSubmit={(event) => {
              event.preventDefault();
              void submitQuestion(input);
            }}
          >
            <div className={styles.inputRow}>
              <label htmlFor={inputId} className="visually-hidden">
                {c.inputLabel}
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                value={input}
                maxLength={500}
                placeholder={c.inputPlaceholder}
                disabled={busy}
                onChange={(event) => setInput(event.target.value)}
              />
              <button
                type="submit"
                className={styles.sendBtn}
                aria-label={c.sendLabel}
                disabled={busy || input.trim().length < 2}
              >
                <IconSend size={17} />
              </button>
            </div>
            <p className={styles.privacy}>{c.privacyNote}</p>
          </form>
        </section>
      ) : null}

      {slot ? (
        createPortal(
          <button
            ref={launcherRef}
            type="button"
            className={styles.heroLauncher}
            aria-label={`${c.askBilge} · ${c.openLabel}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            onClick={open ? closeChat : openChat}
          >
            <span className={styles.portrait}>
              <Mascot size={72} variant="turtle" expressive />
            </span>
            <span className={styles.askLabel}>
              {c.askBilge}
              <span aria-hidden="true">↗</span>
            </span>
          </button>,
          slot,
        )
      ) : !open ? (
        <div className={styles.launcherWrap}>
          {showBubble ? (
            <div className={styles.bubbleWrap}>
              <button type="button" className={styles.promptBubble} onClick={openChat}>
                {c.bubblePrompt}
              </button>
              <button
                type="button"
                className={styles.bubbleDismiss}
                aria-label={c.closeBubbleLabel}
                onClick={() => setShowBubble(false)}
              >
                <IconClose size={12} />
              </button>
            </div>
          ) : null}

          <button
            ref={launcherRef}
            type="button"
            className={styles.launcher}
            aria-label={c.openLabel}
            aria-expanded={open}
            onClick={openChat}
          >
            <Mascot size={62} variant="turtle" expressive />
          </button>
        </div>
      ) : null}
    </div>
  );
}

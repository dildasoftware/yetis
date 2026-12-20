import type { ParentMessage } from '../api/types';
import { strings } from '../lib/strings';
import styles from './ParentMessagePreview.module.css';

const MAX_SMS_CHARACTERS = 300;
const copy = strings.pages.parentMessage;

interface ParentMessagePreviewProps {
  message: ParentMessage;
}

export function ParentMessagePreview({ message }: ParentMessagePreviewProps) {
  const characterCount = Array.from(message.text).length;

  return (
    <figure className={styles.preview} aria-label={copy.previewTitle}>
      <div className={styles.phone}>
        <span className={styles.phoneSender} aria-hidden="true">
          {strings.journey.sender}
        </span>
        <p className={styles.bubble}>{message.text}</p>
        <p className={styles.phoneCount}>
          <span className="visually-hidden">{copy.characterCountLabel} </span>
          {copy.characterCount(characterCount, MAX_SMS_CHARACTERS)}
        </p>
      </div>
      <figcaption className={styles.caption}>
        {characterCount > MAX_SMS_CHARACTERS && (
          <p className={styles.warning} role="alert">
            <span className={styles.warningIcon} aria-hidden="true">
              !
            </span>
            {copy.tooLong(MAX_SMS_CHARACTERS)}
          </p>
        )}
        <p className={styles.note}>{copy.previewOnly}</p>
        <p className={styles.note}>{copy.schoolNote}</p>
      </figcaption>
    </figure>
  );
}

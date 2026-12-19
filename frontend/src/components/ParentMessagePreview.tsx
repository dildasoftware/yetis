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
        <p className={styles.bubble}>{message.text}</p>
      </div>
      <figcaption className={styles.caption}>
        <div className={styles.countRow}>
          <p className={styles.count}>
            <span className="visually-hidden">{copy.characterCountLabel} </span>
            {copy.characterCount(characterCount, MAX_SMS_CHARACTERS)}
          </p>
          {characterCount > MAX_SMS_CHARACTERS && (
            <p className={styles.warning} role="alert">
              <span className={styles.warningIcon} aria-hidden="true">
                !
              </span>
              {copy.tooLong(MAX_SMS_CHARACTERS)}
            </p>
          )}
        </div>
        <p className={styles.note}>{copy.previewOnly}</p>
        <p className={styles.note}>{copy.schoolNote}</p>
        <a href={'sms:?body=' + encodeURIComponent(message.text)}>{strings.journey.sms}</a>
        <p className={styles.note}>{strings.journey.smsNote}</p>
      </figcaption>
    </figure>
  );
}

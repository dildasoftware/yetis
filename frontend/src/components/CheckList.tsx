import type { CheckResult } from '../api/types';
import type { FindingRef } from '../lib/findings';
import { strings } from '../lib/strings';

const r = strings.pages.packageReview;
const STATUS_MARK = { PASS: '✓', FAIL: '!', UNKNOWN: '?' } as const;

interface CheckListProps {
  checks: CheckResult[];
  findings: FindingRef[];
  /** Kanıtı metinde bulunan bulgular; yalnız bunlar için "Metinde göster" çıkar. */
  locatable: ReadonlySet<string>;
  onJump: (finding: FindingRef) => void;
  /** Bulgu için uygulanabilir bir öneri varsa düğmesi gösterilir. */
  renderAction?: (finding: FindingRef) => React.ReactNode;
  classes: Record<string, string>;
}

/** Beş kontrol: ad, durum (işaret + söz) ve bulgular. */
export function CheckList(props: CheckListProps) {
  const { checks, findings, locatable, onJump, renderAction, classes } = props;
  return (
    <ul className={classes.checks}>
      {checks.map((check) => (
        <li key={check.id} className={classes.check} data-status={check.status}>
          <div className={classes.checkHead}>
            <span className={classes.checkMark} aria-hidden="true">
              {STATUS_MARK[check.status]}
            </span>
            <span className={classes.checkName}>{r.checkNames[check.id]}</span>
            <span className={classes.checkStatus}>{r.checkStatus[check.status]}</span>
          </div>
          {findings
            .filter((finding) => finding.check === check.id)
            .map((finding) => (
              <div key={finding.key} className={classes.finding}>
                <p>{finding.message}</p>
                <div className={classes.findingActions}>
                  {locatable.has(finding.key) ? (
                    <button type="button" className={classes.link} onClick={() => onJump(finding)}>
                      {r.showInText}
                    </button>
                  ) : (
                    <span className={classes.muted}>{r.notInText}</span>
                  )}
                  {renderAction?.(finding)}
                </div>
              </div>
            ))}
        </li>
      ))}
    </ul>
  );
}

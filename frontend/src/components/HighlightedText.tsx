import { Fragment } from 'react';
import { findRanges, type FindingRef } from '../lib/findings';
import { strings } from '../lib/strings';

const r = strings.pages.packageReview;

interface HighlightedTextProps {
  text: string;
  findings: FindingRef[];
  /** Bu metinde ilk kez geçen bulgular; ilk işarete kimlik verilir, listeden oraya atlanır. */
  anchors: ReadonlySet<string>;
}

/** Bulgu kanıtını metnin içinde <mark> ile gösterir; ekran okuyucu kontrol adını da okur. */
export function HighlightedText({ text, findings, anchors }: HighlightedTextProps) {
  const ranges = findRanges(text, findings);
  if (ranges.length === 0) return <>{text}</>;
  const parts = [];
  const used = new Set<string>();
  let cursor = 0;
  for (const [index, range] of ranges.entries()) {
    const { finding } = range;
    const first = anchors.has(finding.key) && !used.has(finding.key);
    used.add(finding.key);
    parts.push(<Fragment key={`t${index}`}>{text.slice(cursor, range.start)}</Fragment>);
    parts.push(
      <mark
        key={`m${index}`}
        id={first ? `finding-${finding.key}` : undefined}
        tabIndex={first ? -1 : undefined}
        data-check={finding.check}
      >
        <span className="visually-hidden">{r.findingMark(r.checkNames[finding.check])} </span>
        <span className="markTag" aria-hidden="true">
          {r.checkTags[finding.check]}
        </span>
        {text.slice(range.start, range.end)}
      </mark>,
    );
    cursor = range.end;
  }
  parts.push(<Fragment key="rest">{text.slice(cursor)}</Fragment>);
  return <>{parts}</>;
}

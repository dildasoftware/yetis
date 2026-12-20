import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getStudentPackages } from '../api/client';
import type { ContentLink, StudentPackageCard, Subject } from '../api/types';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconExternal,
  IconHomework,
  IconLab,
  IconLock,
  IconMath,
  IconScience,
  IconSearch,
  IconSocial,
  IconTurkish,
  IconVideo,
  IconWifi,
} from '../components/Icons';
import { FenLabFrame } from '../components/FenLabFrame';
import { MathLabFrame } from '../components/MathLabFrame';
import { SimulationCard } from '../components/SimulationCard';
import { StatusBadge } from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import {
  OUTCOMES,
  findOutcome,
  linksForOutcome,
  outcomesBySubject,
  type CurriculumOutcome,
} from '../lib/curriculum';
import { fenlabForOutcome, type FenLabExperiment } from '../lib/fenlab';
import { matlabForOutcome, type MathLabItem } from '../lib/matlab';
import { strings } from '../lib/strings';
import styles from './StudentLessons.module.css';

const l = strings.pages.studentLessons;

type TopicTab = 'video' | 'lab' | 'homework';
type TopicFilter = 'all' | 'lab' | 'homework';
type ChecklistMap = Record<string, number[]>;

interface CourseMeta {
  key: 'MATH' | 'SCI' | 'TUR' | 'SOC';
  label: string;
  active: boolean;
}

const COURSES: CourseMeta[] = [
  { key: 'MATH', label: strings.pages.home.subjectItems.math, active: true },
  { key: 'SCI', label: strings.pages.home.subjectItems.sci, active: true },
  { key: 'TUR', label: strings.pages.home.subjectItems.tur, active: false },
  { key: 'SOC', label: strings.pages.home.subjectItems.soc, active: false },
];

type LabItem =
  | { kind: 'phet'; id: string; title: string; link: ContentLink }
  | { kind: 'fenlab'; id: string; title: string; experiment: FenLabExperiment }
  | { kind: 'matlab'; id: string; title: string; lab: MathLabItem };

function hasAnyLab(outcomeId: string): boolean {
  return (
    linksForOutcome(outcomeId).some((x) => x.kind === 'simulation_embed') ||
    fenlabForOutcome(outcomeId).length > 0 ||
    matlabForOutcome(outcomeId).length > 0
  );
}

const LAB_OUTCOMES = OUTCOMES.filter((o) => hasAnyLab(o.id));

function checklistStorageKey(studentId: string) {
  return `yetis:checklist:${studentId}`;
}

function loadChecklist(studentId: string): ChecklistMap {
  try {
    const raw = localStorage.getItem(checklistStorageKey(studentId));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ChecklistMap) : {};
  } catch {
    return {};
  }
}

function saveChecklist(studentId: string, map: ChecklistMap) {
  try {
    localStorage.setItem(checklistStorageKey(studentId), JSON.stringify(map));
  } catch {
    // Depo kullanılamıyorsa sessizce geç; oturum içi durum çalışmaya devam eder.
  }
}

function CourseIcon({ id }: { id: CourseMeta['key'] }) {
  if (id === 'MATH') return <IconMath size={20} />;
  if (id === 'SCI') return <IconScience size={20} />;
  if (id === 'TUR') return <IconTurkish size={20} />;
  return <IconSocial size={20} />;
}

function groupByTheme(items: CurriculumOutcome[]) {
  const map = new Map<string, CurriculumOutcome[]>();
  for (const item of items) {
    const list = map.get(item.theme) ?? [];
    list.push(item);
    map.set(item.theme, list);
  }
  return [...map.entries()];
}

function matchesQuery(item: CurriculumOutcome, query: string): boolean {
  if (!query) return true;
  const q = query.toLocaleLowerCase('tr-TR');
  return (
    item.id.toLocaleLowerCase('tr-TR').includes(q) ||
    item.shortTitle.toLocaleLowerCase('tr-TR').includes(q) ||
    item.theme.toLocaleLowerCase('tr-TR').includes(q) ||
    item.keywords.some((kw) => kw.toLocaleLowerCase('tr-TR').includes(q))
  );
}

function ExternalResourceCard({ link }: { link: ContentLink }) {
  return (
    <li className={styles.resourceCard}>
      <div className={styles.resourceTop}>
        <span className={styles.providerPill} data-provider={link.provider}>
          {link.provider}
        </span>
        <div className={styles.resourceFlags}>
          {link.requires_login ? (
            <span className={styles.metaChip}>
              <IconLock size={12} />
              <span>{strings.resources.login}</span>
            </span>
          ) : null}
          {link.needs_internet ? (
            <span className={styles.metaChip}>
              <IconWifi size={12} />
              <span>{strings.resources.internet}</span>
            </span>
          ) : null}
        </div>
      </div>
      <h4 className={styles.resourceTitle}>{link.title}</h4>
      {link.attribution ? <p className={styles.resourceAttr}>{link.attribution}</p> : null}
      <a
        className={styles.resourceBtn}
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>{l.videoOpen}</span>
        <IconExternal size={15} />
      </a>
    </li>
  );
}

function TopicDetail({
  outcome,
  studentId,
  matchingPkg,
  tab,
  onTabChange,
  checkedIndices,
  onToggleCheck,
  onJumpToLab,
}: {
  outcome: CurriculumOutcome;
  studentId: string;
  matchingPkg?: StudentPackageCard;
  tab: TopicTab;
  onTabChange: (tab: TopicTab) => void;
  checkedIndices: number[];
  onToggleCheck: (index: number) => void;
  onJumpToLab: (outcome: CurriculumOutcome) => void;
}) {
  const [selectedLabIndex, setSelectedLabIndex] = useState(0);

  const allLinks = useMemo(() => linksForOutcome(outcome.id), [outcome.id]);
  const videoLinks = allLinks.filter((link) => link.kind !== 'simulation_embed');
  const labItems = useMemo<LabItem[]>(() => {
    const phetItems: LabItem[] = allLinks
      .filter((link) => link.kind === 'simulation_embed')
      .map((link) => ({ kind: 'phet', id: link.id, title: link.title, link }));
    const fenlabItems: LabItem[] = fenlabForOutcome(outcome.id).map((experiment) => ({
      kind: 'fenlab',
      id: `fenlab-${experiment.id}`,
      title: experiment.title,
      experiment,
    }));
    const matlabItems: LabItem[] = matlabForOutcome(outcome.id).map((lab) => ({
      kind: 'matlab',
      id: `matlab-${lab.id}`,
      title: lab.title,
      lab,
    }));
    // PhET her zaman önde kalır; çevrimdışı FenLab ve MatLab atölyeleri ardından gelir.
    return [...phetItems, ...fenlabItems, ...matlabItems];
  }, [allLinks, outcome.id]);
  const activeLab = labItems[Math.min(selectedLabIndex, Math.max(0, labItems.length - 1))];
  const checkedSet = new Set(checkedIndices);
  const totalChecks = outcome.components.length;
  const doneChecks = checkedIndices.length;

  return (
    <section className={styles.detailCard} data-subject={outcome.subject} aria-live="polite">
      <div className={styles.detailAccent} aria-hidden="true" />
      <header className={styles.detailHead}>
        <div className={styles.detailHeadTop}>
          <div className={styles.detailMeta}>
            <span className={styles.codePill}>{outcome.id}</span>
            <span className={styles.themeLine}>{outcome.theme}</span>
          </div>
          <a
            className={styles.officialLink}
            href={outcome.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{l.officialLink}</span>
            <IconExternal size={13} />
          </a>
        </div>
        <h3 className={styles.detailTitle}>{outcome.shortTitle}</h3>
      </header>

      <p className={styles.outcomeText}>
        <strong>{l.outcomeLabel}:</strong> {outcome.text}
      </p>

      <div className={styles.tabs} role="tablist" aria-label={l.tabsLabel}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'video'}
          className={`${styles.tab} ${tab === 'video' ? styles.tabActive : ''}`}
          onClick={() => onTabChange('video')}
        >
          <IconVideo size={16} />
          <span>{l.tabVideo}</span>
          {videoLinks.length > 0 ? <span className={styles.tabBadge}>{videoLinks.length}</span> : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'lab'}
          className={`${styles.tab} ${tab === 'lab' ? styles.tabActive : ''}`}
          onClick={() => onTabChange('lab')}
        >
          <IconLab size={16} />
          <span>{l.tabLab}</span>
          {labItems.length > 0 ? <span className={styles.tabBadge}>{labItems.length}</span> : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'homework'}
          className={`${styles.tab} ${tab === 'homework' ? styles.tabActive : ''}`}
          onClick={() => onTabChange('homework')}
        >
          <IconHomework size={16} />
          <span>{l.tabHomework}</span>
          {matchingPkg ? <span className={styles.tabBadge}>1</span> : null}
        </button>
      </div>

      {tab === 'video' ? (
        <div className={styles.tabPanel} role="tabpanel">
          <div className={styles.panelSection}>
            <h4 className={styles.panelTitle}>{l.videoTitle}</h4>
            {videoLinks.length > 0 ? (
              <>
                <ul className={styles.resourceList}>
                  {videoLinks.map((link) => (
                    <ExternalResourceCard key={link.id} link={link} />
                  ))}
                </ul>
                <p className={styles.helperNote}>{l.videoLoginNote}</p>
              </>
            ) : (
              <p className={styles.helperNote}>{l.videoEmpty}</p>
            )}
          </div>

          <div className={styles.panelSection}>
            <h4 className={styles.panelTitle}>{l.keywordsTitle}</h4>
            <ul className={styles.keywords}>
              {outcome.keywords.map((kw) => (
                <li key={kw}>{kw}</li>
              ))}
            </ul>
          </div>

          <div className={styles.panelSection}>
            <h4 className={styles.panelTitle}>{l.videoComponentsTitle}</h4>
            <ol className={styles.componentList}>
              {outcome.components.map((comp) => (
                <li key={comp}>{comp}</li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}

      {tab === 'lab' ? (
        <div className={styles.tabPanel} role="tabpanel">
          <div className={styles.labPanelHead}>
            <h4 className={styles.panelTitle}>{l.labTitle}</h4>
            <Link
              className={styles.allLabLink}
              to={
                outcome.subject === 'MATH'
                  ? `/student/${encodeURIComponent(studentId)}/lab?tab=math`
                  : `/student/${encodeURIComponent(studentId)}/lab`
              }
            >
              <span>{outcome.subject === 'MATH' ? l.labOpenAllMath : l.labOpenAll}</span>
              <IconArrowRight size={14} />
            </Link>
          </div>
          {labItems.length > 0 && activeLab ? (
            <div className={styles.labStage}>
              {activeLab.kind === 'phet' ? (
                <div className={styles.labToolbar}>
                  <div className={styles.labToolbarTitle}>
                    <IconLab size={17} />
                    <strong>{activeLab.title}</strong>
                  </div>
                  <span className={styles.labBadge}>{l.labBadge}</span>
                </div>
              ) : null}

              {labItems.length > 1 ? (
                <div
                  className={styles.labSwitcher}
                  role="tablist"
                  aria-label={l.labSwitcherLabel}
                >
                  {labItems.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === selectedLabIndex}
                      className={`${styles.labSwitchBtn} ${idx === selectedLabIndex ? styles.labSwitchActive : ''}`}
                      onClick={() => setSelectedLabIndex(idx)}
                    >
                      {item.kind === 'fenlab'
                        ? l.fenlabSwitcherTitle(item.title)
                        : item.kind === 'matlab'
                          ? l.matlabSwitcherTitle(item.title)
                          : item.title}
                    </button>
                  ))}
                </div>
              ) : null}

              {activeLab.kind === 'phet' ? (
                <div className={styles.labViewport}>
                  <SimulationCard link={activeLab.link} online={navigator.onLine !== false} />
                </div>
              ) : activeLab.kind === 'fenlab' ? (
                <div className={styles.fenlabViewport}>
                  <FenLabFrame experiment={activeLab.experiment} />
                </div>
              ) : (
                <div className={styles.fenlabViewport}>
                  <MathLabFrame key={activeLab.id} lab={activeLab.lab} />
                </div>
              )}
            </div>
          ) : (
            <div className={styles.emptyPanel}>
              <span className={styles.emptyIconWrap} aria-hidden="true">
                <IconLab size={24} />
              </span>
              <h5 className={styles.emptyTitle}>{l.labEmptyTitle}</h5>
              <p className={styles.helperNote}>{l.labEmptyDesc}</p>
              <div className={styles.emptyActions}>
                <Link
                  className={styles.primaryBtn}
                  to={`/student/${encodeURIComponent(studentId)}/lab`}
                >
                  <span>{l.labOpenAll}</span>
                  <IconArrowRight size={15} />
                </Link>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => onTabChange('video')}
                >
                  {l.labGoVideo}
                </button>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => onTabChange('homework')}
                >
                  {l.labGoHomework}
                </button>
              </div>
              <div className={styles.quickJump}>
                <p className={styles.quickJumpLabel}>{l.labQuickJumpTitle}</p>
                <div className={styles.quickJumpRow}>
                  {LAB_OUTCOMES.map((target) => (
                    <button
                      key={target.id}
                      type="button"
                      className={styles.quickJumpChip}
                      onClick={() => onJumpToLab(target)}
                    >
                      <span>{target.id}</span>
                      <span className={styles.quickJumpName}>{target.shortTitle}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {tab === 'homework' ? (
        <div className={styles.tabPanel} role="tabpanel">
          {matchingPkg ? (
            <div className={styles.homeworkCard}>
              <div className={styles.homeworkTop}>
                <div>
                  <h4 className={styles.homeworkHeading}>{l.homeworkReadyTitle}</h4>
                  <p className={styles.helperNote}>{l.homeworkReadyDesc}</p>
                </div>
                <StatusBadge kind={matchingPkg.state} size="sm" />
              </div>
              <Link
                className={styles.primaryBtn}
                to={`/student/${encodeURIComponent(studentId)}/package/${encodeURIComponent(matchingPkg.package_id)}`}
              >
                <span>{matchingPkg.state === 'done' ? l.homeworkReview : l.homeworkStart}</span>
                <IconArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className={styles.infoPanel}>
              <h4 className={styles.emptyTitle}>{l.homeworkNoneTitle}</h4>
              <p className={styles.helperNote}>{l.homeworkNoneDesc}</p>
            </div>
          )}

          <div className={styles.panelSection}>
            <div className={styles.checklistHeader}>
              <div>
                <h4 className={styles.panelTitle}>{l.checklistTitle}</h4>
                <p className={styles.helperNote}>{l.checklistHint}</p>
              </div>
              <span className={styles.checklistCounter}>
                {l.checklistProgress(doneChecks, totalChecks)}
              </span>
            </div>
            <div className={styles.progressTrack} aria-hidden="true">
              <div
                className={styles.progressFill}
                style={{ width: `${totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0}%` }}
              />
            </div>
            <ul className={styles.checklist}>
              {outcome.components.map((comp, index) => {
                const isChecked = checkedSet.has(index);
                return (
                  <li key={comp}>
                    <label
                      className={`${styles.checkItem} ${isChecked ? styles.checkItemDone : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleCheck(index)}
                      />
                      <span className={styles.checkText}>{comp}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function parseTabParam(raw: string | null): TopicTab {
  return raw === 'lab' || raw === 'homework' ? raw : 'video';
}

export default function StudentLessons() {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const paramOutcome = findOutcome(searchParams.get('outcome'));
  const paramTab = parseTabParam(searchParams.get('tab'));

  const [subject, setSubject] = useState<Subject>(paramOutcome?.subject ?? 'MATH');
  const [selectedId, setSelectedId] = useState<string>(paramOutcome?.id ?? 'MAT.6.1.2');
  const [tab, setTab] = useState<TopicTab>(paramTab);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TopicFilter>('all');
  const [checklist, setChecklist] = useState<ChecklistMap>(() => loadChecklist(id));

  const { state } = useApi(() => getStudentPackages(id).catch(() => [] as StudentPackageCard[]), [
    id,
  ]);
  const packages = useMemo(
    () => (state.status === 'ready' ? state.data : []),
    [state],
  );

  const allSubjectOutcomes = useMemo(() => outcomesBySubject(subject), [subject]);
  const filteredOutcomes = useMemo(
    () =>
      allSubjectOutcomes.filter((item) => {
        if (!matchesQuery(item, query.trim())) return false;
        if (filter === 'lab') {
          return hasAnyLab(item.id);
        }
        if (filter === 'homework') {
          return packages.some((p) => p.outcome_id === item.id);
        }
        return true;
      }),
    [allSubjectOutcomes, query, filter, packages],
  );
  const groups = useMemo(() => groupByTheme(filteredOutcomes), [filteredOutcomes]);
  const activeOutcome =
    allSubjectOutcomes.find((o) => o.id === selectedId) ?? filteredOutcomes[0] ?? allSubjectOutcomes[0];

  const totalChecked = useMemo(
    () => Object.values(checklist).reduce((acc, arr) => acc + arr.length, 0),
    [checklist],
  );

  const handleSelectSubject = (next: Subject) => {
    setSubject(next);
    setQuery('');
    setFilter('all');
    setTab('video');
    const list = outcomesBySubject(next);
    const preferred =
      next === 'SCI'
        ? list.find((o) => o.id === 'FB.6.6.1') ?? list[0]
        : list.find((o) => o.id === 'MAT.6.1.2') ?? list[0];
    if (preferred) setSelectedId(preferred.id);
  };

  const handleToggleCheck = (outcomeId: string, index: number) => {
    setChecklist((prev) => {
      const current = new Set(prev[outcomeId] ?? []);
      if (current.has(index)) current.delete(index);
      else current.add(index);
      const next: ChecklistMap = { ...prev, [outcomeId]: [...current].sort((a, b) => a - b) };
      saveChecklist(id, next);
      return next;
    });
  };

  const handleJumpToLab = (target: CurriculumOutcome) => {
    setSubject(target.subject);
    setSelectedId(target.id);
    setQuery('');
    setFilter('all');
    setTab('lab');
  };

  const activePackage = activeOutcome
    ? packages.find((p) => p.outcome_id === activeOutcome.id)
    : undefined;

  return (
    <div className={styles.page}>
      {paramOutcome && activePackage ? (
        <div className={styles.catchupBanner} role="status">
          <span>
            <strong>{paramOutcome.id} · {paramOutcome.shortTitle}:</strong> {l.catchupBanner}
          </span>
          <Link
            className={styles.catchupBannerBtn}
            to={`/student/${encodeURIComponent(id)}/package/${encodeURIComponent(activePackage.package_id)}`}
          >
            <span>{l.catchupGoHomework}</span>
            <IconArrowRight size={14} />
          </Link>
        </div>
      ) : null}

      <header className={styles.header}>
        <div className={styles.headerTop}>
          <Link className={styles.backLink} to={`/student/${encodeURIComponent(id)}`}>
            <IconArrowLeft size={15} />
            <span>{l.backToCatchup}</span>
          </Link>
          <span className={styles.eyebrow}>{l.eyebrow}</span>
        </div>
        <div className={styles.headerBody}>
          <div className={styles.headerCopy}>
            <h1 className={styles.title}>{l.title}</h1>
            <p className={styles.lead}>{l.lead}</p>
          </div>
          <dl className={styles.statsRow}>
            <div className={styles.statItem}>
              <dt>{l.statCourses}</dt>
              <dd>{COURSES.filter((c) => c.active).length}</dd>
            </div>
            <div className={styles.statItem}>
              <dt>{l.statTopics}</dt>
              <dd>{OUTCOMES.length}</dd>
            </div>
            <div className={styles.statItem}>
              <dt>{l.statCompleted}</dt>
              <dd>{totalChecked}</dd>
            </div>
          </dl>
        </div>
        <div className={styles.fenlabBanner}>
          <div className={styles.fenlabBannerBody}>
            <span className={styles.fenlabBannerIcon} aria-hidden="true">
              <IconLab size={18} />
            </span>
            <div className={styles.fenlabBannerCopy}>
              <strong className={styles.fenlabBannerTitle}>{l.fenlabBannerTitle}</strong>
              <span className={styles.fenlabBannerDesc}>{l.fenlabBannerDesc}</span>
            </div>
          </div>
          <Link
            className={styles.fenlabBannerBtn}
            to={`/student/${encodeURIComponent(id)}/lab`}
          >
            <span>{l.fenlabBannerBtn}</span>
            <IconArrowRight size={15} />
          </Link>
        </div>
      </header>

      <section aria-label={l.subjectsLabel}>
        <div className={styles.courseGrid}>
          {COURSES.map((course) => {
            if (!course.active) {
              return (
                <div
                  key={course.key}
                  className={styles.courseCard}
                  data-subject={course.key}
                  data-disabled="true"
                >
                  <span className={styles.courseIcon} aria-hidden="true">
                    <CourseIcon id={course.key} />
                  </span>
                  <div className={styles.courseCopy}>
                    <span className={styles.courseName}>{course.label}</span>
                    <span className={styles.soonChip}>{l.comingSoon}</span>
                  </div>
                </div>
              );
            }
            const courseOutcomes = outcomesBySubject(course.key as Subject);
            const units = new Set(courseOutcomes.map((o) => o.theme)).size;
            const totalItems = courseOutcomes.reduce((acc, o) => acc + o.components.length, 0);
            const doneItems = courseOutcomes.reduce(
              (acc, o) => acc + (checklist[o.id]?.length ?? 0),
              0,
            );
            const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
            const isActive = course.key === subject;
            return (
              <button
                key={course.key}
                type="button"
                className={`${styles.courseCard} ${isActive ? styles.courseActive : ''}`}
                data-subject={course.key}
                aria-pressed={isActive}
                onClick={() => handleSelectSubject(course.key as Subject)}
              >
                <span className={styles.courseIcon} aria-hidden="true">
                  <CourseIcon id={course.key} />
                </span>
                <div className={styles.courseCopy}>
                  <span className={styles.courseName}>{course.label}</span>
                  <span className={styles.courseMeta}>
                    {l.unitTopicCount(units, courseOutcomes.length)}
                  </span>
                  <div className={styles.miniProgressTrack} aria-hidden="true">
                    <div className={styles.miniProgressFill} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className={styles.workspace}>
        <aside className={styles.topicRail} aria-label={l.topicsTitle(strings.subjects[subject])}>
          <div className={styles.railHeader}>
            <h2 className={styles.railTitle}>{l.topicsTitle(strings.subjects[subject])}</h2>
            <span className={styles.railCount}>{l.topicCount(filteredOutcomes.length)}</span>
          </div>

          <label className={styles.searchBox}>
            <IconSearch size={16} className={styles.searchIcon} />
            <span className="visually-hidden">{l.searchLabel}</span>
            <input
              type="search"
              value={query}
              placeholder={l.searchPlaceholder}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <div className={styles.filterRow} role="group" aria-label={l.topicsTitle(strings.subjects[subject])}>
            {(
              [
                ['all', l.filterAll],
                ['lab', l.filterLab],
                ['homework', l.filterHomework],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                className={`${styles.filterChip} ${filter === key ? styles.filterChipActive : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {groups.length === 0 ? (
            <div className={styles.noMatch}>
              <p>{l.noMatches}</p>
              <button
                type="button"
                className={styles.clearLink}
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
              >
                {l.clearFilters}
              </button>
            </div>
          ) : (
            groups.map(([theme, items]) => (
              <div key={theme} className={styles.themeGroup}>
                <p className={styles.themeHeading}>
                  <span>{theme}</span>
                  <span>{items.length}</span>
                </p>
                <ul className={styles.topicList}>
                  {items.map((item) => {
                    const links = linksForOutcome(item.id);
                    const hasPhet = links.some((x) => x.kind === 'simulation_embed');
                    const hasFenlab = fenlabForOutcome(item.id).length > 0;
                    const hasMatlab = matlabForOutcome(item.id).length > 0;
                    const hasVideo = links.some((x) => x.kind !== 'simulation_embed');
                    const hasHomework = packages.some((p) => p.outcome_id === item.id);
                    const selected = activeOutcome?.id === item.id;
                    const doneAll =
                      item.components.length > 0 &&
                      (checklist[item.id]?.length ?? 0) >= item.components.length;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`${styles.topicBtn} ${selected ? styles.topicSelected : ''}`}
                          data-subject={subject}
                          aria-pressed={selected}
                          onClick={() => {
                            setSelectedId(item.id);
                            setTab('video');
                          }}
                        >
                          <div className={styles.topicTop}>
                            <span className={styles.topicCodeWrap}>
                              <span
                                className={`${styles.topicDot} ${doneAll ? styles.topicDotDone : ''}`}
                                aria-hidden="true"
                              >
                                {doneAll ? <IconCheck size={10} /> : null}
                              </span>
                              <span className={styles.topicCode}>{item.id}</span>
                            </span>
                            {hasHomework ? <span className={styles.hwBadge}>{l.hasHomework}</span> : null}
                          </div>
                          <span className={styles.topicName}>{item.shortTitle}</span>
                          {hasVideo || hasPhet || hasFenlab || hasMatlab ? (
                            <div className={styles.topicIcons}>
                              {hasVideo ? (
                                <span className={styles.microTag} data-kind="video">
                                  <IconVideo size={11} />
                                  <span>{l.hasVideo}</span>
                                </span>
                              ) : null}
                              {hasPhet ? (
                                <span className={styles.microTag} data-kind="lab">
                                  <IconLab size={11} />
                                  <span>{l.hasLab}</span>
                                </span>
                              ) : null}
                              {hasFenlab ? (
                                <span className={styles.microTag} data-kind="fenlab">
                                  <IconLab size={11} />
                                  <span>{l.hasFenlab}</span>
                                </span>
                              ) : null}
                              {hasMatlab ? (
                                <span className={styles.microTag} data-kind="matlab">
                                  <IconLab size={11} />
                                  <span>{l.hasMatlab}</span>
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </aside>

        <div className={styles.detailCol}>
          {activeOutcome ? (
            <TopicDetail
              key={activeOutcome.id}
              outcome={activeOutcome}
              studentId={id}
              matchingPkg={packages.find((p) => p.outcome_id === activeOutcome.id)}
              tab={tab}
              onTabChange={setTab}
              checkedIndices={checklist[activeOutcome.id] ?? []}
              onToggleCheck={(index) => handleToggleCheck(activeOutcome.id, index)}
              onJumpToLab={handleJumpToLab}
            />
          ) : (
            <p className={styles.helperNote}>{l.selectPrompt}</p>
          )}
        </div>
      </div>
    </div>
  );
}

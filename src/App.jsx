import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import HeroArtwork from './HeroArtwork.jsx';
import Portfolio from './Portfolio.jsx';
import PythonAssistant from './PythonAssistant.jsx';
import { lessons } from './data.js';

const THEME_KEY = 'growthPoint:theme';
const LESSONS_KEY = 'growthPoint:completedLessonIds';

function readStoredTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function readCompletedLessons() {
  try {
    const value = JSON.parse(localStorage.getItem(LESSONS_KEY) || '[]');
    const ids = Array.isArray(value)
      ? value
      : Array.isArray(value?.completedLessonIds)
        ? value.completedLessonIds
        : Array.isArray(value?.completedIds)
          ? value.completedIds
          : [];
    const validIds = new Set(ids.filter((id) => typeof id === 'string'));
    return lessons.filter((lesson) => validIds.has(lesson.id)).map((lesson) => lesson.id);
  } catch {
    return [];
  }
}

function Icon({ name, size = 18 }) {
  const paths = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5 8.6 8.6 0 1 0 20.5 14.3Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
    close: <><path d="m18 6-12 12" /><path d="m6 6 12 12" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function DialogFrame({ isOpen, contentKey, labelledBy, className = '', onRequestClose, children }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = requestAnimationFrame(() => {
      dialogRef.current?.querySelector('[data-dialog-autofocus]')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, contentKey]);

  function handleCancel(event) {
    event.preventDefault();
    onRequestClose();
  }

  function handleBackdrop(event) {
    if (event.target === dialogRef.current) onRequestClose();
  }

  function handleTabKey(event) {
    if (event.key !== 'Tab') return;
    const dialog = dialogRef.current;
    const items = [...dialog.querySelectorAll('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])')];
    if (!items.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog
      className={`dialog${className ? ` ${className}` : ''}`}
      ref={dialogRef}
      id={className.includes('portfolio') ? 'portfolio-dialog' : undefined}
      aria-labelledby={labelledBy}
      onCancel={handleCancel}
      onClick={handleBackdrop}
      onKeyDown={handleTabKey}
    >
      {children}
    </dialog>
  );
}

function LessonContent({ lesson, hasNextLesson, onComplete, onNext, onClose }) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [result, setResult] = useState(null);

  function checkAnswer() {
    if (selectedIndex === null) return;
    if (selectedIndex !== lesson.correctIndex) {
      setResult('wrong');
      return;
    }
    setResult('correct');
    onComplete(lesson.id);
  }

  return (
    <div className="lesson-dialog-content">
      <div className="dialog-topline">
        <span className="eyebrow">Урок {lesson.number} <span className="eyebrow-divider">/</span> {lesson.duration}</span>
        <button className="icon-button dialog-close" data-dialog-autofocus type="button" onClick={onClose} aria-label="Закрыть окно">
          <Icon name="close" />
        </button>
      </div>
      <div className="lesson-title-row">
        <span className="lesson-title-mark">{lesson.number}</span>
        <h2 id="lesson-dialog-title">{lesson.title}</h2>
      </div>
      <p className="lesson-intro">{lesson.intro}</p>

      <div className="code-panel">
        <div className="code-topline"><span className="code-dots"><i /><i /><i /></span><span>main.py</span><span className="code-python">PY</span></div>
        <pre><code>{lesson.code}</code></pre>
      </div>

      <fieldset className="question-block">
        <legend>{lesson.question}</legend>
        <div className="answer-list">
          {lesson.options.map((option, index) => {
            const isSelected = selectedIndex === index;
            return (
              <button
                className={`answer-option${isSelected ? ' is-selected' : ''}`}
                key={option}
                type="button"
                aria-pressed={isSelected}
                disabled={result === 'correct'}
                onClick={() => { setSelectedIndex(index); setResult(null); }}
              >
                <span className="answer-marker">{String.fromCharCode(65 + index)}</span>
                <span>{option}</span>
                {isSelected && <span className="answer-selected-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </fieldset>

      {result === 'wrong' && (
        <div className="answer-feedback is-wrong" role="status">
          <span className="feedback-icon">↗</span><span><strong>Почти!</strong> {lesson.hint}</span>
        </div>
      )}
      {result === 'correct' && (
        <div className="answer-feedback is-correct" role="status">
          <span className="feedback-icon"><Icon name="check" size={16} /></span>
          <span><strong>Верно!</strong> {lesson.explanation}</span>
        </div>
      )}

      {result === 'correct' ? (
        <div className="dialog-actions">
          <button className="button button-primary" type="button" onClick={onNext}>
            {hasNextLesson ? 'Следующий шаг' : 'В кабинет'} <Icon name="arrow" />
          </button>
          {hasNextLesson && <button className="button button-quiet" type="button" onClick={onClose}>Вернуться в кабинет</button>}
        </div>
      ) : (
        <div className="dialog-actions">
          <button className="button button-primary" type="button" disabled={selectedIndex === null} onClick={checkAnswer}>
            Проверить <Icon name="arrow" />
          </button>
          <button className="button button-quiet" type="button" onClick={onClose}>В кабинет</button>
        </div>
      )}
    </div>
  );
}

function lessonStatus(index, complete, nextId) {
  if (complete) return 'Пройдено. Повторить урок';
  if (lessons[index].id === nextId) return index === 0 ? 'Начать урок' : 'Продолжить обучение';
  return 'Начать урок';
}

function completedLessonsLabel(count) {
  if (count === lessons.length) return 'Пройдены все 3 урока';
  if (count === 1) return 'Пройден 1 из 3 уроков';
  return `Пройдено ${count} из 3 уроков`;
}

export default function App() {
  const [theme, setTheme] = useState(readStoredTheme);
  const [completedIds, setCompletedIds] = useState(readCompletedLessons);
  const [activeDialog, setActiveDialog] = useState(null);
  const openerRef = useRef(null);
  const scrollPositionRef = useRef(0);
  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const completedCount = completedIds.length;
  const progressPercent = Math.round((completedCount / lessons.length) * 100);
  const nextLesson = lessons.find((lesson) => !completedSet.has(lesson.id));
  const mainTarget = nextLesson || lessons[0];
  const mainLabel = completedCount === 0 ? 'Начать обучение' : completedCount === lessons.length ? 'Повторить уроки' : 'Продолжить обучение';
  const currentLesson = activeDialog?.type === 'lesson' ? lessons.find((lesson) => lesson.id === activeDialog.lessonId) : null;
  const followingLesson = currentLesson ? lessons.find((lesson) => !completedSet.has(lesson.id)) : null;
  const dialogTitleId = activeDialog?.type === 'candidate' ? 'portfolio-title' : 'lesson-dialog-title';
  const dialogContentKey = activeDialog?.type === 'candidate' ? 'candidate' : activeDialog?.lessonId;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* Local mode remains usable without storage. */ }
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem(LESSONS_KEY, JSON.stringify(completedIds)); } catch { /* Progress remains available for this visit. */ }
  }, [completedIds]);

  function openDialog(nextDialog, opener) {
    openerRef.current = opener || document.activeElement;
    scrollPositionRef.current = window.scrollY;
    setActiveDialog(nextDialog);
  }

  function closeDialog() {
    const restoreScroll = activeDialog?.type === 'candidate';
    setActiveDialog(null);
    window.setTimeout(() => {
      if (restoreScroll) window.scrollTo({ top: scrollPositionRef.current, behavior: 'auto' });
      openerRef.current?.focus?.();
    }, 0);
  }

  function markCompleted(id) {
    setCompletedIds((previous) => (previous.includes(id) ? previous : [...previous, id]));
  }

  function openLessonFromButton(id, event) {
    openDialog({ type: 'lesson', lessonId: id }, event.currentTarget);
  }

  function goToNextLesson() {
    if (followingLesson) {
      setActiveDialog({ type: 'lesson', lessonId: followingLesson.id });
    } else {
      closeDialog();
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header page-wrap">
        <a className="brand" href="#top" aria-label="Growth Point — на главную">
          <span className="brand-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-word">Growth Point<span className="brand-period">.</span></span>
        </a>
        <div className="header-actions">
          <span className="header-caption">ЛИЧНЫЙ КАБИНЕТ</span>
          <button className="header-link" type="button" aria-haspopup="dialog" aria-controls="portfolio-dialog" onClick={(event) => openDialog({ type: 'candidate' }, event.currentTarget)}>
            Почему со мной стоит работать? <Icon name="arrow" size={16} />
          </button>
          <button
            className="theme-toggle"
            type="button"
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            aria-pressed={theme === 'light'}
            onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
            <span>{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</span>
          </button>
        </div>
      </header>

      <main id="top" className="page-wrap">
        <section className="hero-section" aria-labelledby="hero-title">
          <HeroArtwork theme={theme} />
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow"><span className="eyebrow-dot" /> PYTHON ДЛЯ НАЧИНАЮЩИХ <span className="eyebrow-divider">/</span> 14–20 ЛЕТ</div>
            <h1 id="hero-title">Твоя точка<br /><span>роста</span></h1>
            <p className="hero-description">Короткие уроки, понятные примеры и первый шаг в Python — в своём темпе.</p>
            <button className="button button-primary hero-cta" type="button" onClick={(event) => openLessonFromButton(mainTarget.id, event)}>
              {mainLabel} <Icon name="arrow" size={19} />
            </button>
            <div className="hero-meta"><span className="meta-spark"><Icon name="spark" size={15} /></span> 3 урока <i /> около 6 минут</div>
          </div>
          <div className="hero-progress" aria-label={`Прогресс: ${completedCount} из 3 уроков, ${progressPercent}%`} aria-live="polite">
            <span className="progress-label">ТВОЙ ПРОГРЕСС</span>
            <span className="progress-number" key={completedCount}>{completedCount}<small> / {lessons.length}</small></span>
            <span className="progress-completion">{progressPercent}% пройдено</span>
            <span className="progress-mini-track" role="progressbar" aria-label="Общий прогресс уроков" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progressPercent}><i style={{ width: `${progressPercent}%` }} /></span>
          </div>
          <div className="hero-orbit" aria-hidden="true"><span>01</span><span>02</span><span>03</span></div>
        </section>

        <section className="route-section" aria-labelledby="route-title">
          <div className="section-heading">
            <div><span className="eyebrow section-eyebrow">ТВОЙ МАРШРУТ</span><h2 id="route-title">Три шага в Python<span className="heading-period">.</span></h2></div>
            <div className={`section-counter${completedCount === lessons.length ? ' is-complete' : ''}`} key={completedCount} aria-live="polite">
              <strong>{completedLessonsLabel(completedCount)}</strong>{' '}<span className="counter-divider" aria-hidden="true">·</span>{' '}<strong>{progressPercent}%</strong>
            </div>
          </div>
          <div className="route-progress" role="progressbar" aria-label="Прогресс маршрута по Python" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progressPercent}><span style={{ width: `${progressPercent}%` }} /></div>
          <div className="lesson-grid">
            {lessons.map((lesson, index) => {
              const complete = completedSet.has(lesson.id);
              const isNext = lesson.id === nextLesson?.id;
              const cardAction = complete ? 'Повторить' : isNext && completedCount > 0 ? 'Продолжить' : 'Начать';
              return (
                <button
                  className={`lesson-card lesson-card-${index + 1}${complete ? ' is-complete' : ''}${lesson.id === nextLesson?.id ? ' is-next' : ''}`}
                  type="button"
                  key={lesson.id}
                  onClick={(event) => openLessonFromButton(lesson.id, event)}
                  aria-label={`Открыть урок ${lesson.number}: ${lesson.title}. ${lessonStatus(index, complete, nextLesson?.id)}`}
                >
                  <span className="lesson-card-top"><span className="lesson-card-number">{lesson.number}<i /></span><span className={`lesson-state${complete ? ' state-complete' : ''}`}>{complete ? <><Icon name="check" size={14} /> Пройдено</> : isNext ? 'ТВОЙ ШАГ' : 'В ПЛАНЕ'}</span></span>
                  <span className="lesson-card-main"><span className="lesson-card-title">{lesson.title}</span><span className="lesson-card-description">{index === 0 ? 'Дай данным имя' : index === 1 ? 'Научи код выбирать' : 'Повтори действие'}</span></span>
                  <span className="lesson-card-bottom"><span>{lesson.duration}</span><span className="lesson-card-action">{cardAction}</span><span className="card-open-icon"><Icon name="arrow" size={18} /></span></span>
                </button>
              );
            })}
          </div>
          <p className="route-footnote"><span className="footnote-mark">↳</span> Ошибаться можно. Главное — попробовать ещё раз.</p>
        </section>
      </main>

      <footer className="site-footer page-wrap"><span>GROWTH POINT <i>·</i> PYTHON START</span><span>Один шаг за раз</span></footer>

      {!activeDialog && <PythonAssistant />}
      <DialogFrame
        isOpen={Boolean(activeDialog)}
        contentKey={dialogContentKey}
        labelledBy={dialogTitleId}
        className={activeDialog?.type === 'candidate' ? 'dialog-portfolio' : ''}
        onRequestClose={closeDialog}
      >
        {activeDialog?.type === 'lesson' && currentLesson && (
          <LessonContent
            key={currentLesson.id}
            lesson={currentLesson}
            hasNextLesson={Boolean(followingLesson)}
            onComplete={markCompleted}
            onNext={goToNextLesson}
            onClose={closeDialog}
          />
        )}
        {activeDialog?.type === 'candidate' && <Portfolio onClose={closeDialog} />}
        {activeDialog && <PythonAssistant lessonId={currentLesson?.id} />}
      </DialogFrame>
    </div>
  );
}

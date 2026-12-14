import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('./HeroArtwork.jsx', () => ({ default: () => <div aria-hidden="true" /> }));

import App from './App.jsx';

describe('Growth Point learning flow', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = 'dark';
  });

  afterEach(() => cleanup());

  it('opens the candidate story and restores focus after Escape', async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole('button', { name: /Почему со мной стоит работать/ });
    await user.click(trigger);
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Сергей Айриянц.' })).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Разделы портфолио' })).toBeVisible();
    expect(screen.getAllByText(/Kodland/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Visit Samarkand/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/GNext Music/).length).toBeGreaterThan(0);
    expect(document.querySelector('.dialog-portfolio')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Открыть резюме/ })).toHaveAttribute('href', '/docs/sergey-ayriyants-resume.pdf');
    expect(screen.getByText('Опубликовал growth point на Railway. По одной ссылке можно пройти три коротких урока Python, увидеть свой прогресс и задать вопрос AI-помощнику.')).toBeVisible();
    expect(screen.getByText('Моя конверсия из пробного занятия в покупку составляла 32–33% при плане 26%.')).toBeVisible();
    expect(screen.queryByText(/В предоставленных материалах не перечислены|Отдельный кейс-файл не предоставлен|Даты и работодатель в резюме не указаны/)).toBeNull();
    expect(screen.queryByRole('link', { name: /Открыть портфолио/ })).toBeNull();

    fireEvent(screen.getByRole('dialog'), new Event('cancel', { bubbles: false, cancelable: true }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('handles a wrong answer, correction, refresh, continuation, completion, and replay', async () => {
    const user = userEvent.setup();
    const app = render(<App />);
    expect(screen.getByRole('button', { name: 'Начать обучение' })).toBeVisible();
    expect(document.querySelector('.section-counter')).toHaveTextContent('Пройдено 0 из 3 уроков · 0%');
    expect(screen.getByRole('progressbar', { name: 'Общий прогресс уроков' })).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByRole('button', { name: /Открыть урок 01: Переменные.*Начать урок/ })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Начать обучение' }));
    expect(screen.getByRole('heading', { name: 'Переменные' })).toBeVisible();
    expect(document.querySelector('.code-panel code')).toHaveTextContent(/score = 5\s+score = score \+ 2\s+print\(score\)/);
    await user.click(screen.getByRole('button', { name: /5$/ }));
    await user.click(screen.getByRole('button', { name: /Проверить/ }));
    expect(screen.getByText(/Почти!/)).toBeVisible();
    expect(localStorage.getItem('growthPoint:completedLessonIds')).toBe('[]');

    await user.click(screen.getByRole('button', { name: /7$/ }));
    await user.click(screen.getByRole('button', { name: /Проверить/ }));
    expect(screen.getByText(/Верно!/)).toBeVisible();
    expect(localStorage.getItem('growthPoint:completedLessonIds')).toBe('["variables"]');
    await user.click(screen.getByRole('button', { name: 'Вернуться в кабинет' }));
    expect(screen.getByRole('button', { name: 'Продолжить обучение' })).toBeVisible();

    app.unmount();
    render(<App />);
    expect(document.querySelector('.section-counter')).toHaveTextContent('Пройден 1 из 3 уроков · 33%');
    expect(screen.getByRole('progressbar', { name: 'Общий прогресс уроков' })).toHaveAttribute('aria-valuenow', '33');
    await user.click(screen.getByRole('button', { name: 'Продолжить обучение' }));
    expect(screen.getByRole('heading', { name: 'Ветвления' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Попробуй ещё$/ }));
    await user.click(screen.getByRole('button', { name: /Проверить/ }));
    expect(screen.getByText(/Сравни 8 и 7/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Зачёт$/ }));
    await user.click(screen.getByRole('button', { name: /Проверить/ }));
    expect(screen.getByRole('button', { name: 'Следующий шаг' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Следующий шаг' }));
    expect(screen.getByRole('heading', { name: 'Циклы' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /3$/ }));
    await user.click(screen.getByRole('button', { name: /Проверить/ }));
    await user.click(screen.getByRole('button', { name: 'В кабинет' }));

    expect(document.querySelector('.section-counter')).toHaveTextContent('Пройдены все 3 урока · 100%');
    expect(screen.getByRole('progressbar', { name: 'Общий прогресс уроков' })).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByRole('button', { name: 'Повторить уроки' })).toBeVisible();
    expect(JSON.parse(localStorage.getItem('growthPoint:completedLessonIds'))).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: /Открыть урок 01: Переменные/ }));
    expect(screen.getByRole('heading', { name: 'Переменные' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /7$/ }));
    await user.click(screen.getByRole('button', { name: /Проверить/ }));
    expect(JSON.parse(localStorage.getItem('growthPoint:completedLessonIds'))).toHaveLength(3);
  });

  it('persists the theme selection', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Включить светлую тему' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('growthPoint:theme')).toBe('light');
  });

  it('shows the exact two-of-three progress and keeps malformed storage safe', async () => {
    const user = userEvent.setup();
    localStorage.setItem('growthPoint:completedLessonIds', JSON.stringify({ completedLessonIds: ['variables', 'branches', 'unknown'] }));
    render(<App />);
    expect(document.querySelector('.section-counter')).toHaveTextContent('Пройдено 2 из 3 уроков · 67%');
    expect(screen.getByRole('progressbar', { name: 'Общий прогресс уроков' })).toHaveAttribute('aria-valuenow', '67');
    expect(screen.getByRole('button', { name: /Открыть урок 03: Циклы.*Продолжить обучение/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /Открыть урок 01: Переменные.*Пройдено. Повторить урок/ })).toHaveTextContent('Пройдено');

    localStorage.setItem('growthPoint:completedLessonIds', '{broken');
    const fresh = render(<App />);
    expect(fresh.container.querySelector('.section-counter')).toHaveTextContent('Пройдено 0 из 3 уроков · 0%');
    expect(localStorage.getItem('growthPoint:completedLessonIds')).toBe('[]');
  });

  it('moves portfolio navigation and traps Tab focus inside the modal', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Почему со мной стоит работать/ }));
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView');
    const navLink = screen.getByRole('link', { name: 'Проекты' });
    await user.click(navLink);
    expect(scrollSpy).toHaveBeenCalled();
    scrollSpy.mockRestore();

    const modal = screen.getByRole('dialog');
    const focusables = [...modal.querySelectorAll('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])')];
    focusables.at(-1).focus();
    await user.keyboard('{Tab}');
    expect(focusables[0]).toHaveFocus();
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(focusables.at(-1)).toHaveFocus();
  });
});

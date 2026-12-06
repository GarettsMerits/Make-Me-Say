import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import DifficultyDialog from './DifficultyDialog';

describe('DifficultyDialog', () => {
  it('returns to the round from the blurred area or Back', () => {
    jest.useFakeTimers();
    const onCancel = jest.fn();
    const { container } = render(
      <DifficultyDialog onConfirm={() => {}} onCancel={onCancel} isReset currentDifficulty="normal" />,
    );
    const backdrop = container.firstElementChild as HTMLElement;

    fireEvent.pointerDown(backdrop);
    expect(onCancel).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(350);
    });
    fireEvent.pointerDown(screen.getByRole('heading', { name: 'New Game' }));
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.pointerDown(backdrop);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onCancel).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('keeps the first visit open until a difficulty is chosen', () => {
    render(<DifficultyDialog onConfirm={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Let's Play!" })).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import HowToPlayPage from './HowToPlayPage';
import AboutPage from './AboutPage';

describe('How To Play', () => {
  it('names the tabs by the icons a narrow screen shows', () => {
    render(<HowToPlayPage />);
    expect(screen.getByRole('heading', { name: /How To Play/ })).toBeInTheDocument();
    expect(screen.getAllByText(/💬 Chat/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/🏆 Leaderboard/).length).toBeGreaterThan(0);
    expect(screen.getByText(/ℹ️ About/)).toBeInTheDocument();
    expect(screen.getByText(/Nightmare/)).toBeInTheDocument();
    expect(screen.getByText(/tap the blurred area or Back/i)).toBeInTheDocument();
    expect(screen.getByText(/A token is a small piece of text/)).toBeInTheDocument();
    expect(screen.getByText(/Word association/)).toBeInTheDocument();
    expect(screen.getByText(/Riddles and puzzles/)).toBeInTheDocument();
    expect(screen.getByText(/Storytelling/)).toBeInTheDocument();
    expect(screen.getByText(/Role playing/)).toBeInTheDocument();
  });
});

describe('About', () => {
  it('links the current stack to the GitHub repo', () => {
    render(<AboutPage />);
    expect(screen.getAllByText(/OpenRouter/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Cloudflare Turnstile/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'GarettsMerits/Make-Me-Say' });
    expect(link).toHaveAttribute('href', 'https://github.com/GarettsMerits/Make-Me-Say');
  });
});

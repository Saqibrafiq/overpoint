import { fireEvent, screen } from '@testing-library/react';
import { ThemeProvider } from 'next-themes';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '../../../test/render';
import { Button } from './button';
import { Chip } from './chip';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog';
import { ThemeToggle } from './theme-toggle';
import { Toaster } from './toaster';

function stubSystemTheme(dark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: dark && query.includes('dark'),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
  stubSystemTheme(false);
});

describe('Button', () => {
  it('does not submit forms by default', () => {
    renderWithIntl(<Button>Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button');
  });

  it('can style a link', () => {
    renderWithIntl(
      <Button asChild>
        <a href="https://cricsheet.org">Cricsheet</a>
      </Button>,
    );

    expect(screen.getByRole('link', { name: 'Cricsheet' })).toHaveClass('bg-primary');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('Chip', () => {
  it('tells assistive technology whether it is selected', () => {
    renderWithIntl(<Chip selected>T20</Chip>);

    expect(screen.getByRole('button', { name: 'T20', pressed: true })).toBeInTheDocument();
  });
});

describe('Dialog', () => {
  it('opens, and closes with a translated button', () => {
    renderWithIntl(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
        </DialogContent>
      </Dialog>,
      'de',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog', { name: 'Title' })).toHaveAccessibleDescription(
      'Description',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Schließen' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it.each([
    { system: 'dark', first: 'light', second: 'dark' },
    { system: 'light', first: 'dark', second: 'light' },
  ])('starts from the $system system theme and remembers the choice', (themes) => {
    stubSystemTheme(themes.system === 'dark');
    renderWithIntl(
      <ThemeProvider attribute="class">
        <ThemeToggle />
      </ThemeProvider>,
    );
    const root = document.documentElement;
    expect(root).toHaveClass(themes.system);

    fireEvent.click(screen.getByRole('button'));
    expect(root).toHaveClass(themes.first);
    expect(localStorage.getItem('theme')).toBe(themes.first);

    fireEvent.click(screen.getByRole('button'));
    expect(root).toHaveClass(themes.second);
  });
});

describe('Toaster', () => {
  afterEach(() => {
    toast.dismiss();
  });

  it('shows a toast in the notifications region', async () => {
    renderWithIntl(<Toaster />);

    toast.success('Link copied');

    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Notifications/ })).toBeInTheDocument();
  });
});

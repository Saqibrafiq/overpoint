import { composeStories, type Meta, type StoryObj } from '@storybook/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '../../../test/render';
import { MotionProvider } from './motion/motion-provider';

// Stories run without Next.js, which Storybook itself stands in for.
vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  useRouter: () => ({}),
}));

type StoryModule = { default: Meta } & Record<string, StoryObj>;

const modules = import.meta.glob<StoryModule>('../../**/*.stories.tsx', { eager: true });

describe.each(Object.entries(modules))('%s', (_path, module) => {
  const stories = Object.entries(composeStories(module));

  it.each(stories)('%s renders without errors', (_name, Story) => {
    const errors = vi.spyOn(console, 'error');

    renderWithIntl(
      <MotionProvider>
        <Story />
      </MotionProvider>,
    );

    expect(document.body).not.toBeEmptyDOMElement();
    expect(errors).not.toHaveBeenCalled();
  });
});

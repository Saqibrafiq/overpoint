import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { toast } from 'sonner';
import { Button } from './button';
import { Toaster } from './toaster';

const meta = {
  component: Toaster,
  render: () => (
    <div className="flex gap-3">
      <Button
        variant="secondary"
        onClick={() => toast.success('Link copied', { description: 'It opens the match at 17.3.' })}
      >
        Success
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.error('What-if didn’t finish', {
            description: 'Your change is kept.',
            action: { label: 'Try again', onClick: () => undefined },
          })
        }
      >
        Error
      </Button>
      <Toaster />
    </div>
  ),
} satisfies Meta<typeof Toaster>;
export default meta;

export const Toasts: StoryObj<typeof meta> = {};

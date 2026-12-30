import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

const meta = {
  title: 'shared/ui/site',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Header: Story = { render: () => <SiteHeader /> };
export const Footer: Story = { render: () => <SiteFooter /> };

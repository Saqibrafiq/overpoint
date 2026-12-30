import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { ActionResult } from '@/shared/lib/action-result';
import { AccountDetails } from './account-details';
import { ConfirmSignIn } from './confirm-sign-in';
import { SignInForm } from './sign-in-form';

const succeed = () => Promise.resolve<ActionResult>({ ok: true, data: undefined });

const meta = {
  title: 'features/auth',
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const SignIn: Story = { render: () => <SignInForm requestLink={succeed} /> };
export const Confirm: Story = {
  render: () => <ConfirmSignIn confirmLink={succeed} returnPath="/en" />,
};
export const Account: Story = {
  render: () => (
    <AccountDetails email="sam@example.com" signOut={succeed} deleteAccount={succeed} />
  ),
};

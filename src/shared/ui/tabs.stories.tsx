import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';

const meta = { component: Tabs } satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Segmented: Story = {
  render: () => (
    <Tabs defaultValue="batting">
      <TabsList aria-label="Scorecard">
        <TabsTrigger value="batting">Batting</TabsTrigger>
        <TabsTrigger value="bowling">Bowling</TabsTrigger>
        <TabsTrigger value="partnerships">Partnerships</TabsTrigger>
      </TabsList>
      <TabsContent value="batting">Batting figures</TabsContent>
      <TabsContent value="bowling">Bowling figures</TabsContent>
      <TabsContent value="partnerships">Partnership figures</TabsContent>
    </Tabs>
  ),
};

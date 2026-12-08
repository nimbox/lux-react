import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button';
import { ScrollingList } from './ScrollingList';


const meta = {
    component: ScrollingList,
    parameters: {
        layout: 'centered'
    },
    tags: ['autodocs']
} satisfies Meta<typeof ScrollingList>;

export default meta;

type Story = StoryObj<typeof meta>;

const PAGE = 20;
const OLDEST = -60;

function Row({ number }: { number: number }) {
    return <div className="rounded-surface border border-control-border bg-control-bg px-3 py-2">Row {number}</div>;
}

// Stories

export const Default: Story = {
    render: () => {

        const [first, setFirst] = useState(1);
        const [last, setLast] = useState(PAGE);

        const rows = Array.from({ length: last - first + 1 }, (_, index) => first + index);

        return (
            <div className="flex w-80 flex-col gap-3">

                <div className="h-96 border border-control-border">
                    <ScrollingList
                        className="px-2"
                        onReachTop={() => setFirst(current => Math.max(OLDEST, current - PAGE))}
                    >
                        {rows.map(number => <Row key={number} number={number} />)}
                    </ScrollingList>
                </div>

                <div className="flex items-center justify-between">
                    <Button onClick={() => setLast(current => current + 1)}>Add a row</Button>
                    <span className="text-sm">Rows {first} to {last}</span>
                </div>

            </div>
        );

    }
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Input } from '../../components/inputs/Input';
import { cn } from '../../components/utilities/cn';
import { ViewportProvider } from '../../hooks/ViewportProvider';
import { Header, Helium, Main, Navigator, Panel } from '../helium/Helium';
import { Explorer } from './Explorer';


// Definition

const meta: Meta = {
    title: 'Explorer',
    parameters: { layout: 'fullscreen' }
};

export default meta;
type Story = StoryObj;

// Parts

const people = [...Array(40)].map((_, index) => ({ id: index + 1, name: `Person ${index + 1}` }));

/** The application would read `selectedId` from the route; a story has none. */
function People({ persistenceKey }: { persistenceKey: string }) {

    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [search, setSearch] = useState<string>('');

    const selected = people.find((person) => person.id === selectedId);
    const found = people.filter((person) => person.name.toLowerCase().includes(search.toLowerCase()));

    return (
        <Explorer selected={selected != null} onBack={() => { setSelectedId(null); }}>

            <Explorer.List resizable persistenceKey={persistenceKey} scroll={false}>
                <div className="flex-none p-3 border-b border-content-border">
                    <Input type="search" placeholder="Search" aria-label="Search people" value={search} onChange={(event) => { setSearch(event.target.value); }} />
                </div>
                <div className="grow min-h-0 overflow-y-auto">
                    {found.map((person) => (
                        <button
                            key={person.id}
                            type="button"
                            aria-current={person.id === selectedId ? 'true' : undefined}
                            onClick={() => { setSelectedId(person.id); }}
                            className={cn('block w-full px-3 py-2 text-left cursor-pointer', person.id === selectedId ? 'bg-primary-100' : 'hover:bg-neutral-100')}
                        >
                            {person.name}
                        </button>
                    ))}
                </div>
            </Explorer.List>

            <Explorer.Detail key={selectedId} backLabel="People" className="bg-content-fg">
                {selected
                    ? (
                        <div className="px-6 py-4">
                            <h1 className="text-2xl font-semibold tracking-tighter">{selected.name}</h1>
                            {[...Array(60)].map((_, index) => <div key={index}>Line {index + 1} about {selected.name}</div>)}
                        </div>
                    )
                    : <div className="h-full flex items-center justify-center text-label">Choose a person</div>
                }
            </Explorer.Detail>

        </Explorer>
    );

}

// Stories

/** On its own. Narrow the window under 640px to see one pane at a time. */
export const Primary: Story = {
    render: () => (
        <div className="h-dvh bg-content-bg text-content">
            <People persistenceKey="explorer-story/list-width" />
        </div>
    )
};

/** Inside the content of a `Helium`, beside a side panel. */
export const InsideHelium: Story = {
    render: () => (
        <ViewportProvider>
            <Helium>

                <Header className="flex flex-row justify-center items-center">
                    <div>Header</div>
                </Header>

                <Navigator>
                    <Navigator.Content className="p-3">
                        <Panel className="-mx-3">
                            <Panel.Group>Menu</Panel.Group>
                            <Panel.Item active={true}>People</Panel.Item>
                            <Panel.Item active={false}>Documents</Panel.Item>
                            <Panel.Item active={false}>Tasks</Panel.Item>
                        </Panel>
                    </Navigator.Content>
                </Navigator>

                <Main>
                    <Main.Content scroll={false}>
                        <People persistenceKey="explorer-story/helium-list-width" />
                    </Main.Content>
                    <Main.Side resizable persistenceKey="explorer-story/side-width" className="px-3 py-2">
                        {[...Array(60)].map((_, index) => <div key={index}>side</div>)}
                    </Main.Side>
                </Main>

            </Helium>
        </ViewportProvider>
    )
};

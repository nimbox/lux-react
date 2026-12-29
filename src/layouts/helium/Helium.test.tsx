import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ViewportProvider } from '../../hooks/ViewportProvider';
import { PersistentState } from '../../persistent/PersistentState';
import { Header, Helium, Main, type MainSideProps } from './Helium';
import { type ContextProps, useHelium } from './HeliumContext';

const KEY = 'test/side';
const originalWidth = window.innerWidth;

function renderAt(windowWidth: number, side: MainSideProps = {}) {
    window.innerWidth = windowWidth;
    const { getByRole, container } = render(
        <ViewportProvider>
            <Helium>
                <Header />
                <Main>
                    <Main.Content>content</Main.Content>
                    <Main.Side resizable minimumWidth={300} maximumWidth={640} persistenceKey={KEY} {...side}>side</Main.Side>
                </Main>
            </Helium>
        </ViewportProvider>
    );
    return { main: getByRole('main'), handle: getByRole('separator'), toggle: container.querySelector('header')!.firstElementChild! };
}

/** What `Main` keeps free for the panel, after the content. */
const room = (main: HTMLElement) => main.lastElementChild as HTMLElement;

describe('Main.Side', () => {

    // The navigator is 14rem, 196px of them at this size.
    beforeEach(() => { document.documentElement.style.fontSize = '14px'; });

    afterEach(() => {
        cleanup();
        window.innerWidth = originalWidth;
        document.documentElement.style.fontSize = '';
        PersistentState.getInstance().set(KEY, null);
    });

    it('leaves the content 400px, and keeps the width that was chosen', () => {
        PersistentState.getInstance().set(KEY, 640);
        const { main, handle } = renderAt(1024);
        expect(room(main).style.maxWidth).toBe('calc(100% - 400px)');
        expect(handle.parentElement!.style.maxWidth).toBe('calc(100% - 14rem - 400px)');
        expect(handle).toHaveAttribute('aria-valuenow', '428');
        expect(handle).toHaveAttribute('aria-valuemax', '428');
        expect(PersistentState.getInstance().get(KEY, 0)).toBe(640);
    });

    it('takes the width that was chosen when there is room', () => {
        PersistentState.getInstance().set(KEY, 640);
        const { main, handle } = renderAt(1440);
        expect(room(main).style.width).toBe('640px');
        expect(handle.parentElement!.style.width).toBe('640px');
        expect(handle).toHaveAttribute('aria-valuenow', '640');
        expect(handle).toHaveAttribute('aria-valuemax', '640');
    });

    it('stops the edge at the limit', () => {
        const { handle } = renderAt(1024);
        fireEvent.pointerDown(handle, { clientX: 700 });
        fireEvent.pointerMove(handle, { clientX: 100 });
        expect(handle).toHaveAttribute('aria-valuenow', '428');
        expect(PersistentState.getInstance().get(KEY, 0)).toBe(428);
    });

    it('does not lose the chosen width by pushing against the limit', () => {
        PersistentState.getInstance().set(KEY, 640);
        const { handle } = renderAt(1024);
        fireEvent.keyDown(handle, { key: 'End' });
        expect(PersistentState.getInstance().get(KEY, 0)).toBe(640);
    });

    it('has the room of the navigator when it is closed', () => {
        PersistentState.getInstance().set(KEY, 640);
        const { handle, toggle } = renderAt(1024);
        fireEvent.click(toggle);
        expect(handle).toHaveAttribute('aria-valuenow', '624');
        expect(handle.parentElement!.style.maxWidth).toBe('calc(100% - 0rem - 400px)');
    });

    it('gives way to the content over its own minimum', () => {
        const { handle } = renderAt(1024, { minimumWidth: 500 });
        expect(handle).toHaveAttribute('aria-valuenow', '320');
        fireEvent.keyDown(handle, { key: 'End' });
        expect(handle).toHaveAttribute('aria-valuenow', '428');
        expect(handle).toHaveAttribute('aria-valuemin', '428');
    });

});

describe('useHelium', () => {

    afterEach(() => {
        cleanup();
        window.innerWidth = originalWidth;
    });

    /** What the hook returned on each render, the last one at the end. */
    let seen: ContextProps[];
    beforeEach(() => { seen = []; });

    const last = () => seen[seen.length - 1];

    /** An application's menu, which closes its drawer when the location it is given changes. */
    function Menu({ location }: { location?: string }) {
        const helium = useHelium();
        const { isNavigatorCompact, setShowNavigator } = helium;
        useEffect(() => { seen.push(helium); });
        useEffect(() => {
            if (location != null && isNavigatorCompact) { setShowNavigator(false); }
        }, [location, isNavigatorCompact, setShowNavigator]);
        return null;
    }

    const application = (location?: string) => (
        <ViewportProvider wait={0}>
            <Helium>
                <Header />
                <Menu location={location} />
            </Helium>
        </ViewportProvider>
    );

    function renderAt(windowWidth: number, location?: string) {
        window.innerWidth = windowWidth;
        const { container, rerender } = render(application(location));
        return {
            toggle: () => fireEvent.click(container.querySelector('header')!.firstElementChild!),
            go: (location: string) => rerender(application(location))
        };
    }

    async function resizeTo(windowWidth: number, isNavigatorCompact: boolean) {
        window.innerWidth = windowWidth;
        fireEvent(window, new Event('resize'));
        await waitFor(() => expect(last().isNavigatorCompact).toBe(isNavigatorCompact));
    }

    it('returns the same functions after the menu opens', () => {
        const { toggle } = renderAt(900, '/one');
        const before = last();
        toggle();
        expect(last().showNavigator).toBe(true);
        expect(last().setShowNavigator).toBe(before.setShowNavigator);
        expect(last().setShowMainSide).toBe(before.setShowMainSide);
        expect(last().setMainSideWidth).toBe(before.setMainSideWidth);
        expect(last().registerMainSide).toBe(before.registerMainSide);
    });

    it('lets an effect close the drawer when the location changes, and only then', () => {
        const { toggle, go } = renderAt(900, '/one');
        toggle();
        expect(last().showNavigator).toBe(true);
        go('/two');
        expect(last().showNavigator).toBe(false);
    });

    it('starts with the drawer closed each time the window narrows', async () => {
        const { toggle } = renderAt(900);
        toggle();
        expect(last().showNavigator).toBe(true);
        await resizeTo(1440, false);
        expect(last().showNavigator).toBe(true);
        await resizeTo(900, true);
        expect(last().showNavigator).toBe(false);
    });

    it('keeps the docked menu as it was left across a narrow window', async () => {
        const { toggle } = renderAt(1440, '/one');
        await resizeTo(900, true);
        expect(last().showNavigator).toBe(false);
        await resizeTo(1440, false);
        expect(last().showNavigator).toBe(true);

        toggle();
        await resizeTo(900, true);
        await resizeTo(1440, false);
        expect(last().showNavigator).toBe(false);
    });

});

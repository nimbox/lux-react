import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollingList } from './ScrollingList';


// jsdom lays nothing out, so a resize is played by hand: the observer keeps
// what it was asked to watch, and the test fires it.
let observed: Element[] = [];
let fire: () => void = () => { };

class RecordingResizeObserver {

    constructor(callback: () => void) {
        fire = callback;
    }

    observe(element: Element) {
        observed.push(element);
    }

    unobserve() { }

    disconnect() { }

}

// The list's scroll box and its content, with a height of 1000 scrolled inside a box of 400.
function listOf(container: HTMLElement) {
    const scroll = container.firstElementChild as HTMLElement;
    const content = scroll.firstElementChild as HTMLElement;
    Object.defineProperty(scroll, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(scroll, 'clientHeight', { configurable: true, value: 400 });
    return { scroll, content };
}


describe('ScrollingList', () => {

    beforeEach(() => {
        observed = [];
        vi.stubGlobal('ResizeObserver', RecordingResizeObserver);
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
    });

    it('watches its own box as well as its content', () => {
        const { container } = render(<ScrollingList><div>one</div></ScrollingList>);
        const { scroll, content } = listOf(container);
        expect(observed).toContain(scroll);
        expect(observed).toContain(content);
    });

    it('goes back to the bottom on a resize while the reader is there', () => {
        const { container } = render(<ScrollingList><div>one</div></ScrollingList>);
        const { scroll } = listOf(container);
        scroll.scrollTop = 540;
        act(() => fire());
        expect(scroll.scrollTop).toBe(1000);
    });

    it('leaves a reader who scrolled up where they are', () => {
        const { container } = render(<ScrollingList><div>one</div></ScrollingList>);
        const { scroll } = listOf(container);
        scroll.scrollTop = 100;
        act(() => { scroll.dispatchEvent(new Event('scroll')); });
        act(() => fire());
        expect(scroll.scrollTop).toBe(100);
    });

});

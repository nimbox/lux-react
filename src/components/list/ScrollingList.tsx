import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { cn } from '../utilities/cn';


// Constants

const NEAR_TOP_PX = 200;
const NEAR_BOTTOM_PX = 80;

// ScrollingList

export interface ScrollingListProps {

    /**
     * Called when the reader arrives at the top of the list, which for a
     * newest-at-the-bottom list is the oldest end: the cue to load older rows.
     *
     * Fires on entering the zone rather than on every scroll event, and again
     * after the content changes while still inside it, so a page too short to
     * push the reader past the threshold does not strand the list. That re-fire
     * is why the caller, not this component, owns the two questions that stop it:
     * whether a load is already in flight, and whether any older rows remain.
     */
    onReachTop?: () => void;

    className?: string;
    children?: React.ReactNode;

}

/**
 * A list that grows at its bottom and is read from there. It fills its parent
 * and scrolls inside it.
 *
 * @remarks
 * Its contract:
 *
 * - it opens at the bottom, its newest row in sight;
 * - it stays at the bottom only while the reader is already near it: a reader
 *   who scrolled up is never pulled back down;
 * - it goes back to the bottom when its content grows with no render of its
 *   own, as when an image decodes, a font loads or media metadata arrives;
 * - it goes back to the bottom when its own box changes size, as when a header
 *   arrives above it or a field grows below it, which moves the bottom without
 *   touching the content.
 *
 * A list of other rows is another list: key it (`key={id}`) so it mounts again
 * and opens at its bottom.
 */
export function ScrollingList({ className, children, onReachTop }: ScrollingListProps) {

    const scrollRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    // Are we currently pinned to the bottom? Starts true so a fresh list opens at
    // its newest row; the user's own scrolling flips it.
    const pinnedRef = useRef(true);

    // Held in a ref so `reportTop` stays stable: a caller passing a fresh
    // closure each render must not turn the content effect below into a
    // per-render fire.

    const onReachTopRef = useRef(onReachTop);
    useEffect(() => {
        onReachTopRef.current = onReachTop;
    }, [onReachTop]);

    // Whether we were already in the top zone, so entering it fires once.
    const atTopRef = useRef(false);

    const scrollToBottom = useCallback(() => {
        const element = scrollRef.current;
        if (element) {
            element.scrollTop = element.scrollHeight;
        }
    }, []);

    const reportTop = useCallback(() => {

        const element = scrollRef.current;
        if (!element) {
            return;
        }

        const atTop = element.scrollTop <= NEAR_TOP_PX;
        if (atTop && !atTopRef.current) {
            onReachTopRef.current?.();
        }
        atTopRef.current = atTop;

    }, []);

    // The user's scroll decides whether we keep the pin.

    const handleScroll = useCallback(() => {
        const element = scrollRef.current;
        if (element) {
            pinnedRef.current = element.scrollHeight - element.scrollTop - element.clientHeight <= NEAR_BOTTOM_PX;
        }
        reportTop();
    }, [reportTop]);

    // Render-driven content change (a row added or removed): keep the pin if we
    // had it. Runs before paint so there is no visible jump.

    useLayoutEffect(() => {

        if (pinnedRef.current) {
            scrollToBottom();
        }

        // Content changed, so the reader's position relative to the top has
        // too. Re-arm before asking, so older rows that arrived without moving
        // them out of the zone still leads to the next page.

        atTopRef.current = false;
        reportTop();

    }, [children, scrollToBottom, reportTop]);

    // Layout change WITHOUT a render of this list — an image decoding, a
    // webfont, late media metadata, which grow the content; a header or a
    // field beside the list changing height, which resizes the list's own
    // box. The effect above never fires for these, so observe both boxes
    // directly and re-pin while the user is at the bottom. A resize of the
    // list's box fires no scroll event, so the pin still says where the reader
    // was before it.

    useEffect(() => {
        const scroll = scrollRef.current;
        const content = contentRef.current;
        if (!scroll || !content) {
            return;
        }
        const observer = new ResizeObserver(() => {
            if (pinnedRef.current) {
                scrollToBottom();
            }
        });
        observer.observe(scroll);
        observer.observe(content);
        return () => observer.disconnect();
    }, [scrollToBottom]);

    // Render

    return (
        <div
            ref={scrollRef}
            onScroll={handleScroll}
            className={cn('w-full h-full overflow-y-auto', className)}
        >
            <div ref={contentRef} className="w-full min-h-full py-2 flex flex-col justify-end gap-1">
                {children}
            </div>
        </div>
    );

}

import { useState } from 'react';
import { PersistentState } from '../../persistent/PersistentState';


export interface ResizableWidthOptions {

    /** Width to start on, in pixels, and to go back to. */
    defaultWidth: number;

    minimumWidth: number;
    maximumWidth: number;

    /** A width stored under this key wins over the default one. */
    persistenceKey?: string;

}

/**
 * The width of a pane whose edge can be dragged, kept between its limits and
 * stored under a key when it has one.
 */
export function useResizableWidth(options: ResizableWidthOptions) {

    const { defaultWidth, minimumWidth, maximumWidth, persistenceKey } = options;

    const clamp = (value: number) => Math.min(maximumWidth, Math.max(minimumWidth, value));

    const [width, setWidth] = useState<number>(() => {
        if (persistenceKey == null) { return defaultWidth; }
        // The key may hold what another component stored, such as a list of sizes.
        const stored = PersistentState.getInstance().get<unknown>(persistenceKey, defaultWidth);
        return typeof stored === 'number' ? clamp(stored) : defaultWidth;
    });

    const resize = (value: number) => {
        const next = clamp(value);
        setWidth(next);
        if (persistenceKey != null) {
            PersistentState.getInstance().set(persistenceKey, next);
        }
    };

    return { width, resize, reset: () => resize(defaultWidth) };

}

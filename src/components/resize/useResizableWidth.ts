import { useState } from 'react';
import { PersistentState } from '../../persistent/PersistentState';


export interface ResizableWidthOptions {

    /** Width to start on, in pixels, and to go back to. */
    defaultWidth: number;

    minimumWidth: number;
    maximumWidth: number;

    /**
     * The room there is for the pane, in pixels, when that can be less than
     * its limits ask for. It narrows what is drawn and how far the edge goes,
     * not the width that was chosen, which comes back with the room.
     */
    availableWidth?: number;

    /** A width stored under this key wins over the default one. */
    persistenceKey?: string;

}

/**
 * The width of a pane whose edge can be dragged, kept between its limits and
 * stored under a key when it has one. The width and the limits it returns are the
 * ones that hold in the room there is, and `chosenWidth` is the one to go back to.
 */
export function useResizableWidth(options: ResizableWidthOptions) {

    const { defaultWidth, minimumWidth, maximumWidth, availableWidth = Infinity, persistenceKey } = options;

    const clamp = (value: number) => Math.min(maximumWidth, Math.max(minimumWidth, value));

    const [chosenWidth, setChosenWidth] = useState<number>(() => {
        if (persistenceKey == null) { return defaultWidth; }
        // The key may hold what another component stored, such as a list of sizes.
        const stored = PersistentState.getInstance().get<unknown>(persistenceKey, defaultWidth);
        return typeof stored === 'number' ? clamp(stored) : defaultWidth;
    });

    const fit = (value: number) => Math.max(0, Math.min(availableWidth, value));
    const width = fit(chosenWidth);

    const choose = (value: number) => {
        setChosenWidth(value);
        if (persistenceKey != null) {
            PersistentState.getInstance().set(persistenceKey, value);
        }
    };

    const resize = (value: number) => {
        const next = fit(clamp(value));
        // Pushing against the limit moves nothing, so it chooses nothing.
        if (next !== width) { choose(next); }
    };

    return {
        width,
        chosenWidth,
        minimumWidth: fit(minimumWidth),
        maximumWidth: fit(maximumWidth),
        resize,
        reset: () => choose(defaultWidth)
    };

}

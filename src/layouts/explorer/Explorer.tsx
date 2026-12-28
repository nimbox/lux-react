import { AngleLeftIcon } from '@nimbox/icons-react';
import { createContext, type CSSProperties, type ReactNode, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { ResizeHandle } from '../../components/resize/ResizeHandle';
import { useResizableWidth } from '../../components/resize/useResizableWidth';
import { cn } from '../../components/utilities/cn';


// The two panes need 640px between them: 320px for the list and 320px for the
// detail. Tailwind reads class names from the source, so the number is written
// out in each of them.

/** Takes a pane off the screen while there is room for one, keeping its size and so its scroll. */
const HIDDEN_WHEN_NARROW = '@max-[640px]:absolute @max-[640px]:inset-0 @max-[640px]:invisible';

interface ExplorerContextValue {

    selected: boolean;
    onBack: () => void;

}

const ExplorerContext = createContext<ExplorerContextValue>({ selected: false, onBack: () => {} });


//
// Explorer
//

export interface ExplorerProps {

    /**
     * Whether something is chosen in the list. With room for one pane it
     * decides which of the two shows; with room for both it changes nothing.
     * Derive it from the route, so a reload, a bookmark and the phone's back
     * button land on the same screen.
     */
    selected: boolean;

    /**
     * Called by the back button above the detail. Go to the list's route
     * and not back in history: a link opened straight into a detail has no
     * history to go back to.
     */
    onBack: () => void;

    className?: string;

    /** An `Explorer.List` and an `Explorer.Detail`. */
    children?: ReactNode;

}

/**
 * A list beside the detail of whatever is chosen in it. With less than 640px
 * for the two, as on a phone, it shows one at a time: the list, or the detail
 * with a back button above it.
 *
 * It goes by its own width and not the window's, so it fits wherever it is
 * placed, and fills the height of its container. Both panes stay mounted, so
 * the list keeps its scroll and whatever was typed in it. Give the detail a
 * `key` when each one should start from the top.
 *
 * @example
 * ```tsx
 * <Main.Content scroll={false}>
 *     <Explorer selected={id != null} onBack={() => navigate('/users')}>
 *         <Explorer.List resizable persistenceKey="users/list-width">…</Explorer.List>
 *         <Explorer.Detail key={id} backLabel="Users">…</Explorer.Detail>
 *     </Explorer>
 * </Main.Content>
 * ```
 */
export function Explorer(props: ExplorerProps) {

    const { selected, onBack, className, children } = props;

    return (
        <ExplorerContext.Provider value={{ selected, onBack }}>
            <div className={cn('@container w-full h-full min-h-0', className)}>
                <div className="relative h-full flex flex-row items-stretch overflow-hidden">
                    {children}
                </div>
            </div>
        </ExplorerContext.Provider>
    );

}


//
// Explorer.List
//

export interface ExplorerListProps {

    /** Width the list starts on beside the detail, in pixels. */
    defaultWidth?: number;

    /** Let the reader drag the list's edge while it is beside the detail. */
    resizable?: boolean;

    /** Narrowest the list may be dragged to, in pixels. */
    minimumWidth?: number;

    /** Widest the list may be dragged to, in pixels. The detail always keeps 320px. */
    maximumWidth?: number;

    /** Store the width under this key so it survives a reload. */
    persistenceKey?: string;

    /** Scroll the pane itself, rather than leaving that to its content. */
    scroll?: boolean;

    className?: string;
    children?: ReactNode;

}

function ExplorerList(props: ExplorerListProps) {

    // Properties

    const {

        defaultWidth = 320,
        resizable = false,
        minimumWidth = 240,
        maximumWidth = 480,
        persistenceKey,

        scroll = true,
        className,
        children

    } = props;

    // Configuration

    const { t } = useTranslation('lux');
    const { selected } = useContext(ExplorerContext);

    const { width, resize, reset } = useResizableWidth({
        defaultWidth,
        minimumWidth,
        maximumWidth,
        persistenceKey: resizable ? persistenceKey : undefined
    });

    // Render

    return (
        <div
            style={{ '--explorer-list-width': `${width}px` } as CSSProperties}
            className={cn(
                'relative z-1 flex-none min-h-0 flex flex-col w-full',
                '@min-[640px]:w-(--explorer-list-width) @min-[640px]:max-w-[calc(100%-320px)]',
                '@min-[640px]:border-r border-content-border',
                selected && HIDDEN_WHEN_NARROW
            )}
        >
            <div className={cn(
                'grow min-h-0',
                scroll ? 'overflow-y-auto' : 'flex flex-col overflow-hidden',
                className
            )}>
                {children}
            </div>
            {resizable &&
                <ResizeHandle
                    edge="right"
                    label={t('explorer.resizeList', { defaultValue: 'Resize list' })}
                    width={width}
                    minimumWidth={minimumWidth}
                    maximumWidth={maximumWidth}
                    onResize={resize}
                    onReset={reset}
                    className="@max-[640px]:hidden"
                />
            }
        </div>
    );

}


//
// Explorer.Detail
//

export interface ExplorerDetailProps {

    /** What the back button says, beside its arrow. */
    backLabel?: ReactNode;

    /** Scroll the pane itself, rather than leaving that to its content. */
    scroll?: boolean;

    className?: string;
    children?: ReactNode;

}

function ExplorerDetail(props: ExplorerDetailProps) {

    // Properties

    const { backLabel, scroll = true, className, children } = props;

    // Configuration

    const { t } = useTranslation('lux');
    const { selected, onBack } = useContext(ExplorerContext);

    // Render

    return (
        <div
            className={cn(
                'grow min-w-0 min-h-0 flex flex-col',
                !selected && HIDDEN_WHEN_NARROW
            )}
        >
            <div className="flex-none px-2 py-1 border-b border-content-border @min-[640px]:hidden">
                <Button
                    type="button"
                    variant="text"
                    start={<AngleLeftIcon />}
                    aria-label={backLabel == null ? t('explorer.back', { defaultValue: 'Back' }) : undefined}
                    onClick={() => onBack()}
                >
                    {backLabel}
                </Button>
            </div>
            <div className={cn(
                'grow min-h-0',
                scroll ? 'overflow-y-auto' : 'flex flex-col overflow-hidden',
                className
            )}>
                {children}
            </div>
        </div>
    );

}


//
// Explorer.Container
//

export interface ExplorerContainerProps {

    className?: string;
    children?: ReactNode;

}

/**
 * The centred column the content of a detail is read in, at most 54rem wide.
 *
 * Each band of the detail puts its content in one, so their edges line up
 * while the band's own line and background still cross the whole pane.
 *
 * @example
 * ```tsx
 * <div className="border-b border-content-border bg-content-fg">
 *     <Explorer.Container className="py-4">…</Explorer.Container>
 * </div>
 * ```
 */
function ExplorerContainer({ className, children }: ExplorerContainerProps) {
    return (
        <div className={cn('mx-auto w-full max-w-[54rem] px-8', className)}>
            {children}
        </div>
    );
}


//
// Slots
//

Explorer.List = ExplorerList;
Explorer.Detail = ExplorerDetail;
Explorer.Container = ExplorerContainer;

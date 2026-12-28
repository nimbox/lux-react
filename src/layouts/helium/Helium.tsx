import { AngleLeftIcon, CrossIcon, HamburgerIcon } from '@nimbox/icons-react';
import { type KeyboardEvent, type MouseEventHandler, type PointerEvent, type ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../components/utilities/cn';
import { useViewport } from '../../hooks/useViewport';
import { PersistentState } from '../../persistent/PersistentState';
import { HeliumContext } from './HeliumContext';


/** Viewport width, in pixels, from which the navigator docks. */
const NAVIGATOR_DOCKED_WIDTH = 1024;

/** Viewport width, in pixels, from which the side panel docks. */
const MAIN_SIDE_DOCKED_WIDTH = 1024;

/** How far one arrow keypress moves the edge of the side panel, in pixels. */
const MAIN_SIDE_KEYBOARD_STEP = 16;

//
// Helium
//

export interface HeliumProps {

    children?: ReactNode;

}

/**
 * Application shell with a fixed header, a navigator that docks on a wide
 * viewport and slides in as a drawer on a narrower one, and a main area
 * pairing content with an optional side panel, which docks and drawers the
 * same way.
 *
 * Requires a `ViewportProvider` above it: the breakpoints are measured
 * from the viewport width, and with no provider the layout reads a width of
 * zero and stays compact forever.
 *
 * It is as tall as what the browser shows, its bars taken out, so the page
 * itself never scrolls and its last line is always in sight.
 *
 * ```
 * <Helium>
 *   <Header/>
 *   <Navigator/>
 *   <Main>
 *     <Main.Content/>
 *     <Main.Side/>
 *   </Main>
 * </Helium>
 * ```
 */
export function Helium(props: HeliumProps) {

    // Properties

    const { children } = props;

    // Configuration

    const { width } = useViewport();
    const isCompact = width < MAIN_SIDE_DOCKED_WIDTH;
    const isNavigatorCompact = width < NAVIGATOR_DOCKED_WIDTH;

    const [showNavigator, setShowNavigator] = useState<boolean>(!isNavigatorCompact);
    const [showMainSide, setShowMainSide] = useState<boolean>(false);

    // The side panel is rendered by the page, often behind a route, so it
    // announces itself. Counted, because a page may mount its panel before
    // the previous page's has gone.
    const [mainSideCount, setMainSideCount] = useState<number>(0);
    const hasMainSide = mainSideCount > 0;

    // The panel is fixed to the edge, so `Main` makes room for it by width.
    const [mainSideWidth, setMainSideWidth] = useState<number>(0);

    const registerMainSide = useCallback(() => {
        setMainSideCount((count) => count + 1);
        return () => setMainSideCount((count) => count - 1);
    }, []);

    // The navigator docks on a wide viewport and drawers on a compact one.
    // Crossing into compact closes it, so what the user chose for the docked
    // state is kept aside and restored on the way back out. Docked open is
    // the default, so mounting compact must not record a closed preference
    // the user never expressed.
    const wideNavigatorPreference = useRef<boolean>(true);

    const handleSetShowNavigator = (show: boolean) => {
        if (!isNavigatorCompact) {
            wideNavigatorPreference.current = show;
        }
        setShowNavigator(show);
    };

    useEffect(() => {
        setShowNavigator(isNavigatorCompact ? false : wideNavigatorPreference.current);
    }, [isNavigatorCompact]);

    useEffect(() => {
        if (isCompact || !hasMainSide) {
            setShowMainSide(false);
        }
    }, [isCompact, hasMainSide]);

    // Render

    return (
        <HeliumContext.Provider value={{ isCompact, isNavigatorCompact, showNavigator, setShowNavigator: handleSetShowNavigator, hasMainSide, registerMainSide, mainSideWidth, setMainSideWidth, showMainSide, setShowMainSide }}>
            <div className="relative h-dvh flex flex-col">
                {children}
            </div>
        </HeliumContext.Provider>
    );

}

// header

export interface ToggleProps {

    onClick?: MouseEventHandler<HTMLDivElement>;

    children?: ReactNode;

}

/** A square hit target sized to the header band, holding a single icon. */
export function Toggle(props: ToggleProps) {

    const { onClick, children } = props;

    return (
        <div onClick={onClick} className={'h-16 w-16 text-center hover:text-white hover:bg-primary-500 flex-none flex flex-row items-center justify-center cursor-pointer'}>
            {children}
        </div>
    );

}

export interface HeaderProps {

    /** Applied to the band between the two toggles. */
    className?: string;
    children?: ReactNode;

}

export function Header(props: HeaderProps) {

    // Properties

    const { className, children } = props;

    // Configuration

    const { isCompact, isNavigatorCompact, showNavigator, hasMainSide } = useContext(HeliumContext);

    // Render

    return (
        <header className={cn(
            'fixed z-20 inset-x-0 top-0 h-16 flex-none',
            showNavigator && !isNavigatorCompact ? 'pl-56' : 'pl-0',
            'flex flex-row justify-between items-stretch',
            'text-content bg-content-fg border-b border-content-border',
            'transition-spacing duration-700 ease-in-out',
            'print:hidden'
        )}>
            <ToggleNavigator />
            <div className={cn('flex-1 h-full', className)}>
                {children}
            </div>
            {isCompact && hasMainSide && <ToggleMainSide />}
        </header>
    );

}

// toggle

export function ToggleNavigator() {

    const { showNavigator, setShowNavigator, setShowMainSide } = useContext(HeliumContext);

    return (
        <Toggle onClick={() => { setShowNavigator(!showNavigator); if (!showNavigator) { setShowMainSide(false); } }}>
            <HamburgerIcon className="w-8 h-8 fill-current" />
        </Toggle>
    );

}

export function ToggleMainSide() {

    const { showMainSide, setShowMainSide } = useContext(HeliumContext);

    return (
        <Toggle onClick={() => setShowMainSide(!showMainSide)}>
            <AngleLeftIcon className={cn(
                'w-8 h-8 stroke-current',
                'transform', { 'rotate-180': showMainSide },
                'transition-transform duration-700 ease-in-out'
            )} />
        </Toggle>
    );

}

//  navigator

export interface NavigatorProps {

    /** Applied to the column inside the drawer. */
    className?: string;
    children?: ReactNode;

}

/** The sections stacked inside a `Navigator`. */
export interface NavigatorSectionProps {

    className?: string;
    children?: ReactNode;

}

export function Navigator(props: NavigatorProps) {

    // Properties

    const { className, children } = props;

    // Configuration

    const { isNavigatorCompact, showNavigator, setShowNavigator, setShowMainSide } = useContext(HeliumContext);

    // Render

    return (
        <div>
            {showNavigator && isNavigatorCompact &&
                <div
                    onClick={() => { setShowNavigator(false); setShowMainSide(false); }}
                    className={
                        cn(
                            'fixed z-30 inset-0 bg-gray-800 opacity-50'
                        )}
                />
            }
            <div className={cn(
                'fixed z-30 inset-y-0 left-0 w-56',
                'transform', showNavigator ? 'translate-x-0' : '-translate-x-56',
                'transition-transform duration-700 ease-in-out'
            )}>
                <div className={cn('h-full flex flex-col scheme-dark text-navigator bg-navigator-bg', className)}>
                    {children}
                </div >
            </div>
        </div>
    );

}

function NavigatorHeader(props: NavigatorSectionProps) {

    // Properties

    const { className, children } = props;

    // Configuration

    const { isNavigatorCompact, showNavigator, setShowNavigator } = useContext(HeliumContext);

    // Render

    return (
        <div className="flex-none h-16 flex flex-row justify-between items-stretch border-b border-navigator-border">
            <div className={cn('w-full h-full', className)}>
                {children}
            </div>
            {(isNavigatorCompact && showNavigator) &&
                <Toggle onClick={() => setShowNavigator(false)}>
                    <CrossIcon className="w-8 h-8 stroke-2" />
                </Toggle>
            }
        </div>
    );

}

function NavigatorContent(props: NavigatorSectionProps) {

    const { className, children } = props;

    return (
        <div className={cn('grow overflow-y-auto', className)}>
            {children}
        </div>
    );

}

function NavigatorFooter(props: NavigatorSectionProps) {

    const { className, children } = props;

    return (
        <div className={cn('flex-none border-t border-navigator-border', className)}>
            {children}
        </div>
    );

}

Navigator.Header = NavigatorHeader;
Navigator.Content = NavigatorContent;
Navigator.Footer = NavigatorFooter;

// main

export interface MainProps {

    children?: ReactNode;

}

/** The panes laid side by side inside a `Main`. */
export interface MainPaneProps {

    /** Scroll the pane itself, rather than leaving that to its content. */
    scroll?: boolean;

    className?: string;
    children?: ReactNode;

}

export function Main(props: MainProps) {

    // Properties

    const { children } = props;

    // Configuration

    const { isCompact, isNavigatorCompact, showNavigator, hasMainSide, mainSideWidth } = useContext(HeliumContext);

    // Render

    return (
        <main
            style={{ paddingRight: hasMainSide && !isCompact ? mainSideWidth : 0 }}
            className={cn(
                'h-full min-h-0',
                showNavigator && !isNavigatorCompact ? 'pl-56' : 'pl-0',
                'pt-16',
                'grow flex flex-row items-stretch overflow-hidden',
                'text-content bg-content-bg',
                // Only the navigator's side slides. The room for the side panel
                // is there at once, when it mounts and while it is dragged.
                'transition-[padding-left] duration-700 ease-in-out'
            )}
        >
            {children}
        </main>
    );

}

function MainContent(props: MainPaneProps) {

    const { scroll = true, className, children } = props;

    return (
        <div
            className={cn(
                'w-2/3 grow min-w-0 min-h-0',
                scroll ? 'overflow-y-auto' : 'flex flex-col overflow-hidden',
                className
            )}
        >
            {children}
        </div>
    );

}

export interface MainSideProps extends MainPaneProps {

    /** Width the docked panel starts on, in pixels. */
    defaultWidth?: number;

    /** Let the reader drag the panel's edge while it is docked. */
    resizable?: boolean;

    /** Narrowest the panel may be dragged to, in pixels. */
    minimumWidth?: number;

    /** Widest the panel may be dragged to, and the width of the drawer, in pixels. */
    maximumWidth?: number;

    /** Store the width under this key so it survives a reload. */
    persistenceKey?: string;

}

/**
 * The side panel beside `Main.Content`, the navigator's mirror: it docks at
 * the right on a wide viewport and slides in over the content as a drawer on a
 * compact one, where the header shows its toggle for as long as it is mounted.
 *
 * The drawer opens at the panel's maximum width, short of a strip of the
 * content on a viewport too narrow for it. It stays mounted while closed, so it
 * keeps its scroll and whatever was typed in it.
 */
function MainSide(props: MainSideProps) {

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

    const { isCompact, registerMainSide, setMainSideWidth, showMainSide, setShowMainSide } = useContext(HeliumContext);

    const clamp = (value: number) => Math.min(maximumWidth, Math.max(minimumWidth, value));

    const [width, setWidth] = useState<number>(() => {
        if (!resizable || persistenceKey == null) { return defaultWidth; }
        return clamp(PersistentState.getInstance().get(persistenceKey, defaultWidth));
    });

    const handleResize = (value: number) => {
        const next = clamp(value);
        setWidth(next);
        if (persistenceKey != null) {
            PersistentState.getInstance().set(persistenceKey, next);
        }
    };

    // Before paint, so the header and the content never show a frame without
    // knowing about the panel.
    useLayoutEffect(() => registerMainSide(), [registerMainSide]);
    useLayoutEffect(() => setMainSideWidth(width), [setMainSideWidth, width]);

    // The drawer may be wider than the docked panel, and changes width only out of
    // sight: at once when it opens, and after it has left when it closes.
    const isDrawerOpen = isCompact && showMainSide;
    const placementClassName = !isCompact
        ? 'translate-x-0 transition-[translate,visibility] duration-700'
        : isDrawerOpen
            ? 'translate-x-0 transition-[translate,visibility] duration-700'
            : 'translate-x-full invisible transition-[translate,visibility,width] duration-[700ms,700ms,0s] delay-[0s,0s,700ms]';

    // Render

    return (
        <>
            {isDrawerOpen &&
                <div
                    onClick={() => { setShowMainSide(false); }}
                    className="fixed z-10 inset-0 bg-gray-800 opacity-50"
                />
            }
            <div
                style={{ width: isDrawerOpen ? maximumWidth : width }}
                className={cn(
                    'fixed z-10 top-16 bottom-0 right-0 max-w-[calc(100vw-4rem)]',
                    'flex flex-col bg-content-fg border-l border-content-border',
                    // Hidden while closed, so nothing in it takes focus.
                    placementClassName,
                    'ease-in-out'
                )}
            >
                <div className={cn(
                    'grow min-h-0',
                    scroll ? 'overflow-y-auto' : 'flex flex-col overflow-hidden',
                    className
                )}>
                    {children}
                </div>
                {resizable && !isCompact &&
                    <MainSideHandle
                        width={width}
                        minimumWidth={minimumWidth}
                        maximumWidth={maximumWidth}
                        onResize={handleResize}
                        onReset={() => handleResize(defaultWidth)}
                    />
                }
            </div>
        </>
    );

}

interface MainSideHandleProps {

    width: number;
    minimumWidth: number;
    maximumWidth: number;

    onResize: (width: number) => void;
    onReset: () => void;

}

/**
 * The draggable edge of a resizable `Main.Side`. The arrows move it, Home and
 * End take it to its limits, and a double click puts it back where it started.
 */
function MainSideHandle(props: MainSideHandleProps) {

    // Properties

    const { width, minimumWidth, maximumWidth, onResize, onReset } = props;

    // Configuration

    const { t } = useTranslation('lux');

    const dragStart = useRef<{ coordinate: number, width: number } | null>(null);
    const [isResizing, setIsResizing] = useState<boolean>(false);

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        dragStart.current = { coordinate: event.clientX, width };
        setIsResizing(true);
    };

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (dragStart.current != null) {
            onResize(dragStart.current.width + dragStart.current.coordinate - event.clientX);
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {

        const widths: Record<string, number> = {
            ArrowLeft: width + MAIN_SIDE_KEYBOARD_STEP,
            ArrowRight: width - MAIN_SIDE_KEYBOARD_STEP,
            Home: minimumWidth,
            End: maximumWidth
        };

        if (event.key in widths) {
            event.preventDefault();
            setIsResizing(true);
            onResize(widths[event.key]);
        }

    };

    const handleEnd = () => {
        dragStart.current = null;
        setIsResizing(false);
    };

    // Render

    return (
        <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={t('helium.resizeSide', { defaultValue: 'Resize side panel' })}
            aria-valuenow={width}
            aria-valuemin={minimumWidth}
            aria-valuemax={maximumWidth}
            data-resizing={isResizing ? '' : undefined}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onLostPointerCapture={handleEnd}
            onKeyDown={handleKeyDown}
            onKeyUp={handleEnd}
            onBlur={handleEnd}
            onDoubleClick={onReset}
            className="group absolute inset-y-0 -left-[4px] w-[8px] cursor-col-resize touch-none select-none outline-none"
        >
            <div className="absolute inset-y-0 left-[3px] w-[2px] transition-colors group-hover:bg-primary-500 group-focus-visible:bg-primary-500 group-data-resizing:bg-primary-500" />
        </div>
    );

}

Main.Content = MainContent;
Main.Side = MainSide;

// panel

export interface PanelProps {

    className?: string;
    children?: ReactNode;

}

export interface PanelGroupProps {

    className?: string;
    children?: ReactNode;

}

export interface PanelItemProps {

    active: boolean;

    className?: string;
    children?: ReactNode;

}

export function Panel(props: PanelProps) {

    const { className, children } = props;

    return (
        <div className={cn('flex flex-col text-gray-100', className)}>
            {children}
        </div>
    );

}

function PanelGroup(props: PanelGroupProps) {

    const { className, children } = props;

    return (
        <div className={cn('px-3 py-2 text-xs text-gray-400 uppercase', className)}>
            {children}
        </div>
    );

}

function PanelItem(props: PanelItemProps) {

    const { active, className, children } = props;

    return (
        <div className={cn('pl-6 py-2 cursor-pointer', { 'bg-primary-500': active }, className)}>
            {children}
        </div>
    );

}

Panel.Group = PanelGroup;
Panel.Item = PanelItem;

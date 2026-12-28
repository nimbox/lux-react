import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';
import { cn } from '../utilities/cn';


/** How far one arrow keypress moves the edge, in pixels. */
const KEYBOARD_STEP = 16;

export interface ResizeHandleProps {

    /** The edge of the pane it sits on. */
    edge: 'left' | 'right';

    /** What a screen reader calls it. */
    label: string;

    width: number;
    minimumWidth: number;
    maximumWidth: number;

    onResize: (width: number) => void;
    onReset: () => void;

    className?: string;

}

/**
 * The draggable edge of a pane, placed inside it, the pane being its
 * positioned parent. The arrows move it, Home and End take it to the pane's
 * limits, and a double click puts it back where it started.
 */
export function ResizeHandle(props: ResizeHandleProps) {

    // Properties

    const { edge, label, width, minimumWidth, maximumWidth, onResize, onReset, className } = props;

    // Configuration

    // Moving right widens a pane by its right edge and narrows it by its left.
    const direction = edge === 'right' ? 1 : -1;

    // What is on screen may be narrower than the width asked for, when the pane
    // has no room for it. A gesture starts from what the reader sees.
    const measureWidth = (handle: HTMLElement) => handle.parentElement?.getBoundingClientRect().width || width;

    const dragStart = useRef<{ coordinate: number, width: number } | null>(null);
    const [isResizing, setIsResizing] = useState<boolean>(false);

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        dragStart.current = { coordinate: event.clientX, width: measureWidth(event.currentTarget) };
        setIsResizing(true);
    };

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (dragStart.current != null) {
            onResize(dragStart.current.width + direction * (event.clientX - dragStart.current.coordinate));
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {

        const current = measureWidth(event.currentTarget);
        const widths: Record<string, number> = {
            ArrowLeft: current - direction * KEYBOARD_STEP,
            ArrowRight: current + direction * KEYBOARD_STEP,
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
            aria-label={label}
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
            className={cn(
                'group absolute inset-y-0 w-[8px] cursor-col-resize touch-none select-none outline-none',
                edge === 'left' ? '-left-[4px]' : '-right-[4px]',
                className
            )}
        >
            <div className="absolute inset-y-0 left-[3px] w-[2px] transition-colors group-hover:bg-primary-500 group-focus-visible:bg-primary-500 group-data-resizing:bg-primary-500" />
        </div>
    );

}

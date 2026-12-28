import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PersistentState } from '../../persistent/PersistentState';
import { Explorer, type ExplorerListProps } from './Explorer';


afterEach(cleanup);

function setup(properties: { selected?: boolean, onBack?: () => void, backLabel?: string, list?: ExplorerListProps } = {}) {
    const { selected = false, onBack = () => {}, backLabel, list } = properties;
    return (
        <Explorer selected={selected} onBack={onBack}>
            <Explorer.List {...list}><input aria-label="Search" /></Explorer.List>
            <Explorer.Detail backLabel={backLabel}>detail</Explorer.Detail>
        </Explorer>
    );
}

describe('Explorer', () => {

    it('keeps the list mounted, with what was typed in it, while the detail is chosen', () => {
        const { getByLabelText, rerender } = render(setup());
        const search = getByLabelText('Search') as HTMLInputElement;
        fireEvent.change(search, { target: { value: 'karla' } });
        rerender(setup({ selected: true }));
        rerender(setup());
        expect(getByLabelText('Search')).toBe(search);
        expect(search.value).toBe('karla');
    });

    it('goes back from the button above the detail', () => {
        const onBack = vi.fn();
        const { getByRole } = render(setup({ selected: true, onBack, backLabel: 'Users' }));
        fireEvent.click(getByRole('button', { name: 'Users' }));
        expect(onBack).toHaveBeenCalledOnce();
    });

    it('names the back button when it has no label', () => {
        const { getByRole } = render(setup({ selected: true }));
        expect(getByRole('button')).toHaveAttribute('aria-label');
    });

    it('has no handle unless it is resizable', () => {
        const { queryByRole } = render(setup());
        expect(queryByRole('separator')).toBeNull();
    });

    it('resizes by its right edge, within its limits, and stores the width', () => {
        const { getByRole } = render(setup({ list: { resizable: true, persistenceKey: 'test/list' } }));
        const handle = getByRole('separator');
        fireEvent.pointerDown(handle, { clientX: 320 });
        fireEvent.pointerMove(handle, { clientX: 400 });
        expect(handle).toHaveAttribute('aria-valuenow', '400');
        fireEvent.pointerMove(handle, { clientX: 900 });
        expect(handle).toHaveAttribute('aria-valuenow', '480');
        fireEvent.keyDown(handle, { key: 'ArrowLeft' });
        expect(handle).toHaveAttribute('aria-valuenow', '464');
        expect(PersistentState.getInstance().get('test/list', 0)).toBe(464);
        fireEvent.doubleClick(handle);
        expect(handle).toHaveAttribute('aria-valuenow', '320');
    });

    it('ignores a stored value that is not a width', () => {
        PersistentState.getInstance().set('test/other', ['320px', '1fr']);
        const { getByRole } = render(setup({ list: { resizable: true, persistenceKey: 'test/other' } }));
        expect(getByRole('separator')).toHaveAttribute('aria-valuenow', '320');
    });

});

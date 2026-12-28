import { createContext, useContext } from 'react';


export interface ContextProps {

    /** The viewport is too narrow to dock the side panel. */
    isCompact: boolean;

    /** The viewport is too narrow to dock the navigator, which opens as a drawer. */
    isNavigatorCompact: boolean;

    showNavigator: boolean;
    setShowNavigator: (show: boolean) => void;

    /** A `Main.Side` is mounted, so there is a side panel to show. */
    hasMainSide: boolean;

    /** Announces a mounted `Main.Side`. Returns the function that withdraws it. */
    registerMainSide: () => () => void;

    /** Width of the side panel, in pixels: the room `Main` leaves while it is docked. */
    mainSideWidth: number;
    setMainSideWidth: (width: number) => void;

    showMainSide: boolean;
    setShowMainSide: (show: boolean) => void;

}

export const HeliumContext = createContext<ContextProps>({

    isCompact: false,
    isNavigatorCompact: false,

    showNavigator: true,
    setShowNavigator: () => {},

    hasMainSide: false,
    registerMainSide: () => () => {},

    mainSideWidth: 0,
    setMainSideWidth: () => {},

    showMainSide: true,
    setShowMainSide: () => {}

});

export const useHelium = () => useContext(HeliumContext);


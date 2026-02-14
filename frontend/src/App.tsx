import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import GeoMap from "./features/map/GeoMap";
import ConfigPanelModal from "./features/map/ConfigPanelModal";

import { useAppSelector } from "./app/hooks";
import { useMemo, CSSProperties, useEffect } from "react";
import { selectTransparency, selectHoverTransparency } from "./features/utils/utilsSlice";

const queryClient = new QueryClient({
    queryCache: new QueryCache({
        onError: (error, query) => {
            console.log("[query error]", query.queryKey, error);
            // Logs, maybe we can add....
        },
    }),
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: 1,
        },
    },
});

const App = () => {
    // Transparency of panels.
    const transparency = useAppSelector(selectTransparency);
    const hoverTransparency = useAppSelector(selectHoverTransparency);
    useEffect(() => {
        const root = document.documentElement; // :root
        root.style.setProperty("--panel-alpha", String(transparency));
        root.style.setProperty("--panel-hover-alpha", String(hoverTransparency));
    }, [transparency, hoverTransparency])

    return (
        <QueryClientProvider client={queryClient}>
            <GeoMap />
            <ConfigPanelModal />
        </QueryClientProvider>
    );
}


export default App;

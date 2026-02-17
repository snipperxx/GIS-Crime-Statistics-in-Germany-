import { useState, useEffect } from "react";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import GeoMap from "./features/map/GeoMap";
import ConfigPanelModal from "./features/map/ConfigPanelModal";

import { useAppSelector } from "./app/hooks";
import { selectTransparency, selectHoverTransparency } from "./features/utils/utilsSlice";
import Dashboard from "./Dashboard";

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
    const [showDashboard, setShowDashboard] = useState(false);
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
            {/* <GeoMap /> */}
            <ConfigPanelModal />
            <GeoMap />
            {/* <Dashboard onBack={() => setShowDashboard(false)} /> */}
            {/* {showDashboard ? (
                <Dashboard onBack={() => setShowDashboard(false)} />
            ) : (
                <div className="relative w-full h-full">
                    
                    <button
                        onClick={() => setShowDashboard(true)}
                        className="absolute top-5 right-5 z-[500] bg-white text-slate-700 px-4 py-2 rounded shadow-md font-semibold hover:bg-slate-50 transition-colors border border-slate-200"
                    >
                        Open Dashboard
                    </button>
                </div>
            )} */}
        </QueryClientProvider>
    );
}


export default App;

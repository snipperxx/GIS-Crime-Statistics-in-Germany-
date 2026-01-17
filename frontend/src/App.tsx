import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import GeoMap from "./components/GeoMap";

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
const App = () => <QueryClientProvider client={queryClient}><GeoMap></GeoMap></QueryClientProvider>;

export default App;

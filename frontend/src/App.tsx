import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import GeoMap from "./features/map/GeoMap";
import { Provider } from 'react-redux'
import store from './app/store'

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
const App = () => <Provider store={store}><QueryClientProvider client={queryClient}><GeoMap></GeoMap></QueryClientProvider></Provider>;

export default App;

import { AppProvider, useApp } from "./state/AppContext";
import { Sidebar, MobileDock } from "./components/navigation";
import { Topbar } from "./components/AppChrome";
import { CommandPalette, NotificationDrawer } from "./components/Overlays";
import { OverviewPage } from "./pages/OverviewPage";
import { EnergyPage } from "./pages/EnergyPage";
import { SecurityPage } from "./pages/SecurityPage";
import { HomePage } from "./pages/HomePage";
import { AIPage, HealthPage, IntegrationsPage, LifePage, MobilityPage, SettingsPage } from "./pages/OtherPages";

const pages = { overview: OverviewPage, energy: EnergyPage, security: SecurityPage, home: HomePage, mobility: MobilityPage, health: HealthPage, life: LifePage, ai: AIPage, integrations: IntegrationsPage, settings: SettingsPage };
function Shell(){const{page}=useApp(); const Page=pages[page]; return <div className="app-shell"><div className="ambient ambient-one"/><div className="ambient ambient-two"/><Sidebar/><main className="workspace"><Topbar/><Page/></main><MobileDock/><CommandPalette/><NotificationDrawer/></div>}
export default function App(){return <AppProvider><Shell/></AppProvider>}

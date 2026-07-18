import {
  createContext,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { initialIntegrations } from "../data/integrations";
import type { Integration } from "../types/integration";

interface ContextValue {
  integrations: Integration[];
  selectedId: string;
  select: (id: string) => void;
  toggle: (id: string) => void;
}

const IntegrationContext = createContext<ContextValue | null>(null);

export function IntegrationProvider({ children }: PropsWithChildren) {
  const [integrations, setIntegrations] = useState(initialIntegrations);
  const [selectedId, setSelectedId] = useState("home-assistant");

  const value = useMemo(
    () => ({
      integrations,
      selectedId,
      select: setSelectedId,
      toggle: (id: string) =>
        setIntegrations((current) =>
          current.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: item.status === "connected" ? "available" : "connected",
                }
              : item,
          ),
        ),
    }),
    [integrations, selectedId],
  );

  return (
    <IntegrationContext.Provider value={value}>
      {children}
    </IntegrationContext.Provider>
  );
}

export function useIntegrations() {
  const context = useContext(IntegrationContext);
  if (!context) throw new Error("useIntegrations requires IntegrationProvider");
  return context;
}

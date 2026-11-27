import React, { createContext, useCallback, useContext, useState } from 'react';

const AppInitContext = createContext({
  isInitialized: false,
  completeInitialization: () => {},
});

/**
 * Holds app-wide startup initialization state so tab switches never
 * bounce the user back to the loading screen.
 */
export function AppInitProvider({ children }) {
  const [isInitialized, setIsInitialized] = useState(false);

  const completeInitialization = useCallback(() => {
    setIsInitialized(true);
  }, []);

  return (
    <AppInitContext.Provider value={{ isInitialized, completeInitialization }}>
      {children}
    </AppInitContext.Provider>
  );
}

export function useAppInit() {
  return useContext(AppInitContext);
}

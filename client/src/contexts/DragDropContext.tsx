import React, { createContext, useContext, useRef, useEffect } from 'react';

interface DragDropContextType {
  isInitialized: boolean;
}

const DragDropContext = createContext<DragDropContextType>({ isInitialized: false });

export const useDragDrop = () => useContext(DragDropContext);

export const DragDropProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isInitializedRef = useRef(false);

  useEffect(() => {
    // Prevent multiple HTML5 backend initializations
    if (!isInitializedRef.current) {
      isInitializedRef.current = true;
    }
  }, []);

  return (
    <DragDropContext.Provider value={{ isInitialized: isInitializedRef.current }}>
      {children}
    </DragDropContext.Provider>
  );
};
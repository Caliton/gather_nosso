import React, { useState } from 'react';
import { EntryPage } from './pages/EntryPage';
import { VirtualRoom } from './pages/VirtualRoom';
import { useAppStore } from './store/useAppStore';

function App() {
  const { isInRoom } = useAppStore();
  
  const handleEnterRoom = () => {
    // A lógica de entrada na sala é gerenciada pelo store
  };
  
  const handleLeaveRoom = () => {
    // A lógica de saída da sala é gerenciada pelo store
  };

  return (
    <div className="App">
      {isInRoom ? (
        <VirtualRoom onLeaveRoom={handleLeaveRoom} />
      ) : (
        <EntryPage onEnterRoom={handleEnterRoom} />
      )}
    </div>
  );
}

export default App;

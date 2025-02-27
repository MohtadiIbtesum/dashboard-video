import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import VideoDashboard from './VideoDashboard';
import HomePage from './HomePage';
import VideoDetail from './VideoDetail'; // Import the new component

function App() {
  return (
    
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/admin" element={<VideoDashboard />} />
        <Route path="/video/:videoId" element={<VideoDetail />} /> {/* Add this route */}
      </Routes>
  );
}

export default App;
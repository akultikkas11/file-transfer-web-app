import {useEffect, useState, useRef} from 'react';
import { Outlet } from 'react-router-dom';
import {io} from 'socket.io-client';
// import ss from 'socket.io-stream';

function App() {
  return (
    <div>
      <Outlet />
    </div>
  )
}

export default App;
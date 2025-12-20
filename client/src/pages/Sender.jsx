import {useState, useRef, useEffect} from 'react';
import React from 'react'
import RoomCard from '../components/RoomCard';
import Button from '../components/Button';
import {io} from 'socket.io-client';

import socket from '../socket/socket';

const Sender = () => {
  // const socket = useRef(null);

  const [roomID, setRoomID] = useState("");
  const [disable, setDisable] = useState(true); //'Activate Room' button will only be active if a roomID has been generated...
  const [waitMsg, setWaitMsg] = useState(""); //Wait msg until the receiver is joined...
  const [receiverJoined, setReceiverJoined] = useState(false);
  const [disabled, setDisabled] = useState(true);
  const fileInputRef = useRef(null);
  const [progress, setProgress] = useState(0); // To track upload progress

  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionMsg, setConnectionMsg] = useState("Connecting to server....");

  //---------------------Connection with Server---------------------------------
  useEffect(()=>{
    // socket.current = io("http://localhost:3000");

    socket.on("connect", ()=>{
      setIsConnecting(false);
      setConnectionMsg("");
    })

    socket.on("connect_error", () => {
      setIsConnecting(true);
      setConnectionMsg("Server is waking up...");
    });

    //Sender changes the UI once the room is created.
    socket.on('room_created', ()=>{
      setIsConnecting(false);
      setConnectionMsg("");
      setWaitMsg("Waiting for the receiver to join...");
    });

    //When receiver is joined..
    socket.on("both_connected", ()=>{
      setReceiverJoined(true);
      setWaitMsg(false);
    });

  }, []);
  //----------------------------------------------------------------------------

  //-------------------Generate Room ID----------------------------------------
  const generateNumber = ()=>{
    return Math.floor(Math.random()*900) + 100; 
  }
  const generateID = ()=>{
    return `${generateNumber()}-${generateNumber()}-${generateNumber()}`;
  }
  const handleCreateRoom = ()=>{
    setRoomID(generateID());
    setDisable(false);
  }
  //----------------------------------------------------------------------------

  //---------------------------Activate Room------------------------------------
  const registerRoom = ()=>{
    // socket.current.emit('register_room', roomID);
    setIsConnecting(true);
    setConnectionMsg("Connecting to server, please wait...")

    socket.emit('register_room', roomID);
  }
  //----------------------------------------------------------------------------

  const handleSubmit = () => {
    const file = fileInputRef.current.files[0];
    if (!file) return alert("No file selected!");

    // Step 1. Send metadata first
    // socket.current.emit("file-meta", {
    socket.emit("file-meta", {
      roomID,
      name: file.name,
      size: file.size,
      type: file.type,
    });

    // Step 2. Once receiver is ready, send the chunks
    // socket.current.once("ready-for-chunks", () => {
    socket.once("ready-for-chunks", () => {
      const CHUNK_SIZE = 64 * 1024; // 64 KB
      let offset = 0;
      const reader = new FileReader();

      const readNextChunk = () => {
        const slice = file.slice(offset, offset + CHUNK_SIZE);
        reader.readAsArrayBuffer(slice);
      };

      reader.onload = (e) => {
        if (e.target.error) {
          console.error("Error reading file:", e.target.error);
          return;
        }

        const chunk = new Uint8Array(e.target.result);
        // socket.current.emit("file-chunk", chunk);
        socket.emit("file-chunk", chunk);
        offset += chunk.byteLength;
        setProgress(Math.round((offset / file.size) * 100));

        if (offset < file.size) {
          readNextChunk();
        } else {
          // socket.current.emit("file-end", { roomID });
          socket.emit("file-end", { roomID });
          console.log("✅ File completely sent.");
        }
      };

      readNextChunk();
    });
  };


  // const handleSubmit = ()=>{
  //   const CHUNK_SIZE = 64 * 1024; // 64 KB chunks
  //   let offset = 0;
  //   const reader = new FileReader();
  //   const file = fileInputRef.current.files[0];

  //   const onReady = ()=>{
  //     reader.onload = (e) => {
  //       if (e.target.error) {
  //         console.error("Error reading file:", e.target.error);
  //         return;
  //       }
        
  //       const chunk = new Uint8Array(e.target.result);

  //       // socket.emit('file-chunk', { roomID, chunk });
  //       console.log("Sender: chunk read, size:", chunk.byteLength);
  //       // socket.emit('file-chunk', {roomID, chunk});
  //       socket.current.emit('file-chunk', chunk);

  //       offset += chunk.byteLength;
  //       setProgress(Math.round((offset / file.size) * 100));

  //       if (offset < file.size) {
  //         readNextChunk();
  //       } else {
  //         socket.current.emit('file-end', { roomID }); // Signal end of file
  //         console.log("File completely sent.");
  //       }
  //     };

  //     const readNextChunk = () => {
  //       const slice = file.slice(offset, offset + CHUNK_SIZE);
  //       reader.readAsArrayBuffer(slice);
  //     };

  //     readNextChunk();
  //   }

  //   socket.current.once("ready-for-chunks", onReady);

  //   // Send file metadata first
  //   socket.current.emit('file-meta', {
  //     roomID,
  //     name: file.name,
  //     size: file.size,
  //     type: file.type,
  //   });
  // }

  return (
    <div class='min-h-screen flex justify-center'>
      
      <div class="w-full max-w-2xl shadow-2xl flex flex-col items-center">
        
        <div class="flex flex-col items-center">
          <span class="text-5xl md:text-6xl font-bold mt-6 mb-4 bg-gradient-to-r from-gray-800 to-gray-500 bg-clip-text text-transparent">Send Files</span>

          <span class='text-lg text-center font-medium text-gray-700 mb-6'>Create a room to start sharing files with others</span>
        </div>

        {(!waitMsg && !receiverJoined) && 
          <>
            {/* Display the room ID once 'Create Button' is clicked... */}
            {
              roomID &&
              <RoomCard roomCode={roomID} />
            }

            <div className='flex flex-col items-center gap-y-6'>
              <Button 
              classname='mt-6 w-fit'
              onClick={handleCreateRoom}
              >Create Room</Button>

              <Button
              classname='w-fit'
              disabled={disable}
              onClick={registerRoom}
              >Activate Room</Button>

            </div>

            <div>
              {isConnecting && (
                <p className="text-sm text-gray-600 mt-4 animate-pulse">
                  {connectionMsg}
                </p>
              )}
            </div>
          </>
        }

        {/* Once the room is activated and other user has not joined... */}
        {waitMsg && (
          <div className="flex flex-col gap-y-4 mt-6 px-4 py-3 rounded-lg text-gray-700 text-center w-[80%] max-w-md shadow-sm">
              <p className='font-sans text-lg font-medium'>RoomID: {roomID}</p>
              <p className="text-2xl font-medium font-sans">{waitMsg}</p>
          </div>
        )}

        {/* Once the room is activated and other user has also joined... */}
        {(receiverJoined) && (
          <>
            <input type="file" 
            class="block w-[80%] h-auto text-sm text-gray-900 bg-white border border-gray-300 rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 mb-6" 
            ref={fileInputRef}
            onChange={()=>{
              const file = fileInputRef.current.files[0];
              setDisabled(!file);
            }}
            />

            {(progress > 0 && progress <= 100) && (
              <div className='flex w-[90%] gap-x-4 items-center justify-center mb-6'>

                <p>{`Progress `}</p>

                <progress 
                min={0}
                max={100}
                value={progress}
                class="w-[50%] h-4 rounded-full overflow-hidden bg-gray-200 accent-blue-500 transition-all" 
                ></progress>
                                

                <span>{progress} %</span>
                            
              </div>
            )}

            {progress === 100 && <p class="text-green-600 mt-2">File sent successfully!</p>}

            <Button onClick={handleSubmit} disabled={disabled}>
              Send file
            </Button>
          </>
        )}

      </div>
    </div>
  );
}

export default Sender
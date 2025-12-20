import React, { useState, useEffect, useRef } from 'react';
import Button from '../components/Button';
import {io} from 'socket.io-client';
import socket from '../socket/socket';

// let socket;

const Receiver = () => {
  const [joinedRoom, setJoinedRoom] = useState(false);
  const [roomID, setRoomID] = useState("");

  const [fileMeta, setFileMeta] = useState(null);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const fileChunksRef = useRef([]); //Use ref to avoid re-renders on each chunk

  //Connect to the server...
  useEffect(()=>{
    // socket = io('http://localhost:3000');

    socket.on("both_connected", ()=>{
      setJoinedRoom(true);
    });

    // 1. Listen for file metadata
    socket.on('file-meta', (meta) => {
      console.log("Received file meta data:", meta.name);
      setFileMeta(meta);
      setDownloadUrl(null); // Reset for new file
      fileChunksRef.current = []; // Reset chunks for new file
      setProgress(0);

      // socket.emit('ready-for-chunks', roomID);
    });

    //-----------------------------------This following part gives waringnin----------------------------
    //===========================================================================================================
    /*
      This raises a waring that chunks are received before the meta data is recieved...
      So we made another useEffect, which is used to re-construct the chunks only after fileMeta is received...
    
        // 2. Listen for file chunks
        socket.on('file-chunk', (chunk) => {

          if (!fileMeta || !fileMeta.size) {
            console.warn("Received chunk before file metadata was set.");
            return;
          }

          console.log("Receiving chunk: ", chunk);
          console.log("File Meta size: ", fileMeta.size);
          fileChunksRef.current.push(chunk);
          let receivedSize = fileChunksRef.current.reduce((acc, c) => acc + c.byteLength, 0);
          setProgress(Math.round((receivedSize / fileMeta.size) * 100));
          
        });


        socket.on('file-end', () => {
          if (fileMeta != null) {
          
            console.log("File transfer complete. Reassembling...");
            const fileBlob = new Blob(fileChunksRef.current, { type: fileMeta.type });
            const url = URL.createObjectURL(fileBlob);
            setDownloadUrl(url);
            setProgress(100);

          }
        });
    ===========================================================================================================
    */

  }, []);

  useEffect(()=>{
    if(fileMeta) {  //If condition is used because, this useEffect will run when the components mounts, and initially the fileMeta is null, so to avoid error...we used this if condition.
      socket.emit('ready-for-chunks', roomID);
    }

    // 2. Listen for file chunks
    socket.on('file-chunk', (chunk) => {

      if (!fileMeta || !fileMeta.size) {
        console.warn("Received chunk before file metadata was set.");
        return;
      }

      console.log("Receiving chunk: ", chunk);
      console.log("File Meta size: ", fileMeta.size);
      fileChunksRef.current.push(chunk);
      let receivedSize = fileChunksRef.current.reduce((acc, c) => acc + c.byteLength, 0);
      setProgress(Math.round((receivedSize / fileMeta.size) * 100));
      
    });


    socket.on('file-end', () => {
      if (fileMeta != null) {
      
        console.log("File transfer complete. Reassembling...");
        const fileBlob = new Blob(fileChunksRef.current, { type: fileMeta.type });
        const url = URL.createObjectURL(fileBlob);
        setDownloadUrl(url);
        setProgress(100);

      }
    });
  }, [fileMeta]);

  //When 'Join Room' Button is Clicked...
  const joinRoom = ()=>{
    socket.emit("receiver_join", roomID);
  }

  return (
    <div class='min-h-screen flex justify-center'>
      
      <div class="w-full max-w-2xl shadow-2xl flex justify-center">

        <div class='flex flex-col'>

          <div class="text-5xl md:text-6xl font-bold mt-6 mb-4 bg-gradient-to-r from-gray-800 to-gray-500 bg-clip-text text-transparent">
            Receive Files
          </div>

          {/* When the user initially has not joined the room... */}
          {(!joinedRoom) && (
            <div class="flex flex-col">
              
              <div>
                <p class='text-lg font-medium text-gray-700 text-center'>Enter Sender's Room ID:</p>
              </div>

              <div class='flex flex-col items-center gap-y-8'>
                
                <input type="text" class='border rounded-sm p-2 font-mono w-fit text-2xl text-center' onChange={(event)=>{setRoomID(event.target.value)}}/>

                <Button
                  class='w-fit'
                  onClick={joinRoom}
                >
                  Join Room
                </Button>

              </div>

            </div>
          )}

          {/* Room is joined ...*/}
          {(joinedRoom) && (
            
            <div class='flex flex-col w-[90%] gap-x-4 items-center justify-between mb-6'>

                {fileMeta ? (
                  <div class='flex w-[90%] gap-x-4 items-center justify-between mb-6'>
                    <p>{`Progress `}</p>

                    <progress 
                    min={0}
                    max={100}
                    value={(progress)}
                    class="w-[50%] h-4 rounded-full overflow-hidden bg-gray-200 accent-blue-500 transition-all" 
                    ></progress>
                        

                    <span class='whitespace-nowrap'>{progress} %</span>
                  </div>
                ) : (
                  <p>No file is begin Received yet</p>
                )}


                {downloadUrl && (
                  <p>  
                    <a 
                      href={downloadUrl} 
                      download={fileMeta.name}
                      class="mt-4 inline-block bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                    >
                      Download File
                    </a>
                  </p>
                )}

            </div>
            
          )}


        </div>

      </div>
    
    </div>
  )
}

export default Receiver
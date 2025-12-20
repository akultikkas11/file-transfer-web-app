import express from 'express';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import ss from 'socket.io-stream';

const app = express();
const server = createServer(app);
const io = new Server(server, {
    cors: {
        // origin: "http://localhost:5173",
        origin: "*",
        methods: ["GET", "POST"],
    }
});

let pendingRooms = {} //roomID -> senderSocketID

io.on('connection', (socket)=>{
    // console.log('A user connected', socket.id);

    //Activate the room and notify the sender that room is activated...
    socket.on("register_room", (roomID)=>{
        pendingRooms[roomID] = socket.id;
        socket.join(roomID);
        socket.roomID = roomID;

        socket.emit("room_created");
    });

    socket.on("receiver_join", (roomID)=>{
        const senderID = pendingRooms[roomID];

        if(senderID) {
            socket.join(roomID);
            socket.roomID = roomID;

            io.to(roomID).emit("both_connected", {roomID});
        }
        else {
            console.log("Invalid RoomID");
        }
    });

    // 1. Relay the file metadata
    socket.on('file-meta', (data) => {
    // Forward the metadata to the other client in the room
        socket.to(socket.roomID).emit('file-meta', data);
    });

    // 2. Relay the file chunks
    socket.on('file-chunk', (chunk) => {
    // Forward the chunk to the other client
        // console.log("Server received chunk:", chunk.byteLength || chunk.length);
        socket.to(socket.roomID).emit('file-chunk', chunk);
    });

    // 3. Relay the end-of-file signal
    socket.on('file-end', (data) => {
        socket.to(data.roomID).emit('file-end');
    });

    socket.on('ready-for-chunks', (roomID) => {
        // console.log("Ready for chunking...")
        socket.to(roomID).emit('ready-for-chunks');
    })
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, ()=>{
    console.log(`Server running at http://localhost:${PORT}`);
});

const express = require("express");
const socket = require("socket.io");
const http = require("http");
const { Chess } = require("chess.js");
const chess = new Chess();
const path = require("path");


const app = express();

const server = http.createServer(app);
const io = socket(server);
// “Create a web app with Express → host it using HTTP → and make it support real-time communication using Socket.IO.”


let players = {};
let currentPlayer = "W";

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.render("index", {title: "Chess Game"});
})

io.on("connection", function(uniquesocket){

    if(!players.white){
        players.white = uniquesocket.id;
        uniquesocket.emit("playerRole", "w");
    }else if(!players.black){
        players.black = uniquesocket.id;
        uniquesocket.emit("playerRole", "b");
    }else{
        uniquesocket.emit("spectatorRole");
    }

    uniquesocket.emit("boardState", chess.fen());

    uniquesocket.on("disconnect", function(){

        let gameReset = false;

        if(uniquesocket.id === players.white ){
            delete players.white;
            gameReset = true;
        }
        else if(uniquesocket.id === players.black){
            delete players.black;
            gameReset = true;
        }

        if (gameReset) {
            chess.reset();

            // ✅ Clear both player slots so new users can join properly
            players = {};

            // ✅ Broadcast fresh board and notify everyone
            io.emit("boardState", chess.fen());
            io.emit("gameReset", "A player left. The game has been reset — waiting for new players...");

            console.log("Game reset — player left. Waiting for new players...");
        }
    });
    uniquesocket.on("move", (move)=>{
        try{
            if(chess.turn() === 'w' && uniquesocket.id !== players.white) return;
            if(chess.turn() === 'b' && uniquesocket.id !== players.black) return;
            
            const result = chess.move(move);
            if(result){
                currentPlayer = chess.turn();
                io.emit("move", move);
                io.emit("boardState", chess.fen());
            }else{
                console.log("Invalid move : ", move );
                uniquesocket.emit("invalidMove", move);

            } 
        }
        catch(err){
            console.log(err);
            uniquesocket.emit("Invalid move : ", move);
        }
    });
});

server.listen(3000, function(){
    console.log("Listening on 3000");
    
})
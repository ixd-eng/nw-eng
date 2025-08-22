import express from "express";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import path from "path";
import dotenv from "dotenv";
import helmet from "helmet";
import compression from "compression";
import session from "express-session";
import connectSqlite3 from "connect-sqlite3";
import bodyParser from "body-parser";
import dayjs from "dayjs";
import { fileURLToPath } from "url";
import { initDb } from "./utils/db.js";
import { registerRoutes } from "./routes/index.js";

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use("/public", express.static(path.join(__dirname, "views/public")));
app.use(helmet());
app.use(compression());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

const SQLiteStore = connectSqlite3(session);
app.use(
	session({
		store: new SQLiteStore({ db: "sessions.sqlite", dir: path.join(__dirname, "..", "data") }),
		secret: process.env.SESSION_SECRET || "devsecret",
		resave: false,
		saveUninitialized: false,
		cookie: { maxAge: 1000 * 60 * 60 * 6 },
	})
);

initDb(path.join(__dirname, "..", "data", "app.sqlite"));

io.on("connection", (socket) => {
	console.log("socket connected", socket.id);
});

registerRoutes(app, io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
	console.log(`[${dayjs().format()}] SNBT Tryout server listening on port ${PORT}`);
});
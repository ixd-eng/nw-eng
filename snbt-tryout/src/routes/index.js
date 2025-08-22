import express from "express";
import { v4 as uuidv4 } from "uuid";
import dayjs from "dayjs";
import { db } from "../utils/db.js";

export function registerRoutes(app, io) {
	const router = express.Router();

	router.get("/", (req, res) => {
		res.render("landing", { error: null });
	});

	router.post("/join", (req, res) => {
		const { name, token } = req.body;
		const exam = db().prepare("SELECT * FROM exams WHERE token = ?").get(token);
		if (!exam) return res.status(400).render("landing", { error: "Token tidak valid" });
		const participantId = uuidv4();
		db().prepare(
			"INSERT INTO participants (id, exam_id, name, joined_at, status) VALUES (?, ?, ?, ?, ?)"
		).run(participantId, exam.id, name, dayjs().toISOString(), "waiting");
		req.session.participantId = participantId;
		req.session.examId = exam.id;
		return res.redirect("/waiting");
	});

	router.get("/waiting", (req, res) => {
		if (!req.session?.participantId) return res.redirect("/");
		const exam = db().prepare("SELECT * FROM exams WHERE id = ?").get(req.session.examId);
		res.render("waiting", { exam });
	});

	// Admin minimal endpoints (temporary)
	router.get("/admin", (req, res) => {
		const exams = db().prepare("SELECT * FROM exams ORDER BY created_at DESC").all();
		res.render("admin", { exams });
	});

	router.post("/admin/exams", (req, res) => {
		const id = uuidv4();
		const { title, token, duration_minutes } = req.body;
		db().prepare(
			`INSERT INTO exams (id, title, token, status, duration_minutes, created_at, updated_at)
			 VALUES (?, ?, ?, 'draft', ?, ?, ?)`
		).run(id, title, token, Number(duration_minutes || 195), dayjs().toISOString(), dayjs().toISOString());
		res.redirect("/admin");
	});

	router.post("/admin/exams/:id/start", (req, res) => {
		const { id } = req.params;
		db().prepare("UPDATE exams SET status='running', start_time=?, updated_at=? WHERE id = ?").run(
			dayjs().toISOString(),
			dayjs().toISOString(),
			id
		);
		io.emit(`exam:${id}:started`, { startTime: dayjs().toISOString() });
		res.redirect("/admin");
	});

	router.get("/exam", (req, res) => {
		if (!req.session?.participantId) return res.redirect("/");
		const exam = db().prepare("SELECT * FROM exams WHERE id = ?").get(req.session.examId);
		if (exam.status !== "running") return res.redirect("/waiting");
		const items = db().prepare("SELECT * FROM items WHERE exam_id = ? ORDER BY rowid").all(exam.id);
		res.render("exam", { exam, items });
	});

	// lightweight API
	router.get("/api/exam-status", (req, res) => {
		if (!req.session?.examId) return res.status(401).json({ error: "unauthorized" });
		const exam = db().prepare("SELECT status FROM exams WHERE id = ?").get(req.session.examId);
		if (!exam) return res.status(404).json({ error: "not_found" });
		res.json({ status: exam.status });
	});

	app.use(router);
}
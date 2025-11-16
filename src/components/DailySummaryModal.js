import React, { useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { motion } from "framer-motion";
import "./DailySummaryModal.css";

export default function DailySummaryModal({ date, habits, onClose, xp, onMark }) {
  // Filter habits that have an entry for the selected date
  const dayHabits = useMemo(
    () => habits.filter(h => h.history && h.history[date]),
    [habits, date]
  );

  const total = dayHabits.length;
  const done = dayHabits.filter(h => h.history[date] === "done").length;
  const partial = dayHabits.filter(h => h.history[date] === "partial").length;
  const skipped = dayHabits.filter(h => h.history[date] === "skipped").length;

  const completionPct = total ? Math.round((done / total) * 100) : 0;

  const isPerfectDay = done === total && total > 0;

  const data = [
    { name: "Done", value: done },
    { name: "Partial", value: partial },
    { name: "Skipped", value: skipped },
  ];

  const COLORS = ["#4CAF50", "#FFC107", "#F44336"];

  const streak = 3 + (isPerfectDay ? 1 : 0);

  return (
    <motion.div
      className="daily-modal-backdrop"
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <motion.div
        className="daily-modal-card"
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 150 }}
      >
        <header>
          <h2>📅 {date}</h2>
          <button onClick={onClose}>✖</button>
        </header>

        <div className="chart-section">
          <PieChart width={280} height={220}>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
              label
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
          <div className="stats">
            <p>🎯 Completion: <b>{completionPct}%</b></p>
            <p>🔥 Streak: <b>{streak} days</b></p>
            <p>💫 XP: <b>{xp}</b></p>
          </div>
        </div>

        <div className="habit-list">
          <h3>✅ Habits for this day</h3>
          {dayHabits.length === 0 ? (
            <p>No habits recorded for this day.</p>
          ) : (
            dayHabits.map((h) => (
              <div key={h._id} className="habit-item">
                <span>{h.title || h.habitName}</span>
                <div className="habit-controls">
                  <button
                    className={`status done ${h.history[date] === "done" ? "active" : ""}`}
                    onClick={() => onMark(h._id, date, "done")}
                  >
                    Done
                  </button>
                  <button
                    className={`status partial ${h.history[date] === "partial" ? "active" : ""}`}
                    onClick={() => onMark(h._id, date, "partial")}
                  >
                    Partial
                  </button>
                  <button
                    className={`status skipped ${h.history[date] === "skipped" ? "active" : ""}`}
                    onClick={() => onMark(h._id, date, "skipped")}
                  >
                    Skip
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {isPerfectDay && (
          <motion.div
            className="reward-banner"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", delay: 0.3 }}
          >
            🌟 Perfect Day! All habits done! 🔥  
            <div className="level-up">Level Up! ⬆️</div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

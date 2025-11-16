// components/HybridDashboard.js (Fully Updated)
import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import HeaderHybrid from "./HeaderHybrid";
import BottomNavHybrid from "./BottomNavHybrid";
import AddHabit from "./AddHabit";
import "./hybrid.css";
import ProfilePanel from "./ProfilePanel";
import HabitTrackingService from "../services/habitTrackingService";

// Helper: generate unique IDs
function uid(prefix = "id") {
  return prefix + Math.random().toString(36).slice(2, 9);
}

// Use local date to avoid timezone issues
function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Check if habit exists on a selected date
function habitExistsOnDate(habit, selectedDate) {
  const habitStartDate = habit.startDate || habit.createdAt;
  const selected = new Date(selectedDate);
  const start = new Date(habitStartDate);
  selected.setHours(0, 0, 0, 0);
  start.setHours(0, 0, 0, 0);

  if (selected < start) return false;
  if (habit.endDate) {
    const end = new Date(habit.endDate);
    end.setHours(0, 0, 0, 0);
    if (selected > end) return false;
  }
  return true;
}

export default function HybridDashboard() {
  const [habits, setHabits] = useState([]);
  const [xp, setXp] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [user, setUser] = useState(null);
  const isTodaySelected = selectedDate === todayKey();
  const [showProfile, setShowProfile] = useState(false);

  // AI Suggestion States
  const [aiHabitsToAdd, setAiHabitsToAdd] = useState([]);
  const [currentHabitIndex, setCurrentHabitIndex] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  // Get user info from localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) setUser(JSON.parse(userData));
  }, []);

  // Handle AI suggestions from Challenges page or localStorage
  useEffect(() => {
    if (location.state?.showAddHabit && location.state?.aiHabits) {
      setAiHabitsToAdd(location.state.aiHabits);
      setShowModal(true);
      setCurrentHabitIndex(0);
      window.history.replaceState({}, document.title);
    }
    const storedHabits = localStorage.getItem('aiSuggestedHabits');
    if (storedHabits && !location.state?.aiHabits) {
      setAiHabitsToAdd(JSON.parse(storedHabits));
      setShowModal(true);
      setCurrentHabitIndex(0);
      localStorage.removeItem('aiSuggestedHabits');
    }
  }, [location]);

  // Axios instance with token
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  const api = axios.create({ baseURL: API_BASE_URL });
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  api.interceptors.response.use(
    response => response,
    error => Promise.reject(error)
  );

  // Fetch habits
  useEffect(() => {
    if (user) fetchHabits();
  }, [user]);

  const fetchHabits = () => {
    api.get('/habits')
      .then(res => setHabits(res.data))
      .catch(err => {
        console.error("Error fetching habits:", err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
      });
  };

  useEffect(() => {
    if (showModal) document.body.classList.add('modal-open');
    else document.body.classList.remove('modal-open');
  }, [showModal]);

  const addHabit = (newHabit) => {
    const habitWithDate = { ...newHabit, startDate: newHabit.startDate || todayKey() };
    api.post('/habits', habitWithDate)
      .then(res => {
        setHabits(prev => [...prev, res.data]);
        if (aiHabitsToAdd.length > 0) {
          if (currentHabitIndex < aiHabitsToAdd.length - 1) {
            setTimeout(() => setCurrentHabitIndex(prev => prev + 1), 800);
          } else {
            setTimeout(() => {
              setShowModal(false);
              setAiHabitsToAdd([]);
              setCurrentHabitIndex(0);
            }, 800);
          }
        } else setShowModal(false);
      })
      .catch(err => {
        alert("Error adding habit!");
        console.error(err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
      });
  };

  const updateHabit = (id, updates) => {
    api.put(`/habits/${id}`, updates)
      .then(res => {
        setHabits(prev => prev.map(h => h._id === id ? res.data : h));
        setShowModal(false);
        setEditing(null);
      })
      .catch(err => {
        alert("Error updating habit!");
        console.error(err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
      });
  };

  const removeHabit = (id) => {
    api.delete(`/habits/${id}`)
      .then(() => setHabits(prev => prev.filter(h => h._id !== id)))
      .catch(err => {
        alert("Error deleting habit!");
        console.error(err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
      });
  };

  const markHabit = (habitId, date, status) => {
    const habit = habits.find(h => h._id === habitId);
    if (!habit) return;
    const isToday = date === todayKey();
    const isDone = status === 'done';
    const updatedHabit = { ...habit, history: { ...habit.history, [date]: status } };
    const updateData = { history: updatedHabit.history };
    if (isToday) {
      updateData.completedToday = isDone;
      if (isDone) updateData.lastCompleted = new Date();
    }
    api.put(`/habits/${habitId}`, updateData)
      .then(res => {
        const updated = res.data;
        setHabits(prev => prev.map(h => h._id === habitId ? updated : h));
        if (trackingServiceRef.current) {
          const updatedHabits = habits.map(h => h._id === habitId ? updated : h);
          trackingServiceRef.current.initialize(updatedHabits);
        }
      })
      .catch(err => {
        console.error("Error updating habit status:", err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
      });
  };

  const addNote = (habitId, date, text) => {
    const habit = habits.find(h => h._id === habitId);
    if (!habit) return;
    const updated = { ...habit, notes: { ...habit.notes, [date]: text } };
    api.put(`/habits/${habitId}`, { notes: updated.notes })
      .then(res => setHabits(prev => prev.map(h => h._id === habitId ? res.data : h)))
      .catch(err => {
        console.error("Error updating habit note:", err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
      });
  };

  const getCurrentHabitData = () => {
    if (aiHabitsToAdd.length > 0 && currentHabitIndex < aiHabitsToAdd.length) {
      const habit = aiHabitsToAdd[currentHabitIndex];
      return {
        habitName: habit.name,
        description: habit.description,
        frequency: habit.frequency.includes('daily') ? 'daily' :
                  habit.frequency.includes('weekly') ? 'weekly' : 'monthly',
        category: habit.category,
        startDate: new Date().toISOString().split('T')[0]
      };
    }
    return null;
  };

  const handleCloseModal = () => {
    if (aiHabitsToAdd.length > 0 && currentHabitIndex < aiHabitsToAdd.length - 1) {
      if (!window.confirm(`You have ${aiHabitsToAdd.length - currentHabitIndex} more habits to add. Cancel?`)) return;
    }
    setShowModal(false);
    setEditing(null);
    setAiHabitsToAdd([]);
    setCurrentHabitIndex(0);
  };

  const handleSkipHabit = () => {
    if (aiHabitsToAdd.length > 0 && currentHabitIndex < aiHabitsToAdd.length - 1) {
      setCurrentHabitIndex(prev => prev + 1);
    } else {
      setShowModal(false);
      setAiHabitsToAdd([]);
      setCurrentHabitIndex(0);
    }
  };

  // Habit tracking service instance
  const trackingServiceRef = useRef(null);

  // NEW: Function to test notifications manually
  const testNotifications = async () => {
    if (!trackingServiceRef.current) {
      console.warn("Tracking service not initialized yet");
      return;
    }
    try {
      const response = await api.get('/habits');
      const habitsData = response.data;
      const testService = new HabitTrackingService(api, user);
      testService.initialize(habitsData); // will schedule notifications
      console.log("💡 Test notifications scheduled for incomplete habits!");
    } catch (error) {
      console.error("Error fetching habits for test notifications:", error);
    }
  };

  // Initialize HabitTrackingService
  useEffect(() => {
    if (user && habits.length > 0) {
      trackingServiceRef.current = new HabitTrackingService(api, user);
      trackingServiceRef.current.initialize(habits);

      if (typeof window !== 'undefined') {
        window.testNotifications = testNotifications;
        console.log('💡 Tip: Run testNotifications() in console to test notifications!');
      }
    }
    return () => {
      if (trackingServiceRef.current) trackingServiceRef.current.clear();
    };
  }, [user, habits]);

  // Filter habits based on selected date
  const filteredHabits = habits.filter(h => habitExistsOnDate(h, selectedDate));
  if (!user) return <div className="loading-container"><p>Please log in to view your dashboard</p></div>;
  const total = filteredHabits.length;
  const doneToday = filteredHabits.filter(h => h.history?.[selectedDate] === "done").length;

  return (
    <div className="hybrid-dashboard">
      <div className="hybrid-root">
        <HeaderHybrid
          total={total}
          doneToday={doneToday}
          xp={xp}
          username={user.username}
          onDateSelect={(dateKey) => setSelectedDate(dateKey)}
          selectedDate={selectedDate}
        />
        <main className="hybrid-main">
          <section className="habits-column">
            {filteredHabits.length === 0 ? (
              <div className="empty-card">
                <div className="mascot">📅</div>
                <p>
                  {habits.length === 0 
                    ? `Welcome, ${user.username}! Tap the + button to add your first habit.`
                    : `No habits to track for ${new Date(selectedDate).toLocaleDateString()}. ${selectedDate < todayKey() ? 'This date is before your habits were created.' : 'Add a habit to get started!'}`}
                </p>
              </div>
            ) : (
              <div className="cards-grid">
                {filteredHabits.map(habit =>
                  isTodaySelected ? (
                    <HabitCardHybrid
                      key={habit._id}
                      habit={habit}
                      date={selectedDate}
                      onMark={(date, status) => markHabit(habit._id, date, status)}
                      onAddNote={(date, txt) => addNote(habit._id, date, txt)}
                      onEdit={() => { setEditing(habit); setShowModal(true); }}
                      onRemove={() => removeHabit(habit._id)}
                    />
                  ) : (
                    <HabitSummaryCard
                      key={habit._id}
                      habit={habit}
                      date={selectedDate}
                    />
                  )
                )}
              </div>
            )}
          </section>
        </main>
        <button className="fab" onClick={() => { setEditing(null); setShowModal(true); }}>+</button>
        <BottomNavHybrid onProfileClick={() => setShowProfile(true)} />
        {showProfile && (
          <ProfilePanel
            user={user}
            onUserUpdate={setUser}
            onClose={() => setShowProfile(false)}
          />
        )}

        {showModal && aiHabitsToAdd.length > 0 && (
          <div className="ai-habit-progress">
            <p>Adding AI Suggestions ({currentHabitIndex + 1}/{aiHabitsToAdd.length})</p>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${((currentHabitIndex + 1) / aiHabitsToAdd.length) * 100}%` }}></div>
            </div>
          </div>
        )}

        {showModal && (
          <div className="modal-backdrop" tabIndex="-1">
            <div className="modal-card">
              <AddHabit
                onAddHabit={(payload) => {
                  if (editing) updateHabit(editing._id, payload);
                  else addHabit(payload);
                }}
                onClose={handleCloseModal}
                edit={editing || getCurrentHabitData()}
                isAISuggestion={aiHabitsToAdd.length > 0}
                currentAIIndex={currentHabitIndex}
                totalAISuggestions={aiHabitsToAdd.length}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ================= HabitCardHybrid & HabitSummaryCard Components =================
function HabitCardHybrid({ habit, date, onMark, onAddNote, onEdit, onRemove }) {
  const [note, setNote] = useState(habit.notes?.[date] || "");
  const status = habit.history?.[date] || "";
  const completedCount = Object.values(habit.history || {}).filter(v => v === "done").length;
  const progressPct = Math.min(100, (completedCount / Math.max(1, 21)) * 100);

  return (
    <article className="habit-card">
      <div className="card-head">
        <div className="chip" style={{ background: habit.color || "#da746f" }} />
        <div className="card-title">
          <div className="hname">{habit.title || habit.habitName}</div>
          <div className="hmeta">{habit.category || "General"}</div>
        </div>
        <div className="card-actions">
          <button className="small ghost" onClick={onEdit}>Edit</button>
          <button className="small ghost danger" onClick={onRemove}>Del</button>
        </div>
      </div>
      <div className="card-body">
        <div className="controls">
          <button className={`btn ${status === "done" ? "done" : ""}`} onClick={() => onMark(date, "done")}>Done</button>
          <button className={`btn ${status === "skipped" ? "skipped" : ""}`} onClick={() => onMark(date, "skipped")}>Skip</button>
        </div>
        <div className="progress-row">
          <div className="progress-bar-shell">
            <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="progress-text">{completedCount} completions</div>
        </div>
      </div>
    </article>
  );
}

function HabitSummaryCard({ habit, date }) {
  const status = habit.history?.[date] || "";
  const habitStartDate = habit.startDate || habit.createdAt;
  const isHabitStarted = new Date(date) >= new Date(habitStartDate);

  if (!isHabitStarted) {
    return (
      <div className="habit-summary-card not-started">
        <div className="summary-header">
          <div className="summary-title">{habit.title || habit.habitName}</div>
          <div className="summary-indicator not-started-indicator">Not Started</div>
        </div>
        <div className="summary-meta">
          <span className="category-tag">{habit.category || "General"}</span>
          <span className="start-date">Starts: {new Date(habitStartDate).toLocaleDateString()}</span>
        </div>
        <div className="summary-status not-started-status">
          This habit wasn't created yet on this date
        </div>
      </div>
    );
  }

  return (
    <div className="habit-summary-card">
      <div className="summary-header">
        <div className="summary-title">{habit.title || habit.habitName}</div>
        <div className={`summary-indicator ${status ? 'has-entry' : 'no-entry'}`}>
          {status ? 'Tracked' : 'No Entry'}
        </div>
      </div>
      <div className="summary-meta">
        <span className="category-tag">{habit.category || "General"}</span>
      </div>
      <div className={`summary-status ${status || 'no-entry'}`}>
        {status === "done" && <div className="status-item done-status"><span className="status-icon">✔</span><span className="status-text">Done</span></div>}
        {status === "partial" && <div className="status-item partial-status"><span className="status-icon">⏳</span><span className="status-text">Partial</span></div>}
        {status === "skipped" && <div className="status-item skipped-status"><span className="status-icon">❌</span><span className="status-text">Skipped</span></div>}
        {!status && <div className="status-item no-entry-status"><span className="status-icon">—</span><span className="status-text">Not Done</span></div>}
      </div>
      {habit.notes?.[date] && (
        <div className="summary-note">
          <div className="note-label">Note:</div>
          <div className="note-text">{habit.notes[date]}</div>
        </div>
      )}
    </div>
  );
}

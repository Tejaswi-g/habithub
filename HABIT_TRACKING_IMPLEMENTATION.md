# Habit Tracking Implementation

## Overview
Complete habit tracking system with automatic daily reset, browser notifications, and timezone support.

## Features Implemented

### 1. Database Schema Updates
**File: `src/server.js`**

Habit schema now includes:
- `completedToday` (Boolean) - Tracks if habit is completed today
- `lastCompleted` (Date) - Last completion timestamp
- `userTimezone` (String) - User's timezone (e.g., "Asia/Kolkata")
- `typicalDayEnd` (String) - User's typical day end time (e.g., "22:00")

User schema includes:
- `userTimezone` (String) - Default: "America/New_York"
- `typicalDayEnd` (String) - Default: "22:00"

### 2. Backend API Endpoints

#### GET `/api/habits`
- Automatically syncs `completedToday` with history
- Populates `userTimezone` and `typicalDayEnd` from user if not set
- Returns habits with accurate completion status

#### PUT `/api/habits/:id`
- Updates habit including `completedToday` and `lastCompleted`
- Automatically updates these fields when history changes

#### POST `/api/habits/reset-daily`
- Resets all habits' `completedToday` for new day
- Syncs with actual history status

### 3. Habit Tracking Service
**File: `src/services/habitTrackingService.js`**

Comprehensive service that handles:
- ✅ Automatic reset of `completedToday` at end of day
- ✅ Browser notifications for incomplete habits
- ✅ Timezone-aware scheduling
- ✅ Daily reset mechanism using `setInterval`
- ✅ Handles user timezone and `typicalDayEnd` changes

**Key Methods:**
- `initialize(habits)` - Sets up notifications and daily reset
- `setupNotifications(habits)` - Schedules notifications for incomplete habits
- `setupDailyReset()` - Checks every minute for day change
- `resetHabitsForNewDay()` - Resets all habits via backend API
- `markHabitComplete(habitId, completed)` - Updates habit completion

### 4. Frontend Integration
**File: `src/components/HybridDashboard.js`**

- Service automatically initializes when habits load
- Updates `completedToday` when habits are marked done
- Re-initializes notifications when habits change
- Cleans up on component unmount

## How It Works

### Daily Reset Flow:
1. Service checks every minute if date has changed
2. When new day detected, calls `/api/habits/reset-daily`
3. Backend resets all `completedToday` fields
4. Service re-initializes notifications for new day

### Notification Flow:
1. On load, service checks each habit's `completedToday`
2. For incomplete habits, calculates time until `typicalDayEnd`
3. Sets `setTimeout` to trigger notification at that time
4. When timeout fires, double-checks if habit is still incomplete
5. Sends browser notification if still incomplete

### Completion Update Flow:
1. User marks habit as "done" in dashboard
2. Frontend updates `history` and `completedToday`
3. Backend saves changes
4. Service re-initializes to update notifications

## Timezone Handling

The system properly handles:
- User timezone from `user.userTimezone`
- Per-habit timezone (falls back to user timezone)
- `typicalDayEnd` in user's local timezone
- Automatic conversion for `setTimeout` scheduling

## Edge Cases Handled

1. **User changes `typicalDayEnd`** - Service re-initializes with new time
2. **User changes timezone** - Service recalculates all timeouts
3. **Browser tab closed** - Notifications still work (browser handles them)
4. **Day changes** - Automatic reset at midnight (user's timezone)
5. **Habit marked done after notification scheduled** - Double-checks before sending

## Testing

Run `testNotifications()` in browser console to:
- Test notification permissions
- Set end of day to 30 seconds from now
- See notifications in action

## Console Logs

The system provides detailed logging:
- `📡 API Request:` - Every API call
- `✅ API Response:` - Successful responses
- `❌ API Error:` - Error details
- `⏰ Habit "X" will remind you in Y minute(s)` - Notification scheduled
- `🔔 Notification sent for "X"` - Notification triggered
- `🔄 Resetting habits for new day...` - Daily reset
- `📅 New day detected!` - Day change detected

## Data Flow

```
User marks habit done
    ↓
Frontend: markHabit() updates history + completedToday
    ↓
Backend: PUT /api/habits/:id saves to MongoDB
    ↓
Frontend: Service re-initializes with updated habits
    ↓
Service: Updates notifications (removes completed habits)
```

## Files Modified/Created

1. **Backend:**
   - `src/server.js` - Updated Habit schema, GET/PUT endpoints, added reset endpoint

2. **Frontend:**
   - `src/services/habitTrackingService.js` - NEW comprehensive tracking service
   - `src/components/HybridDashboard.js` - Integrated service, updated markHabit()

3. **Utilities:**
   - `src/utils/testNotifications.js` - Test helper function

## Next Steps

The system is fully functional. To use:
1. Start backend server: `node src/server.js`
2. Start frontend: `npm start`
3. Login and add habits
4. System automatically tracks and notifies!



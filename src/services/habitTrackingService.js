// import axios from 'axios';

// /**
//  * Comprehensive Habit Tracking Service
//  * Handles:
//  * - Auto-reset of completedToday at end of day
//  * - Browser notifications for incomplete habits
//  * - Timezone handling
//  * - Daily reset mechanism
//  */

// class HabitTrackingService {
//   constructor(api, user) {
//     this.api = api;
//     this.user = user;
//     this.timeoutRefs = [];
//     this.intervalRefs = [];
//     this.notificationPermission = null;
//   }

//   // Get today's date key in YYYY-MM-DD format
//   getTodayKey(date = new Date()) {
//     const year = date.getFullYear();
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const day = String(date.getDate()).padStart(2, '0');
//     return `${year}-${month}-${day}`;
//   }

//   // Request notification permission
//   async requestNotificationPermission() {
//     if (!('Notification' in window)) {
//       console.log('⚠️ This browser does not support notifications');
//       return false;
//     }

//     if (this.notificationPermission === 'granted') {
//       return true;
//     }

//     if (Notification.permission === 'granted') {
//       this.notificationPermission = 'granted';
//       return true;
//     }

//     if (Notification.permission !== 'denied') {
//       const permission = await Notification.requestPermission();
//       this.notificationPermission = permission;
//       return permission === 'granted';
//     }

//     return false;
//   }

//   // Send notification
//   sendNotification(habitName) {
//     if (Notification.permission === 'granted') {
//       new Notification('Habit Reminder', {
//         body: `You missed your habit "${habitName}" today — do a mini session now!`,
//         icon: '/logo192.png',
//         badge: '/logo192.png',
//         tag: `habit-reminder-${habitName}`,
//         requireInteraction: false,
//       });
//       console.log(`🔔 Notification sent for "${habitName}"`);
//     }
//   }

//   // Calculate time until end of day in user's timezone
//   getTimeUntilEndOfDay(userTimezone, typicalDayEnd) {
//     const now = new Date();
    
//     // Parse typicalDayEnd (format: "HH:MM")
//     const [hours, minutes] = typicalDayEnd.split(':').map(Number);
    
//     // Get current time in user's timezone
//     const formatter = new Intl.DateTimeFormat('en-US', {
//       timeZone: userTimezone,
//       year: 'numeric',
//       month: '2-digit',
//       day: '2-digit',
//       hour: '2-digit',
//       minute: '2-digit',
//       hour12: false
//     });
    
//     const nowInUserTz = formatter.formatToParts(now);
//     const getPart = (type) => parseInt(nowInUserTz.find(p => p.type === type).value);
    
//     const currentYear = getPart('year');
//     const currentMonth = getPart('month') - 1;
//     const currentDay = getPart('day');
//     const currentHour = getPart('hour');
//     const currentMinute = getPart('minute');
    
//     // Determine target date (today or tomorrow)
//     let targetYear = currentYear;
//     let targetMonth = currentMonth;
//     let targetDay = currentDay;
    
//     if (hours < currentHour || (hours === currentHour && minutes <= currentMinute)) {
//       // End of day has passed, use tomorrow
//       const tomorrow = new Date(currentYear, currentMonth, currentDay);
//       tomorrow.setDate(tomorrow.getDate() + 1);
//       targetYear = tomorrow.getFullYear();
//       targetMonth = tomorrow.getMonth();
//       targetDay = tomorrow.getDate();
//     }
    
//     // Find UTC time that corresponds to target time in user's timezone
//     const guessDate = new Date(Date.UTC(targetYear, targetMonth, targetDay, hours, minutes, 0));
//     let bestMatch = guessDate;
//     let bestDiff = Infinity;
    
//     // Try times within a 24-hour window
//     for (let offsetHours = -12; offsetHours <= 12; offsetHours++) {
//       const testDate = new Date(guessDate.getTime() + offsetHours * 60 * 60 * 1000);
//       const testParts = formatter.formatToParts(testDate);
//       const testYear = parseInt(testParts.find(p => p.type === 'year').value);
//       const testMonth = parseInt(testParts.find(p => p.type === 'month').value) - 1;
//       const testDay = parseInt(testParts.find(p => p.type === 'day').value);
//       const testHour = parseInt(testParts.find(p => p.type === 'hour').value);
//       const testMinute = parseInt(testParts.find(p => p.type === 'minute').value);
      
//       if (testYear === targetYear && testMonth === targetMonth && testDay === targetDay && 
//           testHour === hours && testMinute === minutes) {
//         bestMatch = testDate;
//         break;
//       }
      
//       const yearDiff = Math.abs(testYear - targetYear);
//       const monthDiff = Math.abs(testMonth - targetMonth);
//       const dayDiff = Math.abs(testDay - targetDay);
//       const hourDiff = Math.abs(testHour - hours);
//       const minuteDiff = Math.abs(testMinute - minutes);
//       const diff = yearDiff * 365 * 24 + monthDiff * 30 * 24 + dayDiff * 24 + hourDiff * 60 + minuteDiff;
      
//       if (diff < bestDiff) {
//         bestDiff = diff;
//         bestMatch = testDate;
//       }
//     }
    
//     const timeout = bestMatch.getTime() - now.getTime();
//     return Math.max(0, timeout);
//   }

//   // Check if habit is completed today
//   isCompletedToday(habit) {
//     // First check completedToday field
//     if (habit.completedToday === true) {
//       return true;
//     }
    
//     // Fallback to history check
//     const todayKey = this.getTodayKey();
//     const historyValue = habit.history?.get?.(todayKey) || habit.history?.[todayKey];
//     return historyValue === 'done' || historyValue === 'completed';
//   }

//   // Reset completedToday for all habits at end of day
//   async resetHabitsForNewDay() {
//     try {
//       console.log('🔄 Resetting habits for new day...');
      
//       // Use backend endpoint to reset all habits at once
//       const response = await this.api.post('/habits/reset-daily');
//       console.log('✅ Habits reset for new day:', response.data);
//     } catch (error) {
//       console.error('❌ Error resetting habits:', error);
//     }
//   }

//   // Set up notifications for incomplete habits
//   async setupNotifications(habits) {
//     if (!habits || habits.length === 0 || !this.user) {
//       return;
//     }

//     const hasPermission = await this.requestNotificationPermission();
//     if (!hasPermission) {
//       console.log('⚠️ Notification permission not granted');
//       return;
//     }

//     const userTimezone = this.user.userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
//     const typicalDayEnd = this.user.typicalDayEnd || '22:00';

//     console.log('✅ Notifications enabled! Setting up reminders...');

//     let notificationCount = 0;
    
//     habits.forEach(habit => {
//       const completedToday = this.isCompletedToday(habit);
//       const habitName = habit.habitName || habit.title;
//       const habitTimezone = habit.userTimezone || userTimezone;
//       const habitDayEnd = habit.typicalDayEnd || typicalDayEnd;

//       if (!completedToday) {
//         const timeout = this.getTimeUntilEndOfDay(habitTimezone, habitDayEnd);

//         if (timeout > 0) {
//           const timeoutMinutes = Math.round(timeout / 60000);
//           console.log(`⏰ Habit "${habitName}" will remind you in ${timeoutMinutes} minute(s)`);
          
//           const timeoutId = setTimeout(async () => {
//             // Double-check if habit is still not completed
//             try {
//               const response = await this.api.get('/habits');
//               const updatedHabits = response.data;
//               const updatedHabit = updatedHabits.find(h => h._id === habit._id);
              
//               if (updatedHabit && !this.isCompletedToday(updatedHabit)) {
//                 this.sendNotification(habitName);
//               } else {
//                 console.log(`✅ Habit "${habitName}" was completed, no notification needed`);
//               }
//             } catch (error) {
//               console.error(`Error checking habit status:`, error);
//               // Send notification anyway if we can't check
//               this.sendNotification(habitName);
//             }
//           }, timeout);

//           this.timeoutRefs.push(timeoutId);
//           notificationCount++;
//         }
//       } else {
//         console.log(`✅ Habit "${habitName}" already completed today`);
//       }
//     });

//     if (notificationCount === 0) {
//       console.log('🎉 All habits completed today! No reminders needed.');
//     } else {
//       console.log(`📋 ${notificationCount} reminder(s) scheduled`);
//     }
//   }

//   // Set up daily reset check (runs every minute to check if day has changed)
//   setupDailyReset() {
//     let lastResetDate = this.getTodayKey();
    
//     // Check every minute if we need to reset
//     const intervalId = setInterval(() => {
//       const todayKey = this.getTodayKey();
      
//       // If date changed, reset habits
//       if (todayKey !== lastResetDate) {
//         console.log('📅 New day detected! Resetting habits...');
//         lastResetDate = todayKey;
//         this.resetHabitsForNewDay();
        
//         // Re-initialize notifications for the new day
//         if (this.api && this.user) {
//           this.api.get('/habits')
//             .then(response => {
//               this.setupNotifications(response.data);
//             })
//             .catch(error => {
//               console.error('Error fetching habits for reset:', error);
//             });
//         }
//       }
//     }, 60 * 1000); // Check every minute
    
//     this.intervalRefs.push(intervalId);
//     console.log('⏰ Daily reset check scheduled (runs every minute)');
//   }

//   // Initialize the service
//   async initialize(habits) {
//     // Clear previous timeouts
//     this.clear();
    
//     // Set up notifications
//     await this.setupNotifications(habits);
    
//     // Set up daily reset
//     this.setupDailyReset();
//   }

//   // Clear all timeouts and intervals
//   clear() {
//     this.timeoutRefs.forEach(timeout => clearTimeout(timeout));
//     this.intervalRefs.forEach(interval => clearInterval(interval));
//     this.timeoutRefs = [];
//     this.intervalRefs = [];
//   }

//   // Update habit completion
//   async markHabitComplete(habitId, completed = true) {
//     try {
//       const todayKey = this.getTodayKey();
      
//       // Get current habit
//       const habitsResponse = await this.api.get('/habits');
//       const habit = habitsResponse.data.find(h => h._id === habitId);
      
//       if (!habit) {
//         throw new Error('Habit not found');
//       }

//       // Update history and completedToday
//       const updatedHistory = {
//         ...(habit.history || {}),
//         [todayKey]: completed ? 'done' : 'undone'
//       };

//       const updateData = {
//         history: updatedHistory,
//         completedToday: completed,
//         lastCompleted: completed ? new Date() : habit.lastCompleted
//       };

//       await this.api.put(`/habits/${habitId}`, updateData);
//       console.log(`✅ Habit completion updated: ${completed}`);
      
//       return true;
//     } catch (error) {
//       console.error('❌ Error updating habit completion:', error);
//       throw error;
//     }
//   }
// }

// export default HabitTrackingService;












































import axios from 'axios';

/**
 * HabitTrackingService
 * Handles:
 * - Auto-reset of completedToday at end of day
 * - Browser notifications for incomplete habits
 * - Timezone handling
 * - Daily reset mechanism
 * - Test mode for quick 1-minute notifications
 */
class HabitTrackingService {
  constructor(api, user, testMode = false) {
    this.api = api;
    this.user = user;
    this.testMode = testMode; // NEW: if true, notifications fire in 1 min
    this.timeoutRefs = [];
    this.intervalRefs = [];
    this.notificationPermission = null;
  }

  getTodayKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async requestNotificationPermission() {
    if (!('Notification' in window)) {
      console.log('⚠️ This browser does not support notifications');
      return false;
    }

    if (this.notificationPermission === 'granted') return true;
    if (Notification.permission === 'granted') {
      this.notificationPermission = 'granted';
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      this.notificationPermission = permission;
      return permission === 'granted';
    }

    return false;
  }

  sendNotification(habitName) {
    if (Notification.permission === 'granted') {
      new Notification('Habit Reminder', {
        body: `You missed your habit "${habitName}" today — do a mini session now!`,
        icon: '/logo192.png',
        badge: '/logo192.png',
        tag: `habit-reminder-${habitName}`,
        requireInteraction: false,
      });
      console.log(`🔔 Notification sent for "${habitName}"`);
    }
  }

  getTimeUntilEndOfDay(userTimezone, typicalDayEnd) {
    if (this.testMode) {
      // Test mode: 1 minute for quick testing
      return 60 * 1000;
    }

    const now = new Date();
    const [hours, minutes] = typicalDayEnd.split(':').map(Number);

    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: userTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });

    const nowParts = formatter.formatToParts(now);
    const getPart = (type) => parseInt(nowParts.find(p => p.type === type).value);

    const currentYear = getPart('year');
    const currentMonth = getPart('month') - 1;
    const currentDay = getPart('day');
    const currentHour = getPart('hour');
    const currentMinute = getPart('minute');

    let targetYear = currentYear;
    let targetMonth = currentMonth;
    let targetDay = currentDay;

    if (hours < currentHour || (hours === currentHour && minutes <= currentMinute)) {
      const tomorrow = new Date(currentYear, currentMonth, currentDay);
      tomorrow.setDate(tomorrow.getDate() + 1);
      targetYear = tomorrow.getFullYear();
      targetMonth = tomorrow.getMonth();
      targetDay = tomorrow.getDate();
    }

    const guessDate = new Date(Date.UTC(targetYear, targetMonth, targetDay, hours, minutes, 0));
    return guessDate.getTime() - now.getTime();
  }

  isCompletedToday(habit) {
    if (habit.completedToday === true) return true;
    const todayKey = this.getTodayKey();
    const historyValue = habit.history?.get?.(todayKey) || habit.history?.[todayKey];
    return historyValue === 'done' || historyValue === 'completed';
  }

  async resetHabitsForNewDay() {
    try {
      console.log('🔄 Resetting habits for new day...');
      await this.api.post('/habits/reset-daily');
      console.log('✅ Habits reset for new day');
    } catch (error) {
      console.error('❌ Error resetting habits:', error);
    }
  }

  async setupNotifications(habits) {
    if (!habits || habits.length === 0 || !this.user) return;

    const hasPermission = await this.requestNotificationPermission();
    if (!hasPermission) {
      console.log('⚠️ Notification permission not granted');
      return;
    }

    const userTimezone = this.user.userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const typicalDayEnd = this.user.typicalDayEnd || '22:00';

    console.log('✅ Notifications enabled! Setting up reminders...');

    let notificationCount = 0;

    habits.forEach(habit => {
      const completedToday = this.isCompletedToday(habit);
      const habitName = habit.habitName || habit.title;
      const habitTimezone = habit.userTimezone || userTimezone;
      const habitDayEnd = habit.typicalDayEnd || typicalDayEnd;

      if (!completedToday) {
        const timeout = this.getTimeUntilEndOfDay(habitTimezone, habitDayEnd);

        if (timeout > 0) {
          const timeoutMinutes = Math.round(timeout / 60000);
          console.log(`⏰ Habit "${habitName}" will remind you in ${timeoutMinutes} minute(s)`);

          const timeoutId = setTimeout(async () => {
            try {
              const response = await this.api.get('/habits');
              const updatedHabits = response.data;
              const updatedHabit = updatedHabits.find(h => h._id === habit._id);

              if (updatedHabit && !this.isCompletedToday(updatedHabit)) {
                this.sendNotification(habitName);
              } else {
                console.log(`✅ Habit "${habitName}" completed, no notification needed`);
              }
            } catch (error) {
              console.error('Error checking habit status:', error);
              this.sendNotification(habitName);
            }
          }, timeout);

          this.timeoutRefs.push(timeoutId);
          notificationCount++;
        }
      } else {
        console.log(`✅ Habit "${habitName}" already completed today`);
      }
    });

    if (notificationCount === 0) {
      console.log('🎉 All habits completed today! No reminders needed.');
    } else {
      console.log(`📋 ${notificationCount} reminder(s) scheduled`);
    }
  }

  setupDailyReset() {
    let lastResetDate = this.getTodayKey();

    const intervalId = setInterval(() => {
      const todayKey = this.getTodayKey();
      if (todayKey !== lastResetDate) {
        console.log('📅 New day detected! Resetting habits...');
        lastResetDate = todayKey;
        this.resetHabitsForNewDay();

        if (this.api && this.user) {
          this.api.get('/habits')
            .then(response => this.setupNotifications(response.data))
            .catch(error => console.error('Error fetching habits for reset:', error));
        }
      }
    }, 60 * 1000);

    this.intervalRefs.push(intervalId);
    console.log('⏰ Daily reset check scheduled (runs every minute)');
  }

  async initialize(habits) {
    this.clear();
    await this.setupNotifications(habits);
    this.setupDailyReset();
  }

  clear() {
    this.timeoutRefs.forEach(timeout => clearTimeout(timeout));
    this.intervalRefs.forEach(interval => clearInterval(interval));
    this.timeoutRefs = [];
    this.intervalRefs = [];
  }

  async markHabitComplete(habitId, completed = true) {
    try {
      const todayKey = this.getTodayKey();
      const habitsResponse = await this.api.get('/habits');
      const habit = habitsResponse.data.find(h => h._id === habitId);
      if (!habit) throw new Error('Habit not found');

      const updatedHistory = {
        ...(habit.history || {}),
        [todayKey]: completed ? 'done' : 'undone'
      };

      const updateData = {
        history: updatedHistory,
        completedToday: completed,
        lastCompleted: completed ? new Date() : habit.lastCompleted
      };

      await this.api.put(`/habits/${habitId}`, updateData);
      console.log(`✅ Habit completion updated: ${completed}`);
      return true;
    } catch (error) {
      console.error('❌ Error updating habit completion:', error);
      throw error;
    }
  }
}

export default HabitTrackingService;


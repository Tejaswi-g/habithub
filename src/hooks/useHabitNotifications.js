import { useEffect, useRef } from 'react';

/**
 * Custom hook to handle habit completion notifications
 * @param {Array} habits - Array of habit objects
 * @param {Object} user - User object with userTimezone and typicalDayEnd
 */
export function useHabitNotifications(habits, user) {
  const timeoutRefs = useRef([]);

  // Helper function to get today's date key
  const getTodayKey = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Helper function to check if habit is completed today
  const isCompletedToday = (habit) => {
    const todayKey = getTodayKey();
    const historyValue = habit.history?.[todayKey];
    return historyValue === 'done' || historyValue === 'completed';
  };

  // Request notification permission
  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  };

  // Send notification if permission is granted
  const sendNotification = (habitName) => {
    if (Notification.permission === 'granted') {
      new Notification('Habit Reminder', {
        body: `You missed your habit "${habitName}" today — do a mini session now!`,
        icon: '/logo192.png',
        badge: '/logo192.png',
        tag: `habit-reminder-${habitName}`,
        requireInteraction: false,
      });
    }
  };

  // Calculate end of day time in user's timezone
  const getEndOfDayTime = (userTimezone, typicalDayEnd) => {
    const now = new Date();
    
    // Parse typicalDayEnd (format: "HH:MM")
    const [hours, minutes] = typicalDayEnd.split(':').map(Number);
    
    // Get current time components in user's timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: userTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    
    const nowInUserTz = formatter.formatToParts(now);
    const getPart = (type) => parseInt(nowInUserTz.find(p => p.type === type).value);
    
    const currentYear = getPart('year');
    const currentMonth = getPart('month') - 1;
    const currentDay = getPart('day');
    const currentHour = getPart('hour');
    const currentMinute = getPart('minute');
    
    // Determine target date (today or tomorrow)
    let targetYear = currentYear;
    let targetMonth = currentMonth;
    let targetDay = currentDay;
    
    if (hours < currentHour || (hours === currentHour && minutes <= currentMinute)) {
      // End of day has passed, use tomorrow
      const tomorrow = new Date(currentYear, currentMonth, currentDay);
      tomorrow.setDate(tomorrow.getDate() + 1);
      targetYear = tomorrow.getFullYear();
      targetMonth = tomorrow.getMonth();
      targetDay = tomorrow.getDate();
    }
    
    // Create date representing the target time in user's timezone
    // We need to find what UTC timestamp corresponds to this local time in user's timezone
    // Strategy: Create dates and test which one displays as our target time in user's timezone
    
    // Start with a reasonable guess based on timezone offset
    const guessDate = new Date(Date.UTC(targetYear, targetMonth, targetDay, hours, minutes, 0));
    
    // Try to find the correct UTC time by iterating
    let bestMatch = guessDate;
    let bestDiff = Infinity;
    
    // Try times within a 24-hour window
    for (let offsetHours = -12; offsetHours <= 12; offsetHours++) {
      const testDate = new Date(guessDate.getTime() + offsetHours * 60 * 60 * 1000);
      const testParts = formatter.formatToParts(testDate);
      const testYear = parseInt(testParts.find(p => p.type === 'year').value);
      const testMonth = parseInt(testParts.find(p => p.type === 'month').value) - 1;
      const testDay = parseInt(testParts.find(p => p.type === 'day').value);
      const testHour = parseInt(testParts.find(p => p.type === 'hour').value);
      const testMinute = parseInt(testParts.find(p => p.type === 'minute').value);
      
      // Check if this matches our target date and time
      if (testYear === targetYear && testMonth === targetMonth && testDay === targetDay && 
          testHour === hours && testMinute === minutes) {
        bestMatch = testDate;
        break;
      }
      
      // Calculate how close we are
      const yearDiff = Math.abs(testYear - targetYear);
      const monthDiff = Math.abs(testMonth - targetMonth);
      const dayDiff = Math.abs(testDay - targetDay);
      const hourDiff = Math.abs(testHour - hours);
      const minuteDiff = Math.abs(testMinute - minutes);
      const diff = yearDiff * 365 * 24 + monthDiff * 30 * 24 + dayDiff * 24 + hourDiff * 60 + minuteDiff;
      
      if (diff < bestDiff) {
        bestDiff = diff;
        bestMatch = testDate;
      }
    }
    
    // If we found a perfect match, use it; otherwise use the best approximation
    const finalDate = bestMatch;
    
    // Calculate timeout (milliseconds until end of day)
    const timeout = finalDate.getTime() - now.getTime();
    
    return Math.max(0, timeout);
  };

  useEffect(() => {
    // Clear previous timeouts
    timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
    timeoutRefs.current = [];

    // Only set up notifications if we have habits and user data
    if (!habits || habits.length === 0 || !user) {
      return;
    }

    const userTimezone = user.userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const typicalDayEnd = user.typicalDayEnd || '22:00';

    // Request notification permission
    requestNotificationPermission().then(hasPermission => {
      if (!hasPermission) {
        console.log('⚠️ Notification permission not granted');
        return;
      }

      console.log('✅ Notifications enabled! Setting up reminders...');

      // Set up notification timeout for each habit
      let notificationCount = 0;
      habits.forEach(habit => {
        // Check if habit is completed today
        const completedToday = isCompletedToday(habit);
        const habitName = habit.habitName || habit.title;

        if (!completedToday) {
          // Calculate timeout for end of day
          const timeout = getEndOfDayTime(userTimezone, typicalDayEnd);

          if (timeout > 0) {
            const timeoutMinutes = Math.round(timeout / 60000);
            console.log(`⏰ Habit "${habitName}" will remind you in ${timeoutMinutes} minute(s)`);
            
            const timeoutId = setTimeout(() => {
              // Double-check if habit is still not completed
              if (!isCompletedToday(habit)) {
                sendNotification(habitName);
                console.log(`🔔 Notification sent for "${habitName}"`);
              } else {
                console.log(`✅ Habit "${habitName}" was completed, no notification needed`);
              }
            }, timeout);

            timeoutRefs.current.push(timeoutId);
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
    });

    // Cleanup function
    return () => {
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
    };
  }, [habits, user]);

  // Return utility functions for manual use if needed
  return {
    requestNotificationPermission,
    sendNotification,
    isCompletedToday
  };
}

/**
 * Simple test function for habit notifications
 * Run this in the browser console on your dashboard page
 */
export function testNotifications() {
  console.log('🧪 Testing Habit Notifications...');
  
  // 1. Check if notifications are supported
  if (!('Notification' in window)) {
    console.error('❌ This browser does not support notifications');
    return;
  }
  
  // 2. Request permission if needed
  if (Notification.permission === 'default') {
    console.log('📢 Requesting notification permission...');
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        console.log('✅ Permission granted!');
        testNotifications();
      } else {
        console.error('❌ Permission denied');
      }
    });
    return;
  }
  
  if (Notification.permission !== 'granted') {
    console.error('❌ Notification permission denied. Please enable in browser settings.');
    return;
  }
  
  // 3. Check user data
  const userData = localStorage.getItem('user');
  if (!userData) {
    console.error('❌ No user found. Please log in first.');
    return;
  }
  
  const user = JSON.parse(userData);
  console.log('👤 User:', user.username);
  console.log('🌍 Timezone:', user.userTimezone || 'Not set (will use browser default)');
  console.log('⏰ Day End:', user.typicalDayEnd || '22:00 (default)');
  
  // 4. Set end of day to 30 seconds from now for quick test
  const now = new Date();
  const future = new Date(now.getTime() + 30 * 1000); // 30 seconds
  const hours = String(future.getHours()).padStart(2, '0');
  const minutes = String(future.getMinutes()).padStart(2, '0');
  const timeString = `${hours}:${minutes}`;
  
  console.log(`⏰ Setting end of day to: ${timeString} (30 seconds from now)`);
  
  // 5. Update user profile
  const token = localStorage.getItem('token');
  
  fetch('http://localhost:5000/api/user/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      username: user.username,
      email: user.email,
      phone: user.phone,
      userTimezone: user.userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      typicalDayEnd: timeString
    })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success) {
      localStorage.setItem('user', JSON.stringify(data.user));
      console.log('✅ Profile updated!');
      console.log('🔄 Reloading page in 1 second...');
      console.log('⏳ Wait 30 seconds and you should get a notification for incomplete habits!');
      setTimeout(() => window.location.reload(), 1000);
    } else {
      console.error('❌ Failed to update profile:', data.message);
    }
  })
  .catch(err => {
    console.error('❌ Error:', err);
  });
}

// Make it available globally for easy access
if (typeof window !== 'undefined') {
  window.testNotifications = testNotifications;
}





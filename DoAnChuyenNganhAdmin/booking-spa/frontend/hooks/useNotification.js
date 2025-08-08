import PushNotification from "react-native-push-notification";
import { useEffect } from "react";

const useNotification = () => {
  // Configure the notification
  useEffect(() => {
    PushNotification.configure({
      onNotification: function (notification) {
        console.log("Notification received:", notification);
      },
      requestPermissions: true,
    });
  }, []);

  // Function to schedule a notification
  const scheduleNotification = (time, message) => {
    const [hour, minute] = time.split(":");

    // Calculate the date for the notification
    const now = new Date();
    const notificationDate = new Date();
    notificationDate.setHours(parseInt(hour), parseInt(minute), 0, 0);

    // If the time is in the past for today, schedule it for tomorrow
    if (notificationDate <= now) {
      notificationDate.setDate(notificationDate.getDate() + 1);
    }

    PushNotification.localNotificationSchedule({
      message,
      date: notificationDate,
    });
  };

  return { scheduleNotification };
};

export default useNotification;

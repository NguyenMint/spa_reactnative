import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { IPConfig } from "../config";
import moment from "moment";
import mergeDateAndTime from "../util/mergeTime";

const TimeSlotSelectionScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { service, user } = route.params; // Get selected service and user from route params

  const [timeSlots, setTimeSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(moment().format("YYYY-MM-DD")); // Default to today's date

  // Fetch available time slots for the selected service
  useEffect(() => {
    const fetchTimeSlots = async () => {
      try {
        const response = await fetch(
          `http://${IPConfig}:5500/api/auth/availableSlots?serviceId=${service.ServiceID}`
        );
        if (!response.ok) throw new Error("Failed to fetch time slots");

        const data = await response.json();
        setTimeSlots(
          data.filter((slot) =>
            moment(mergeDateAndTime(slot.DateSlot, slot.StartTime)).isAfter(moment())
          )
        ); // Filter available slots
      } catch (err) {
        setError(err.message); // Handle errors
      } finally {
        setLoading(false); // Set loading state to false once data is fetched
      }
    };

    fetchTimeSlots();
  }, [service.ServiceID]);

  const handleDateSelection = (date) => {
    setSelectedDate(date);
  };

  const handleTimeSlotSelection = (slot) => {
    Alert.alert(
      "Time Slot Selected",
      `You selected ${moment(slot.DateSlot).format("DD/MM/YYYY")} from ${slot.StartTime} to ${slot.EndTime}`
    );
  };

  const renderDatePicker = () => {
    const days = Array.from({ length: 7 }, (_, i) =>
      moment().add(i, "days").format("YYYY-MM-DD")
    );

    return (
      <FlatList
        data={days}
        horizontal
        keyExtractor={(item) => item}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.dateCard,
              selectedDate === item && styles.selectedDateCard,
            ]}
            onPress={() => handleDateSelection(item)}
          >
            <Text
              style={[
                styles.dateText,
                selectedDate === item && styles.selectedDateText,
              ]}
            >
              {moment(item).format("DD MMM")}
            </Text>
          </TouchableOpacity>
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.datePickerContainer}
      />
    );
  };

  const renderTimeSlotsForSelectedDate = () => {
    const filteredSlots = timeSlots.filter(
      (slot) => moment(slot.DateSlot).format("YYYY-MM-DD") === selectedDate
    );

    if (filteredSlots.length === 0) {
      return <Text style={styles.noSlotsText}>No time slots available for this date.</Text>;
    }

    return (
      <FlatList
        data={filteredSlots}
        keyExtractor={(item) => item.TimeSlotID.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.timeSlotCard}
            onPress={() => handleTimeSlotSelection(item)}
          >
            <Text style={styles.timeSlotText}>
              {item.StartTime} to {item.EndTime}
            </Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContainer}
      />
    );
  };

  if (loading) return <ActivityIndicator size="large" color="#007bff" />; // Show loading indicator
  if (error) return <Text>Error: {error}</Text>; // Show error message

  return (
    <View style={styles.container}>
      <Text style={styles.headerText}>Select a Date</Text>
      {renderDatePicker()}
      <Text style={styles.headerText}>Available Time Slots</Text>
      {renderTimeSlotsForSelectedDate()}
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
      flex: 1,
      padding: 20,
      backgroundColor: "#f8f8f8",
    },
    headerText: {
      fontSize: 18,
      fontWeight: "bold",
      marginBottom: 10,
    },
    datePickerContainer: {
      marginBottom: 20,
    },
    dateCard: {
      backgroundColor: "#f0f0f0",
      borderRadius: 8,
      width: 80, 
      height: 50, 
      justifyContent: "center",
      alignItems: "center",
      marginHorizontal: 5,
    },
    selectedDateCard: {
      backgroundColor: "#007bff",
    },
    dateText: {
      color: "#000",
      fontSize: 14,
    },
    selectedDateText: {
      color: "#fff",
      fontWeight: "bold",
    },
    timeSlotCard: {
      backgroundColor: "#007bff",
      borderRadius: 8,
      padding: 15,
      marginBottom: 10,
    },
    timeSlotText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "500",
    },
    noSlotsText: {
      fontSize: 16,
      color: "#555",
      textAlign: "center",
      marginTop: 20,
    },
    listContainer: {
      paddingBottom: 30,
    },
  });
  

export default TimeSlotSelectionScreen;

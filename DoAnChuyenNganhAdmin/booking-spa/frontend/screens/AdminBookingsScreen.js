import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import {
  StyleSheet,
  View,
  FlatList,
  Text,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Modal,
} from "react-native";
import { IPConfig } from "../config";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import Ionicons from "@expo/vector-icons/Ionicons";
import moment from "moment";
import mergeDateAndTime from "../util/mergeTime";
import statusMapping from "../util/status";

const AdminBookingsScreen = () => {
  const navigation = useNavigation();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchServerTime = async () => {
    const response = await fetch(`http://${IPConfig}:5500/api/server/time`);
    const data = await response.json();
    return moment(data.localTimeISO);
  };
  // Set up header options
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Quản lý lịch hẹn",
      headerTitleStyle: styles.headerTitle,
      headerStyle: styles.header,
      headerRight: () => (
        <Ionicons
          name="notifications-outline"
          size={24}
          color="black"
          style={styles.headerIcon}
        />
      ),
    });
  }, [navigation]);
  // Fetch bookings from the API
  const fetchBookings = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://${IPConfig}:5500/api/auth/bookings`);
      const data = await response.json();

      setBookings(data.solution);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      Alert.alert("Error", "Failed to fetch bookings");
    } finally {
      setLoading(false);
    }
  };
  // Update overdue bookings
  const updateOverdueBookings = async () => {
    if (!bookings.length) return;
    const currentTime = moment(await fetchServerTime());

    const overdueUpdates = bookings.filter((booking) => {
      const appointmentTime = mergeDateAndTime(
        booking.DateSlot,
        booking.StartTime
      );
      return (
        booking.Status === 1 &&
        currentTime.diff(appointmentTime, "minutes") > 15 // Overdue by 15 minutes
      );
    });

    if (!overdueUpdates.length) return;

    try {
      const updatedBookings = await Promise.all(
        overdueUpdates.map(async (booking) => {
          const response = await fetch(
            `http://${IPConfig}:5500/api/auth/bookings/${booking.AppointmentID}`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ Status: 4 }), // Set status to overdue (4)
            }
          );
          if (response.ok) {
            return { ...booking, Status: 4 }; // Update locally
          } else {
            console.error(`Failed to update booking ${booking.AppointmentID}`);
            return booking;
          }
        })
      );

      // Merge updated bookings into state
      setBookings((prev) =>
        prev.map(
          (booking) =>
            updatedBookings.find(
              (u) => u.AppointmentID === booking.AppointmentID
            ) || booking
        )
      );
    } catch (error) {
      console.error("Error updating overdue bookings:", error);
    }
  };

  // Update booking status
  const updateBookingStatus = async (booking, newStatus) => {
    setUpdating(true);
    try {
      const response = await fetch(
        `http://${IPConfig}:5500/api/auth/bookings/${booking.AppointmentID}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ Status: newStatus }),
        }
      );
      if (!response.ok) throw new Error("Failed to update booking");

      // if (newStatus === 2) {
      //   const emailResponse = await fetch(
      //     `http://${IPConfig}:5500/api/auth/send`,
      //     {
      //       method: "POST",
      //       headers: { "Content-Type": "application/json" },
      //       body: JSON.stringify({
      //         booking: booking,
      //       }),
      //     }
      //   );

      //   if (!emailResponse.ok) {
      //     console.error("Failed to send email notification");
      //   } else {
      //     console.log("Email notification sent successfully");
      //   }
      // }

      Alert.alert("Thành công", "Cập nhật trạng thái thành công!");
      fetchBookings(); // Refresh bookings
    } catch (error) {
      console.error("Error updating booking:", error);
      Alert.alert("Error", "Failed to update booking status");
    } finally {
      setUpdating(false);
      setModalVisible(false); // Close modal
    }
  };

  // Handle status change action
  const handleStatusChange = (booking, newStatus) => {
    Alert.alert(
      "Confirm Action",
      `Are you sure you want to change the status to ${
        newStatus === 2
          ? "Xác nhận lịch"
          : newStatus === 3
          ? "Hoàn thành"
          : newStatus === 4
          ? "Hủy"
          : ""
      }?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes",
          onPress: () => updateBookingStatus(booking, newStatus),
        },
      ]
    );
  };

  const openActionsModal = (booking) => {
    setSelectedBooking(booking);
    setModalVisible(true);
  };

  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [])
  );

  useEffect(() => {
    if (bookings.length) updateOverdueBookings();
  }, [bookings]);

  const renderBookingItem = ({ item }) => {
    const statusInfo = statusMapping[item.Status] || {
      text: "Unknown",
      color: "#000",
    };

    return (
      <View style={styles.bookingItem}>
        <Text style={styles.title}>{item.CustomerName}</Text>
        <Text style={styles.details}>
          Dịch vụ: {item.ServiceName} | Giá: {item.Price}
        </Text>
        <Text style={styles.details}>
          Thời gian: {item.DateSlot} {item.StartTime}
        </Text>
        <Text style={[styles.details]}>
          Trạng thái:{" "}
          <Text style={[styles.details, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
        </Text>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => openActionsModal(item)}
        >
          <Text style={styles.actionButtonText}>Actions</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.AppointmentID.toString()}
          renderItem={renderBookingItem}
        />
      )}

      {/* Modal for actions */}
      {modalVisible && selectedBooking && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Quản lý đặt lịch</Text>
              <Text style={styles.modalDetails}>
                Tên khách: {selectedBooking.CustomerName}
              </Text>
              <Text style={styles.modalDetails}>
                Dịch vụ: {selectedBooking.ServiceName}
              </Text>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => handleStatusChange(selectedBooking, 2)}
              >
                <Text style={styles.buttonText}>Xác nhận lịch đặt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.completeButton]}
                onPress={() => handleStatusChange(selectedBooking, 3)}
              >
                <Text style={styles.buttonText}>Hoàn thành</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => handleStatusChange(selectedBooking, 4)}
              >
                <Text style={styles.buttonText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

export default AdminBookingsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#fff",
  },
  bookingItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
  },
  details: {
    fontSize: 14,
    color: "#555",
  },
  actionButton: {
    marginTop: 8,
    padding: 10,
    backgroundColor: "#007bff",
    borderRadius: 5,
  },
  actionButtonText: {
    color: "#fff",
    textAlign: "center",
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    width: "80%",
    padding: 20,
    backgroundColor: "#fff",
    borderRadius: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
  },
  modalDetails: {
    // fontWeight: "bold",
    fontSize: 16,
    marginBottom: 15,
  },
  modalButton: {
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
  },
  confirmButton: {
    backgroundColor: "#28a745",
  },
  completeButton: {
    backgroundColor: "#17a2b8",
  },
  cancelButton: {
    backgroundColor: "#dc3545",
  },
  modalCloseButton: {
    marginTop: 10,
    alignSelf: "center",
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
  },
  closeButtonText: {
    color: "#007bff",
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "black",
  },
  headerIcon: {
    marginRight: 12,
  },
  infoText: {
    fontSize: 16,
    color: "#333",
    marginBottom: 20,
    fontWeight: "500",
    textAlign: "center", // Center-align the text
  },
});

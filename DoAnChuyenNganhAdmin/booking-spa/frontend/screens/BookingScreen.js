import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
} from "react-native";
import {
  useRoute,
  useNavigation,
  useFocusEffect,
} from "@react-navigation/native";
import { IPConfig } from "../config";
import moment from "moment";
import mergeDateAndTime from "../util/mergeTime";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

const BookingScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = route.params || {}; // User info passed from route parameters

  // State variables
  const [services, setServices] = useState([]);
  const [availableSlots, setAvailableSlots] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState();
  const [showModal, setShowModal] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhoneNumber, setNewCustomerPhoneNumber] = useState("");
  const [isPhoneChecked, setIsPhoneChecked] = useState(false);
  const [existingUserID, setExistingUserID] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);

  // Fetch the current server time from the backend
  const fetchServerTime = async () => {
    const response = await fetch(`http://${IPConfig}:5500/api/server/time`);
    const data = await response.json();
    return moment(data.localTimeISO);
  };
  // Set up the header for the screen
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: `Danh sách dịch vụ ngày ${moment(currentTime).format("DD/MM")}`,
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
  }, [navigation, currentTime]);
  const fetchServices = async () => {
    try {
      const serverTime = moment(await fetchServerTime()); // Fetch and set server time
      setCurrentTime(serverTime.toISOString());

      const response = await fetch(`http://${IPConfig}:5500/api/auth/service`);
      if (!response.ok) throw new Error("Failed to fetch services");

      const data = await response.json();
      setServices(data.solution); // Set available services

      // Fetch available time slots for each service
      const slotPromises = data.solution.map(async (service) => {
        const slotResponse = await fetch(
          `http://${IPConfig}:5500/api/auth/availableSlots?serviceId=${service.ServiceID}`
        );
        const slotData = await slotResponse.json();

        return { serviceId: service.ServiceID, slots: slotData };
      });

      // Map available slots to services
      const slots = await Promise.all(slotPromises);
      const slotsMap = slots.reduce((acc, { serviceId, slots }) => {
        acc[serviceId] = slots;
        return acc;
      }, {});
      // console.log(slotsMap);

      setAvailableSlots(slotsMap); // Set available slots for each service
    } catch (err) {
      setError(err.message); // Handle errors
    } finally {
      setLoading(false); // Set loading state to false once data is fetched
    }
  };
  // Fetch services and available slots when the component mounts
  // useEffect(() => {
  //   fetchServices();
  // }, []);
  useFocusEffect(
    useCallback(() => {
      fetchServices();
    }, [])
  );
  // Handle booking initiation for a selected service and time slot
  const handleBooking = async (service, timeSlot) => {
    if (user.Role == 1) {
      // If the user is an admin, show the modal for customer info
      setSelectedService(service);
      setSelectedTimeSlot(timeSlot);
      setShowModal(true);
    } else {
      // If the user is not an admin, create an appointment directly
      const appointmentData = {
        UserID: user.UserID,
        ServiceID: service.ServiceID,
        DateSlot: moment(timeSlot.DateSlot).format("YYYY-MM-DD"),
        StartTime: timeSlot.StartTime,
        TimeSlotID: timeSlot.TimeSlotID,
        Status: 1,
        BookedByEmployeeID: null,
      };

      try {
        const response = await fetch(
          `http://${IPConfig}:5500/api/user/appointments`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(appointmentData),
          }
        );

        if (!response.ok) throw new Error("Failed to book appointment");

        Alert.alert("Thành công", "Đặt lịch thành công!");
      } catch (error) {
        Alert.alert("Error1", error.message);
      }
    }
  };

  // Check if a phone number already exists in the system
  const checkPhoneNumber = async () => {
    try {
      const response = await fetch(
        `http://${IPConfig}:5500/api/auth/findUserByPhoneNumber?phone=${newCustomerPhoneNumber}`
      );
      if (!response.ok) throw new Error("Failed to check phone number");

      const data = await response.json();
      setExistingUserID(data.exists ? data.user : null);
      setIsPhoneChecked(true);
    } catch (error) {
      Alert.alert("Error11", error.message);
    }
  };

  // Handle booking for an existing customer
  const handleExistingCustomerBooking = async () => {
    const appointmentData = {
      UserID: existingUserID.UserID,
      ServiceID: selectedService.ServiceID,
      DateSlot: moment(selectedTimeSlot.DateSlot).format("YYYY-MM-DD"),
      StartTime: selectedTimeSlot.StartTime,
      TimeSlotID: selectedTimeSlot.TimeSlotID,
      Status: 1,
      BookedByEmployeeID: user.UserID,
    };
    try {
      const response = await fetch(
        `http://${IPConfig}:5500/api/user/appointments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(appointmentData),
        }
      );
      if (!response.ok)
        throw new Error("Đặt lịch thất bại. Vui lòng kiểm tra lại.");

      Alert.alert("Thành công", "Bạn đã đặt lịch thành công!");
      resetModal(); // Reset modal state after successful booking

      navigation.navigate("Home", { reload: true }); // Navigate back to the admin bookings screen
    } catch (error) {
      Alert.alert("Error113", error.message);
    }
  };

  // Handle booking for a new customer (create user and book appointment)
  const handleNewCustomerBooking = async () => {
    try {
      const userResponse = await fetch(
        `http://${IPConfig}:5500/api/auth/addUser`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            FullName: newCustomerName,
            PhoneNumber: newCustomerPhoneNumber,
            Username: newCustomerPhoneNumber,
            Password: "asd", // Default password for new customers
          }),
        }
      );

      if (!userResponse.ok) throw new Error("Failed to create new user");

      const userData = await userResponse.json();

      // Booking for the new user
      const appointmentData = {
        UserID: userData.UserID, // Use the new UserID
        ServiceID: selectedService.ServiceID,
        DateSlot: moment(selectedTimeSlot.DateSlot).format("YYYY-MM-DD"),
        StartTime: selectedTimeSlot.StartTime,
        TimeSlotID: selectedTimeSlot.TimeSlotID,
        Status: 1,
        BookedByEmployeeID: user.UserID,
      };

      const appointmentResponse = await fetch(
        `http://${IPConfig}:5500/api/user/appointments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(appointmentData),
        }
      );

      if (!appointmentResponse.ok)
        throw new Error("Failed to book appointment for new user");

      Alert.alert("Thành công", "Đặt lịch thành công cho khách hàng mới!");
      resetModal();

      navigation.navigate("Home", { reload: true });
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  // Reset the modal state
  const resetModal = () => {
    setNewCustomerPhoneNumber("");
    setNewCustomerName("");
    setIsPhoneChecked(false);
    setExistingUserID(null);
    setShowModal(false);
  };

  // Render each service item in the list
  const renderServiceItem = ({ item }) => {
    const slots = availableSlots[item.ServiceID]; // Get available slots for the current service
    const filteredSlots = Array.isArray(slots)
      ? slots.filter((slot) => {
          const slotDateTime = mergeDateAndTime(slot.DateSlot, slot.StartTime);
          return slot.IsAvailable >= 1 && slotDateTime > currentTime; // Filter available slots
        })
      : [];

    const formattedPrice = new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      minimumFractionDigits: 0,
    }).format(item.Price);
    return (
      <View style={styles.serviceCard}>
        <Text style={styles.serviceName}>{item.ServiceName}</Text>
        <Text style={styles.servicePrice}>Price: {formattedPrice}</Text>
        <Text style={styles.timeSlotHeader}>Available Time Slots:</Text>
        {filteredSlots.length > 0 ? (
          <FlatList
            data={filteredSlots}
            keyExtractor={(slot) => `${item.ServiceID}-${slot.TimeSlotID}`}
            renderItem={({ item: slot }) => (
              <TouchableOpacity
                style={styles.timeSlotButton}
                onPress={() => {
                  handleBooking(item, slot);
                }} // Handle booking when a slot is selected
              >
                <View>
                  <Text style={styles.timeSlotButtonText}>
                    {moment(slot.StartTime, "HH:mm:ss").format("HH:mm")}
                  </Text>
                  <Text style={styles.slotText}>
                    {`Còn chỗ: ${slot.IsAvailable}`}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            horizontal
          />
        ) : (
          <Text style={styles.noSlotsText}>No available slots.</Text>
        )}
      </View>
    );
  };

  if (loading) return <ActivityIndicator size="large" color="#007bff" />; // Show loading indicator while data is being fetched
  if (error) return <Text>Error: {error}</Text>; // Show error message if there's an issue with fetching data

  return (
    <View style={styles.container}>
      <FlatList
        data={services}
        keyExtractor={(item) => item.ServiceID.toString()}
        renderItem={renderServiceItem}
        contentContainerStyle={styles.listContainer}
      />
      {showModal && (
        <Modal
          transparent
          animationType="slide"
          visible={showModal}
          onRequestClose={resetModal}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              {!isPhoneChecked ? (
                <>
                  <Text style={styles.modalTitle}>Enter Phone Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Customer Phone"
                    value={newCustomerPhoneNumber}
                    onChangeText={setNewCustomerPhoneNumber}
                    keyboardType="default"
                  />
                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={checkPhoneNumber}
                  >
                    <Text style={styles.submitText}>Check Phone</Text>
                  </TouchableOpacity>
                </>
              ) : existingUserID ? (
                <>
                  <Text style={styles.infoText}>
                    Đặt lịch cho khách: {"\n" + existingUserID.FullName}.
                  </Text>
                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={handleExistingCustomerBooking}
                  >
                    <Text style={styles.submitText}>Confirm Booking</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={styles.modalTitle}>Enter Customer Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Customer Name"
                    value={newCustomerName}
                    onChangeText={setNewCustomerName}
                    keyboardType="default"
                  />
                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={handleNewCustomerBooking}
                  >
                    <Text style={styles.submitText}>
                      Create Customer & Book
                    </Text>
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={resetModal}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};
export default BookingScreen;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f8f8f8",
  },
  listContainer: {
    paddingBottom: 30,
  },
  serviceCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    marginBottom: 15,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  serviceName: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#007bff",
    marginBottom: 12,
  },
  timeSlotHeader: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginVertical: 8,
  },
  timeSlotButton: {
    backgroundColor: "#007bff",
    padding: 10,
    marginRight: 10,
    borderRadius: 5,
  },
  timeSlotButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center", // Center-align the text for better appearance
    marginVertical: 2, // Add margin for spacing between lines
  },
  slotText: {
    color: "#fff",
    fontSize: 11, // Smaller font size for the slot text
    fontWeight: "500",
    textAlign: "center",
    marginVertical: 2, // Add margin for spacing between lines
  },

  noSlotsText: {
    fontSize: 14,
    color: "#999",
    marginTop: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    width: "80%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#333",
  },
  input: {
    width: "100%",
    height: 40,
    borderColor: "#ccc",
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    marginBottom: 20,
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: "#28a745",
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
    width: "100%",
    alignItems: "center",
  },
  submitText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  cancelButton: {
    backgroundColor: "#dc3545",
    padding: 10,
    borderRadius: 5,
    width: "100%",
    alignItems: "center",
  },
  cancelText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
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
  header: {
    backgroundColor: "#E8E8E8",
    height: 110,
  },
});

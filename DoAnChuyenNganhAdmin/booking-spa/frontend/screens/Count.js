import React, { useCallback, useLayoutEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { IPConfig } from "../config";
import Ionicons from "@expo/vector-icons/Ionicons";

const CountScreen = () => {
  const [bookingStats, setBookingStats] = useState([]);
  const [filteredStats, setFilteredStats] = useState([]); // Filtered data
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState(""); // Search query state
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Thống kê Người dùng",
      headerTitleStyle: styles.headerTitle,
      headerStyle: styles.header,
      
    });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const fetchBookingStats = async () => {
        setLoading(true);
        try {
          const response = await fetch(
            `http://${IPConfig}:5500/api/auth/customer-bookings`
          );
          if (!response.ok) throw new Error("Failed to fetch booking stats");
          const data = await response.json();
          setBookingStats(data.user);
          setFilteredStats(data.user); // Initially, show all users
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      };

      fetchBookingStats();
    }, [])
  );

  const handleSearch = (query) => {
    setSearchQuery(query);
    const filtered = bookingStats.filter((item) =>
      item.fullname.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredStats(filtered);
  };

  const renderBookingItem = ({ item }) => (
    <View style={styles.bookingCard}>
      <Text style={styles.customerId}>
        Tên Khách hàng: {item.userid} - {item.fullname}
      </Text>
      <Text style={styles.bookingCount}>
        Số lần đặt thành công: {item.BookingCount}
      </Text>
    </View>
  );

  if (loading) return <ActivityIndicator size="large" color="#007bff" />;
  if (error) return <Text>Error: {error}</Text>;

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <TextInput
        style={styles.searchInput}
        placeholder="Tìm kiếm theo tên..."
        value={searchQuery}
        onChangeText={handleSearch}
      />
      {/* Filtered List */}
      <FlatList
        data={filteredStats}
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderBookingItem}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

export default CountScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f8f8f8",
  },
  searchInput: {
    height: 40,
    borderColor: "#ccc",
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 15,
    paddingHorizontal: 10,
    backgroundColor: "#fff",
  },
  listContainer: {
    paddingBottom: 30,
  },
  bookingCard: {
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
  customerId: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  bookingCount: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#007bff",
    marginTop: 8,
  },
  header: {
    backgroundColor: "#E8E8E8",
    height: 110,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "black",
  },
  headerIcon: {
    marginRight: 12,
  },
});

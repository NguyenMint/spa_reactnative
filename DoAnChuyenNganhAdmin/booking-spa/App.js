import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import StackNavigator from "./frontend/navigation/StackNavigator";
import LoginScreen from "./frontend/screens/LoginScreen";
// import SigninScreen from "./screens/SignupScreen";
import { ClerkProvider, SignedIn, SignedOut } from "@clerk/clerk-expo";
import SigninScreen from "./frontend/screens/SignupScreen";

export default function App() {
  return (
    <>
      <StackNavigator />
      {/* <SigninScreen/> */}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
});

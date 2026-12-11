import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
import AlunoHomeScreen from "../screens/aluno/AlunoHomeScreen";
import AlunoPerfilScreen from "../screens/aluno/AlunoPerfilScreen";

const Tab = createBottomTabNavigator();

export default function AlunoTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: colors.primary,
        tabBarIcon: ({ color, size }) => (
          <Ionicons
            name={
              route.name === "Disciplinas" ? "book-outline" : "person-outline"
            }
            size={size}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Disciplinas" component={AlunoHomeScreen} />
      <Tab.Screen name="Perfil" component={AlunoPerfilScreen} />
    </Tab.Navigator>
  );
}
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { getToken } from '../api/auth';
import { AuthProvider, useAuth } from '../context/AuthContext';

// Ecrane comune
import LoginScreen from '../screens/LoginScreen';
import ProfilScreen from '../screens/ProfilScreen';
import PacientDetailScreen from '../screens/PacientDetailScreen';
import PacientFormScreen from '../screens/PacientFormScreen';
import ProgramareFormScreen from '../screens/ProgramareFormScreen';
import FisaMedicalaFormScreen from '../screens/FisaMedicalaFormScreen';

// Ecrane PACIENT
import PacientHomeScreen from '../screens/pacient/PacientHomeScreen';
import DosarulMeuScreen from '../screens/pacient/DosarulMeuScreen';
import ToateProgramarileScreen from '../screens/pacient/ToateProgramarileScreen';
import NouaProgramareScreen from '../screens/pacient/NouaProgramareScreen';
import AnalizeMedicaleScreen from '../screens/AnalizeMedicaleScreen';
import DosarAnalizaScreen from '../screens/DosarAnalizaScreen';
import RmnViewerScreen from '../screens/pacient/RmnViewerScreen';
import ReteteleScreen from '../screens/pacient/ReteteleScreen';

// Ecrane MEDIC
import MedicAgendaScreen from '../screens/medic/MedicAgendaScreen';
import DosarePacientiScreen from '../screens/medic/DosarePacientiScreen';

import ChatbotScreen from '../screens/ChatbotScreen';

// Ecrane ADMIN
import HomeScreen from '../screens/HomeScreen';
import ProgramariScreen from '../screens/ProgramariScreen';
import PacientiScreen from '../screens/PacientiScreen';
import MediciScreen from '../screens/MediciScreen';
import MedicFormScreen from '../screens/MedicFormScreen';
import ClinicaScreen from '../screens/ClinicaScreen';
import ClinicaFormScreen from '../screens/ClinicaFormScreen';
import FiseMedicaleScreen from '../screens/FiseMedicaleScreen';
import RapoarteScreen from '../screens/RapoarteScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const HEADER = {
  headerStyle: { backgroundColor: C.white },
  headerTitleStyle: { fontWeight: '700' as const, color: C.text, fontSize: 17 },
  headerTintColor: C.primary,
  headerShadowVisible: false,
};

const TAB_BAR = {
  headerShown: false,
  tabBarStyle: {
    backgroundColor: C.white,
    borderTopColor: C.border,
    borderTopWidth: 1,
    height: 88,
    paddingBottom: 22,
    paddingTop: 8,
  },
  tabBarActiveTintColor: C.primary,
  tabBarInactiveTintColor: C.text2,
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const },
};

function tabIcon(name: React.ComponentProps<typeof Ionicons>['name'], focused: boolean) {
  return <Ionicons name={focused ? name : (name + '-outline') as any} size={24} color={focused ? C.primary : C.text2} />;
}

// ─── PACIENT navigator ──────────────────────────────────────────────────────
function PacientHomeStack() {
  return (
    <Stack.Navigator screenOptions={HEADER}>
      <Stack.Screen name="PacientHomeMain" component={PacientHomeScreen} options={{ title: 'Acasă' }} />
      <Stack.Screen name="NouaProgramare" component={NouaProgramareScreen} options={{ title: 'Programare nouă', headerShown: false }} />
      <Stack.Screen name="ToateProgramarile" component={ToateProgramarileScreen} options={{ title: 'Toate programările' }} />
    </Stack.Navigator>
  );
}

function DosarStack() {
  return (
    <Stack.Navigator screenOptions={HEADER}>
      <Stack.Screen name="DosarMain" component={DosarulMeuScreen} options={{ title: 'Dosarul meu' }} />
      <Stack.Screen name="ToateProgramarile" component={ToateProgramarileScreen} options={{ title: 'Programările mele' }} />
      <Stack.Screen name="NouaProgramare" component={NouaProgramareScreen} options={{ title: 'Programare nouă', headerShown: false }} />
      <Stack.Screen name="AnalizeMain" component={AnalizeMedicaleScreen} options={{ title: 'Analize medicale' }} />
      <Stack.Screen name="DosarAnalize" component={DosarAnalizaScreen} options={{ title: 'Dosar analize' }} />
      <Stack.Screen name="RmnViewer" component={RmnViewerScreen} options={{ title: 'RMN / DICOM' }} />
      <Stack.Screen name="Retete" component={ReteteleScreen} options={{ title: 'Rețete medicale' }} />
    </Stack.Navigator>
  );
}

function PacientTabs({ onLogout }: { onLogout: () => void }) {
  return (
    <Tab.Navigator screenOptions={TAB_BAR}>
      <Tab.Screen name="Acasă" component={PacientHomeStack}
        options={{ tabBarIcon: ({ focused }) => tabIcon('home', focused) }} />
      <Tab.Screen name="Dosarul meu" component={DosarStack}
        options={{ tabBarIcon: ({ focused }) => tabIcon('folder-open', focused) }} />
      <Tab.Screen name="Asistent" component={ChatbotScreen}
        options={{ tabBarIcon: ({ focused }) => tabIcon('chatbubble-ellipses', focused), headerShown: true, title: 'Asistent Medical', ...HEADER }} />
      <Tab.Screen name="Profil" options={{ tabBarIcon: ({ focused }) => tabIcon('person', focused) }}>
        {() => <ProfilScreen onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

// ─── MEDIC navigator ────────────────────────────────────────────────────────
function AgendaStack() {
  return (
    <Stack.Navigator screenOptions={HEADER}>
      <Stack.Screen name="AgendaMain" component={MedicAgendaScreen} options={{ title: 'Agenda mea' }} />
    </Stack.Navigator>
  );
}

function DosareStack() {
  return (
    <Stack.Navigator screenOptions={HEADER}>
      <Stack.Screen name="DosareMain" component={DosarePacientiScreen} options={{ title: 'Dosare pacienți' }} />
      <Stack.Screen name="DosarPacient" component={PacientDetailScreen} options={{ title: 'Dosar pacient' }} />
      <Stack.Screen name="PacientForm" component={PacientFormScreen} />
      <Stack.Screen name="FisaMedicalaForm" component={FisaMedicalaFormScreen} />
    </Stack.Navigator>
  );
}

function MedicTabs({ onLogout }: { onLogout: () => void }) {
  return (
    <Tab.Navigator screenOptions={TAB_BAR}>
      <Tab.Screen name="Agendă" component={AgendaStack}
        options={{ tabBarIcon: ({ focused }) => tabIcon('calendar', focused) }} />
      <Tab.Screen name="Pacienți" component={DosareStack}
        options={{ tabBarIcon: ({ focused }) => tabIcon('people', focused) }} />
      <Tab.Screen name="Asistent" component={ChatbotScreen}
        options={{ tabBarIcon: ({ focused }) => tabIcon('chatbubble-ellipses', focused), headerShown: true, title: 'Asistent Medical', ...HEADER }} />
      <Tab.Screen name="Profil" options={{ tabBarIcon: ({ focused }) => tabIcon('person', focused) }}>
        {() => <ProfilScreen onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

// ─── ADMIN navigator ────────────────────────────────────────────────────────
function AdminHomeStack() {
  return (
    <Stack.Navigator screenOptions={HEADER}>
      <Stack.Screen name="HomeMain" component={HomeScreen} options={{ title: 'Medical System' }} />
      <Stack.Screen name="Programari" component={ProgramariScreen} options={{ title: 'Programări' }} />
      <Stack.Screen name="ProgramareForm" component={ProgramareFormScreen} />
      <Stack.Screen name="Pacienti" component={PacientiScreen} options={{ title: 'Pacienți' }} />
      <Stack.Screen name="PacientDetail" component={PacientDetailScreen} />
      <Stack.Screen name="PacientForm" component={PacientFormScreen} />
      <Stack.Screen name="Medici" component={MediciScreen} options={{ title: 'Medici' }} />
      <Stack.Screen name="MedicForm" component={MedicFormScreen} />
      <Stack.Screen name="Clinici" component={ClinicaScreen} options={{ title: 'Clinici' }} />
      <Stack.Screen name="ClinicaForm" component={ClinicaFormScreen} />
      <Stack.Screen name="FiseMedicale" component={FiseMedicaleScreen} options={{ title: 'Fișe Medicale' }} />
      <Stack.Screen name="FisaMedicalaForm" component={FisaMedicalaFormScreen} />
      <Stack.Screen name="AnalizeMedicale" component={AnalizeMedicaleScreen} options={{ title: 'Analize' }} />
      <Stack.Screen name="Rapoarte" component={RapoarteScreen} options={{ title: 'Rapoarte' }} />
    </Stack.Navigator>
  );
}

function AdminProgramariStack() {
  return (
    <Stack.Navigator screenOptions={HEADER}>
      <Stack.Screen name="ProgramariMain" component={ProgramariScreen} options={{ title: 'Programări' }} />
      <Stack.Screen name="ProgramareForm" component={ProgramareFormScreen} />
    </Stack.Navigator>
  );
}

function AdminPacientiStack() {
  return (
    <Stack.Navigator screenOptions={HEADER}>
      <Stack.Screen name="PacientiMain" component={PacientiScreen} options={{ title: 'Pacienți' }} />
      <Stack.Screen name="PacientDetail" component={PacientDetailScreen} />
      <Stack.Screen name="PacientForm" component={PacientFormScreen} />
    </Stack.Navigator>
  );
}

function AdminTabs({ onLogout }: { onLogout: () => void }) {
  return (
    <Tab.Navigator screenOptions={TAB_BAR}>
      <Tab.Screen name="Acasă" component={AdminHomeStack}
        options={{ tabBarIcon: ({ focused }) => tabIcon('home', focused) }} />
      <Tab.Screen name="Programări" component={AdminProgramariStack}
        options={{ tabBarIcon: ({ focused }) => tabIcon('calendar', focused) }} />
      <Tab.Screen name="Pacienți" component={AdminPacientiStack}
        options={{ tabBarIcon: ({ focused }) => tabIcon('people', focused) }} />
      <Tab.Screen name="Asistent" component={ChatbotScreen}
        options={{ tabBarIcon: ({ focused }) => tabIcon('chatbubble-ellipses', focused), headerShown: true, title: 'Asistent Medical', ...HEADER }} />
      <Tab.Screen name="Profil" options={{ tabBarIcon: ({ focused }) => tabIcon('settings', focused) }}>
        {() => <ProfilScreen onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

// ─── Root — alege navigatorul după rol ──────────────────────────────────────
function RoleRouter({ onLogout }: { onLogout: () => void }) {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#3498db" />
        <Text style={{ marginTop: 12, color: '#94a3b8' }}>Se încarcă profilul...</Text>
      </View>
    );
  }

  if (role === 'ROLE_PACIENT') return <PacientTabs onLogout={onLogout} />;
  if (role === 'ROLE_MEDIC') return <MedicTabs onLogout={onLogout} />;
  return <AdminTabs onLogout={onLogout} />;
}

// ─── App root ────────────────────────────────────────────────────────────────
export default function AppNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    getToken().then(token => setIsLoggedIn(!!token));
  }, []);

  if (isLoggedIn === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isLoggedIn ? (
          <Stack.Screen name="Login">
            {() => <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen name="Main">
            {() => (
              <AuthProvider>
                <RoleRouter onLogout={() => setIsLoggedIn(false)} />
              </AuthProvider>
            )}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

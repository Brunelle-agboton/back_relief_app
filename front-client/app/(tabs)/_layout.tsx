import { Tabs, useRouter  } from 'expo-router';
import React, { useState } from 'react';
import { 
  Platform, 
  TouchableOpacity, 
  Image, 
  Modal, 
  View, 
  Text, 
  Pressable
} from 'react-native';
import { IconSymbol } from '@/components/ui/IconSymbol';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Ionicons from '@expo/vector-icons/Ionicons';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Fontisto from '@expo/vector-icons/Fontisto';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../context/AuthContext';
import { isEnabled } from '@/config/featureFlags';
import { makeStyles, px, useTheme } from '@/theme';

// Liste des tabs avec leurs informations
const TAB_ITEMS = [
  { name: 'index', title: 'Accueil', icon: 'house.fill', path: '/(tabs)/index' },
  { name: 'pauseActive', title: 'Paus\'active', icon: 'person-walking', path: '/(tabs)/pauseActive' },
  { name: 'RegisterHealthScreen', title: 'Douleur', icon: 'plus-a', path: '/(tabs)/RegisterHealthScreen' },
  { name: 'statsChart', title: 'Progression', icon: 'linechart', path: '/(tabs)/statsChart'  },
  { name: 'my-space', title: 'Mon espace', icon: 'folder-sharp',  path: '/(tabs)/contenu' },
];

export default function TabLayout() {
  const router = useRouter();           // ← utilise useRouter
  const [menuVisible, setMenuVisible] = useState(false);
  const { logout } = useAuth();
  const styles = useStyles();
  const theme = useTheme();
  // Fonction pour naviguer vers une tab spécifique
  const navigateToTab = (path: string) => {
    router.push(path);
    setMenuVisible(false);
  };

  return (
    <>
      <Tabs
            screenOptions={({ route }) => {
          const name = route.name as string;

          // headerLeft: logo only on Accueil
          const headerLeft = () =>
            name === 'index'
              ? (
                  <Image
                    source={require('../../assets/images/back-relief-logo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                    accessibilityLabel="BackRelief"
                  />
                )
              : null;

          // headerTitle: per tab
          let headerTitle = '';
          switch (name) {
            case 'index':             headerTitle = 'Votre état actuel'; break;
            case 'pauseActive':       headerTitle = 'Exercices';         break;
            case 'statsChart':        headerTitle = 'Progression';       break;
            case 'my-space':           headerTitle = 'Mon espace';           break;
            default:                  headerTitle = '';                 break;
          }

          // headerRight: either profile icon or menu
          const headerRight = () => {
           if (name === 'index') {
                return (
                  <TouchableOpacity onPress={() => router.push('/screens/mine')} style={{ marginRight: 16 }}>
                    <Ionicons name="person-circle-outline" size={34} color={theme.colors.ink} />
                  </TouchableOpacity>
                );
              }

              if (name === 'my-space') {
                if (!isEnabled('asyncConsultation')) return null;
                return (
                  <TouchableOpacity
                    onPress={() => router.push('/teleconsultation/async-request')}
                    style={{ marginRight: 16 }}
                  >
                    <FontAwesome name="send" size={24} color={theme.colors.accent} />
                  </TouchableOpacity>
                );
              }

              // Default: rien
              return null;
            };
          return {
            headerLeft,
            headerTitle,
            headerTitleAlign: 'center',
            headerRight,
            headerBackground: () => <View style={styles.headerBg} />,
            headerTintColor: theme.colors.ink,
            headerTitleStyle: styles.headerTitle,
            // `.pa-tabbar` : barre claire, filet haut, actif en accent
            // contrasté. L'aplat vert et la pastille blanche de l'onglet actif
            // disparaissent au profit de la seule couleur, comme le design.
            tabBarActiveTintColor: theme.colors.tabBar.active,
            tabBarInactiveTintColor: theme.colors.tabBar.inactive,
            tabBarItemStyle: styles.tabItem,
            tabBarLabelStyle: styles.tabLabel,
            tabBarIconStyle: styles.tabIcon,
            tabBarHideOnKeyboard: true,
            tabBarStyle: styles.tabBar,

            freezeOnBlur: true,

            tabBarButton: props => {
            const { accessibilityState, style, children, onPress,  delayLongPress, testID } = props;
            const focused = accessibilityState?.selected ?? false;
            return (
              <TouchableOpacity
                onPress={onPress}
                testID={testID}
                activeOpacity={0.7}
                style={[styles.tabButton, style]}
              >
                {children}
              </TouchableOpacity>
            );
          },
          };
        }}>

        {TAB_ITEMS.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: tab.title,
              tabBarIcon: ({ color }) => {
                if (tab.icon === 'house.fill') {
                  return <IconSymbol size={28} name={tab.icon} color={color} />;
                }  else if (tab.icon === 'person-walking') {
                  return <FontAwesome6 name={tab.icon} size={24} color={color} />;
                } else if (tab.icon === 'plus-a') {
                  return <Fontisto name={tab.icon} size={30} color={color} />;
                }else if (tab.icon === 'linechart') {
                  return <AntDesign name={tab.icon} size={24} color={color} />;
                } else if (tab.icon === 'folder-sharp') {
                  return <Ionicons name={tab.icon} size={24} color={color} />;
                }
              },
              ...(tab.name === 'pauseActive' && { headerShown: false }),
            }}
          />
        ))}
      </Tabs>

      {/* Menu contextuel */}
      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay} 
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.menuContainer}>
            {TAB_ITEMS.map((tab) => (
              <Pressable
                key={tab.name}
                style={styles.menuItem}
                onPress={() => navigateToTab(tab.path)}
              >
                <Text style={styles.menuText}>{tab.title}</Text>
              </Pressable>
            ))}

            {/* Séparateur */}
            <View style={styles.separator} />
            {/* Déconnexion */}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={ () => {logout(); 
                  setMenuVisible(false); // ferme le modal 
                }}
              >
                <Text style={[styles.menuText, styles.logoutText]}>
                 Déconnexion
                </Text>
              </TouchableOpacity>
          </View>          
        </Pressable>

        
      </Modal>
    </>
  );
}

const useStyles = makeStyles((theme) => ({
  logo: {
    height: px(30),
    width: px(72),
    marginLeft: theme.spacing.md,
  },
  // `.pa-tabbar` : surface, filet haut `--line`, 66 px de haut.
  tabBar: {
    backgroundColor: theme.colors.tabBar.bg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.tabBar.border,
    height: px(66),
    paddingTop: theme.spacing.xxs,
    paddingBottom: theme.spacing.sm,
    elevation: 0,
  },
  tabItem: {
    paddingVertical: 0,
  },
  // `.pa-tab` : libellé de 9.5 px, graisse moyenne.
  tabLabel: {
    ...theme.typography.caption,
  },
  tabIcon: {
    marginBottom: 0,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBg: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  headerTitle: {
    ...theme.typography.h3,
    color: theme.colors.ink,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: theme.colors.surfaceRaised,
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.xs,
    minWidth: px(220),
    ...theme.shadows.pop,
  },
  menuItem: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  menuText: {
    ...theme.typography.body,
    color: theme.colors.ink,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.line,
    marginVertical: theme.spacing.xxs,
  },
  logoutText: {
    color: theme.colors.dangerDeep,
  },
}));

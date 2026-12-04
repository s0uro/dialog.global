import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { theme } from '../../src/theme/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const tabs: { name: string; titleKey: string; icon: IconName }[] = [
  { name: 'index', titleKey: 'home', icon: 'home-outline' },
  { name: 'glucose', titleKey: 'glucose', icon: 'water-outline' },
  { name: 'add', titleKey: 'add', icon: 'add-circle-outline' },
  { name: 'nutrition', titleKey: 'nutrition', icon: 'restaurant-outline' },
  { name: 'profile', titleKey: 'profile', icon: 'person-outline' },
];

export default function TabLayout() {
  const { t } = useTranslation('navigation');
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.navy,
        tabBarInactiveTintColor: theme.colors.textMuted,
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTitleStyle: { color: theme.colors.navy, fontWeight: '600' },
        tabBarLabelStyle: { ...theme.text.caption },
        tabBarStyle: { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border },
        sceneStyle: { backgroundColor: theme.colors.background },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.titleKey),
            tabBarIcon: ({ color, size }) =>
              tab.name === 'add' ? (
                // The primary action is emphasised with a filled navy circle.
                <View style={styles.addIcon}>
                  <Ionicons name="add" color={theme.colors.onPrimary} size={26} />
                </View>
              ) : (
                <Ionicons name={tab.icon} color={String(color)} size={size} />
              ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  addIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginTop: -6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.navy,
  },
});

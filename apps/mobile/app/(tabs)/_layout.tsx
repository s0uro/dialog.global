import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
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
        tabBarLabelStyle: { fontSize: 12 },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.titleKey),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={tab.icon} color={String(color)} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

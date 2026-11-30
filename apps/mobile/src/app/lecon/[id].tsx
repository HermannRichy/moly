import { useLocalSearchParams } from 'expo-router';

import { SessionRunner } from '@/components/SessionRunner';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionRunner kind="lesson" lessonId={id} />;
}

import { AccessibilityInfo } from 'react-native';
import Toast from 'react-native-toast-message';

// Muestra el aviso y además lo anuncia: los avisos flotantes no siempre los lee VoiceOver ni TalkBack
export function notify(type: 'success' | 'error' | 'info', text: string, ms = 4000) {
  Toast.show({ type, text1: text, visibilityTime: ms });
  AccessibilityInfo.announceForAccessibility(text);
}

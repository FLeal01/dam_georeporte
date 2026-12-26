import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import { Alert, Linking } from 'react-native';

function denied(what: string) {
  Alert.alert(`Permiso de ${what} denegado`, 'Puedes activarlo en los ajustes del teléfono.', [
    { text: 'Ahora no', style: 'cancel' },
    { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
  ]);
}

export const peripherals = {
  async getPhoto(source: 'camera' | 'gallery'): Promise<string | null> {
    if (source === 'camera') {
      let p = await ImagePicker.getCameraPermissionsAsync();
      if (!p.granted && p.canAskAgain) p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) { denied('cámara'); return null; }
    }
    const open = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const res = await open({ mediaTypes: ['images'] });
    if (res.canceled) return null;
    const asset = res.assets[0];
    const ctx = ImageManipulator.manipulate(asset.uri);
    if (asset.width > 1280) ctx.resize({ width: 1280 });
    const img = await (await ctx.renderAsync()).saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
    // Copia fuera de la caché para que no se pierda sin conexión
    const file = new File(Paths.document, `${Crypto.randomUUID()}.jpg`);
    await new File(img.uri).copy(file);
    return file.uri;
  },

  async getPosition() {
    let p = await Location.getForegroundPermissionsAsync();
    if (!p.granted && p.canAskAgain) p = await Location.requestForegroundPermissionsAsync();
    if (!p.granted) { denied('ubicación'); return null; }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 10000); });
    try {
      const { coords } = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), timeout]);
      return { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy ?? undefined };
    } finally { clearTimeout(timer); }
  },
};

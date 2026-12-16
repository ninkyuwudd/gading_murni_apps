import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View, ViewStyle} from 'react-native';
import Svg, {Path, Rect} from 'react-native-svg';
import {FONTS_FAMILIES} from '../../../constants/theme';
import {navigationRef} from '../../../navigations/navigationService';

/** Big "Scan QR Mesin" card for the customer and technician dashboards. */
const ScanQrCard: React.FC<{title: string; subtitle: string; style?: ViewStyle}> = ({
  title,
  subtitle,
  style,
}) => (
  <TouchableOpacity
    activeOpacity={0.85}
    accessibilityRole="button"
    onPress={() => navigationRef.navigate('QrScanner', {mode: 'machine'})}
    style={[styles.card, style]}>
    <View style={styles.icon}>
      <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2}>
        <Rect x={3} y={3} width={7} height={7} rx={1} />
        <Rect x={14} y={3} width={7} height={7} rx={1} />
        <Rect x={3} y={14} width={7} height={7} rx={1} />
        <Path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
      </Svg>
    </View>
    <View style={{flex: 1}}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0A6E9E',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  icon: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {fontFamily: FONTS_FAMILIES.bold, fontSize: 18, color: '#FFFFFF'},
  subtitle: {fontFamily: FONTS_FAMILIES.regular, fontSize: 14, color: '#FFFFFF', marginTop: 3, lineHeight: 19},
});

export default ScanQrCard;

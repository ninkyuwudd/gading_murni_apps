import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {useTheme} from '@react-navigation/native';
import {Theme} from '../../../@types/theme';
import {FONTS_FAMILIES, ICONS} from '../../../constants/theme';
import {Notification} from '../../../@types/notifications';
import Moment from 'moment';

interface IProps {
  data: Notification;
  onPress: (id: string) => void;
}

const NotificationItem: React.FC<IProps> = ({data, onPress}) => {
  const theme = useTheme() as Theme;
  const styles = createStyles(theme);
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onPress(data.id)}
      style={[
        styles.component,
        Boolean(data.is_read) && styles.isReadComponent,
      ]}>
      {data.is_read ? (
        <View style={styles.iconReadNotificationView}>
          <SvgXml xml={ICONS.icnReadNotification} width={20} height={20} />
        </View>
      ) : (
        <View style={styles.iconUnreadNotificationView}>
          <SvgXml xml={ICONS.icnUnreadNotification} width={20} height={20} />
        </View>
      )}
      <View style={styles.informationView}>
        <Text style={styles.date}>
          {Moment(data.created_at).format('DD-MM-YYYY, HH:mm')}
        </Text>
        <Text style={styles.title}>{data.title}</Text>
      </View>
    </TouchableOpacity>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    component: {
      alignItems: 'center',
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
      flexDirection: 'row',
      padding: 16,
    },
    isReadComponent: {backgroundColor: theme.colors.card},
    iconUnreadNotificationView: {
      backgroundColor: '#2196F333',
      borderRadius: 6,
      marginRight: 16,
      padding: 6,
    },
    iconReadNotificationView: {
      backgroundColor: '#E1E1E1',
      borderRadius: 6,
      marginRight: 16,
      padding: 6,
    },
    informationView: {
      flex: 1,
    },
    date: {
      color: theme.dark ? '#B7C8D7' : '#52667A',
      fontFamily: FONTS_FAMILIES.regular,
      fontSize: 12,
    },
    title: {
      color: theme.colors.text,
      fontFamily: FONTS_FAMILIES.medium,
      fontSize: 16,
    },
  });

export default NotificationItem;

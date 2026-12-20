/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {Text, View, TouchableOpacity, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@react-navigation/native';
import ActionSheet, {ActionSheetRef} from 'react-native-actions-sheet';
import {FONTS_FAMILIES, SIZES} from '../../../../constants/theme';
import {Theme} from '../../../../@types/theme';
import {Button} from '../../../../components';
import {navigationRef} from '../../../../navigations/navigationService';

interface IProfileIncompleteModalProps {
  actionSheetRef: React.RefObject<ActionSheetRef>;
  missingStep: 'profile' | 'address' | null;
}

const ProfileIncompleteModal: React.FC<IProfileIncompleteModalProps> = ({
  actionSheetRef,
  missingStep,
}) => {
  const {t} = useTranslation();
  const theme = useTheme() as Theme;
  const styles = createStyles(theme);

  const goToProfile = () => {
    actionSheetRef.current?.hide();
    // Open Profile > Edit Profile, or straight to the address (Location)
    // screen when only the address is missing. Back returns to Profile.
    // After saving the address the Location screen resets to `resetState`,
    // which brings the customer straight back to this order form.
    const orderFormState = navigationRef.getRootState();
    const routes: {name: string; params?: object}[] = [
      {name: 'Profile'},
      {name: 'EditProfile'},
    ];
    if (missingStep === 'address') {
      routes.push({name: 'Location', params: {resetState: orderFormState}});
    }
    navigationRef.navigate('CustomerHome', {
      state: {
        routes: [{name: 'ProfileTab', state: {routes}}],
      },
    } as never);
  };

  return (
    <ActionSheet ref={actionSheetRef} containerStyle={styles.actionContainer}>
      <View style={styles.devider} />
      <Text style={styles.title}>Lengkapi Profil Anda</Text>
      <Text style={styles.desc}>
        {missingStep === 'address'
          ? 'Alamat atau cabang Anda belum diisi. Lengkapi alamat dan pilih cabang terlebih dahulu agar pesanan bisa diproses.'
          : 'Profil Anda belum lengkap. Lengkapi nama, nomor HP, dan alamat terlebih dahulu sebelum membuat pesanan.'}
      </Text>
      <Button title="Ke Profil" onPress={goToProfile} style={{marginTop: 40}} />
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => actionSheetRef.current?.hide()}
        style={styles.btnCancel}>
        <Text style={styles.btnCancelLabel}>{t('Actions.Cancel')}</Text>
      </TouchableOpacity>
    </ActionSheet>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    actionContainer: {
      borderTopLeftRadius: 25,
      borderTopRightRadius: 25,
      padding: 20,
      backgroundColor: theme.colors.background,
    },
    devider: {
      width: 114,
      height: 8,
      alignSelf: 'center',
      borderRadius: 8 / 2,
      backgroundColor: theme.colors.border,
    },
    title: {
      fontFamily: FONTS_FAMILIES.bold,
      fontSize: SIZES.h4,
      marginTop: 40,
      textAlign: 'center',
      color: theme.colors.headerText,
    },
    desc: {
      fontFamily: FONTS_FAMILIES.regular,
      fontSize: SIZES.font,
      textAlign: 'center',
      marginTop: 10,
      color: theme.colors.text,
    },
    btnCancel: {
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 25,
    },
    btnCancelLabel: {
      fontFamily: FONTS_FAMILIES.bold,
      fontSize: SIZES.font,
      textAlign: 'center',
      color: theme.colors.placeHolder,
    },
  });

export default ProfileIncompleteModal;

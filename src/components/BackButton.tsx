/* eslint-disable react-native/no-inline-styles */
import React, {useCallback} from 'react';
import {TouchableOpacity, StyleSheet, BackHandler} from 'react-native';
import {
  useTheme,
  ParamListBase,
  RouteProp,
  useRoute,
  useNavigation,
  useFocusEffect,
  NavigationState,
} from '@react-navigation/native';
import {SvgXml} from 'react-native-svg';
import {ICONS} from '../constants/theme';
import {Theme} from '../@types/theme';
import {navigationRef} from '../navigations/navigationService';
import {CustomerScreenType} from '../@types/navigation';

type GlobalParams = {
  resetState?: NavigationState;
  navigateScreen?: CustomerScreenType;
};

const BackButton: React.FC = () => {
  const route: RouteProp<ParamListBase> = useRoute();
  const theme = useTheme() as Theme;
  const navigation = useNavigation();

  const handleOnpress = useCallback(() => {
    const params = route.params as GlobalParams;
    if (params?.resetState) {
      const {resetState} = params;
      navigationRef.reset(resetState);
    } else if (params?.navigateScreen) {
      const {navigateScreen} = params;
      navigationRef.navigate(navigateScreen);
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else if (navigationRef.canGoBack()) {
      navigationRef.goBack();
    } else {
      return false;
    }
    return true;
  }, [navigation, route.params]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        return handleOnpress();
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );
      return () => subscription.remove();
    }, [handleOnpress]),
  );

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={handleOnpress}
      style={styles.button}>
      <SvgXml
        xml={ICONS.navIcnArrowLeft(theme.colors.text)}
        width={32}
        height={32}
        style={{marginRight: 10}}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BackButton;

import React, {ReactNode, useRef, useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Lifts its whole content (including footers fixed below a ScrollView) above
 * the keyboard on iOS. The offset is measured from the view's real position
 * on screen, so it stays correct under navigation headers and tab bars.
 * Android resizes the window itself (adjustResize), so nothing is needed
 * there.
 */
const KeyboardAvoider = ({children, style}: Props): JSX.Element => {
  const ref = useRef<View>(null);
  const [offset, setOffset] = useState(0);

  return (
    <View
      ref={ref}
      style={[{flex: 1}, style]}
      onLayout={() =>
        ref.current?.measureInWindow((_x, y) => setOffset(Math.max(y, 0)))
      }>
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={offset}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
};

export default KeyboardAvoider;

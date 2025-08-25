import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface CircularLoaderProps {
  size?: 'small' | 'large' | number;
  color?: string;
}

export default function CircularLoader({ size = 'small', color = '#6D28D9' }: CircularLoaderProps) {
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spin = () => {
      spinValue.setValue(0);
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(() => spin());
    };
    spin();
  }, [spinValue]);

  const rotate = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getSize = () => {
    if (size === 'small') return 20;
    if (size === 'large') return 40;
    return typeof size === 'number' ? size : 20;
  };

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ rotate }] }}>
        <MaterialCommunityIcons 
          name="loading" 
          size={getSize()} 
          color={color} 
        />
      </Animated.View>
    </View>
  );
}
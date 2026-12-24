import { Platform, StyleSheet, TextStyle } from 'react-native';
import { fonts } from './theme';

/**
 * Shared text styles. The font family itself carries the weight, so we never
 * combine a custom Manrope family with `fontWeight` (which behaves differently
 * across Android, iOS and web).
 */
export const text = StyleSheet.create({
  hero: {
    fontFamily: fonts.extrabold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1,
  },
  h1: {
    fontFamily: fonts.extrabold,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.7,
  },
  h2: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyRegular: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  smallSemibold: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 15,
    letterSpacing: 0.1,
  },
  overline: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  number: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.5,
  },
});

export const shadow = Platform.select({
  web: {
    boxShadow: '0 16px 40px rgba(20, 18, 12, 0.12)',
  },
  ios: {
    shadowColor: '#1B1A17',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
  },
  android: {
    elevation: 8,
  },
  default: {},
}) as object;

export const shadowSoft = Platform.select({
  web: {
    boxShadow: '0 6px 18px rgba(20, 18, 12, 0.07)',
  },
  ios: {
    shadowColor: '#1B1A17',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
  },
  android: {
    elevation: 3,
  },
  default: {},
}) as object;

export const noOutline = Platform.select({
  web: { outlineStyle: 'none' },
  default: {},
}) as TextStyle;

// 日夜主题：浅色 / 深色（IntelliJ IDEA Darcula 色调）
import { defineStore } from 'pinia';

export type ColorMode = 'light' | 'dark';

const MODE_COOKIE = 'bomaos-color-mode';

export const useDarkModeStore = defineStore('darkMode', () => {
  // 用 cookie 保存，SSR 首屏即可拿到正确主题，避免刷新闪烁
  const cookie = useCookie<ColorMode>(MODE_COOKIE, {
    default: () => 'light',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax'
  });

  const isDark = ref(cookie.value === 'dark');

  const setMode = (value: ColorMode) => {
    isDark.value = value === 'dark';
    cookie.value = isDark.value ? 'dark' : 'light';
  };

  const toggleMode = () => setMode(isDark.value ? 'light' : 'dark');

  return { isDark, setMode, toggleMode };
});

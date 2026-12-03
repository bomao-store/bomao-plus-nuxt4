import { useDarkModeStore } from '~/store/useDarkModeStore';

/**
 * 日夜主题切换。
 * 使用 View Transitions API 实现 B 站式的圆形过场：
 * - 切到深色：深色从切换按钮向外铺开；
 * - 切回浅色：深色从全屏收回按钮。
 * 不支持 View Transitions 或用户偏好减少动画时，直接切换。
 */
type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionLike;
};

const REVEAL_DURATION = 560;
const REVEAL_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

export function useThemeToggle() {
  const darkModeStore = useDarkModeStore();
  const isDark = computed(() => darkModeStore.isDark);
  // 连续点击时用来忽略上一次过场的清理，避免误删新过场的 class
  let runId = 0;

  const applyMode = async (mode: 'light' | 'dark') => {
    darkModeStore.setMode(mode);
    // 只等 Vue 的 DOM 更新完成；快照由浏览器在回调结束后自行渲染。
    // 注意不要在回调里等 requestAnimationFrame，过渡期间浏览器会暂停渲染帧，
    // 会导致回调一直不结束、圆形动画永远不启动。
    await nextTick();
  };

  const toggleTheme = async (event?: MouseEvent) => {
    if (import.meta.server) {
      return;
    }

    const nextMode = darkModeStore.isDark ? 'light' : 'dark';
    const doc = document as DocumentWithViewTransition;
    const reduceMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

    if (!doc.startViewTransition || reduceMotion) {
      darkModeStore.setMode(nextMode);
      return;
    }

    // 以点击位置为圆心（键盘触发时取右下角悬浮按钮位置）
    const x = event?.clientX ?? window.innerWidth - 48;
    const y = event?.clientY ?? window.innerHeight - 48;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    const toLight = nextMode === 'light';
    const currentRun = ++runId;
    const cleanup = () => {
      if (currentRun !== runId) {
        return;
      }
      root.classList.remove('theme-transitioning', 'theme-to-light', 'theme-to-dark');
    };

    try {
      // 快照期间禁用 CSS 过渡，避免截到颜色过渡到一半的画面
      root.classList.remove('theme-to-light', 'theme-to-dark');
      root.classList.add('theme-transitioning', toLight ? 'theme-to-light' : 'theme-to-dark');

      const transition = doc.startViewTransition(() => applyMode(nextMode));
      await transition.ready;
      // 快照已经拍完，恢复组件自身的过渡
      root.classList.remove('theme-transitioning');

      const animation = document.documentElement.animate(
        toLight
          ? {
              // 切回浅色：旧（深色）快照在上层，从全屏缩回按钮，看起来是深色被收回
              clipPath: [
                `circle(${radius}px at ${x}px ${y}px)`,
                `circle(0px at ${x}px ${y}px)`
              ]
            }
          : {
              // 切到深色：新（深色）快照在下层，从按钮向外铺开
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${radius}px at ${x}px ${y}px)`
              ]
            },
        {
          duration: REVEAL_DURATION,
          easing: REVEAL_EASING,
          pseudoElement: toLight
            ? '::view-transition-old(root)'
            : '::view-transition-new(root)'
        }
      );

      // 动画与过场结束后再清理方向 class（它决定 old/new 的层级）
      animation.finished.catch(() => {}).finally(cleanup);
      transition.finished.catch(() => {}).finally(cleanup);
    } catch (error) {
      // 连续点击时，旧过渡的异常不能覆盖新过渡已经设置好的主题
      if (currentRun !== runId) {
        return;
      }
      cleanup();
      // View Transitions 异常时保证主题仍然切换
      darkModeStore.setMode(nextMode);
    }
  };

  return { isDark, toggleTheme };
}

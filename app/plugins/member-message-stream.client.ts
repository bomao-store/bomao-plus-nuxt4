/**
 * 全站维持一条站内消息 SSE 连接：
 * - 登录后建立，退出登录后关闭
 * - 页面切换不重建连接，顶部通知角标始终能实时更新
 */
export default defineNuxtPlugin(() => {
  const token = useCookie('token');
  const {startStream, stopStream, refreshUnreadCount} = useMemberMessages();

  watch(
      token,
      (value) => {
        if (value) {
          startStream();
          void refreshUnreadCount();
        } else {
          stopStream();
        }
      },
      {immediate: true}
  );
});

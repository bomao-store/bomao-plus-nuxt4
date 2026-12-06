import {getUnreadMessageCount} from "~/api/member/message";
import {useApiBaseUrl} from "~/composables/useApiBaseUrl";
import {getSiteHost} from "~/utils/site-host";

let streamController: AbortController | null = null;
let streamBaseUrl = '';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 站内消息未读数在用户中心导航和消息页之间共享。
 * useState 在 SSR 请求内隔离，不会把不同用户的数据串到一起。
 *
 * 登录后通过 SSE 保持一条长连接，收到新消息事件时只刷新未读数和消息版本，
 * 具体消息内容仍通过普通鉴权接口拉取。
 */
export function useMemberMessages() {
  const unreadCount = useState<number>('member_message_unread_count', () => 0);
  const messageVersion = useState<number>('member_message_version', () => 0);

  const refreshUnreadCount = async () => {
    try {
      unreadCount.value = await getUnreadMessageCount();
    } catch {
      unreadCount.value = 0;
    }
    return unreadCount.value;
  };

  const setUnreadCount = (value: number) => {
    unreadCount.value = Math.max(0, Number(value) || 0);
  };

  const clearUnread = () => {
    unreadCount.value = 0;
  };

  const onStreamMessage = () => {
    messageVersion.value += 1;
    void refreshUnreadCount();
  };

  const consumeStream = async (body: ReadableStream<Uint8Array>, signal: AbortSignal) => {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      while (!signal.aborted) {
        const {done, value} = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, {stream: true});
        let index = buffer.indexOf('\n\n');
        while (index >= 0) {
          const block = buffer.slice(0, index);
          buffer = buffer.slice(index + 2);
          if (block.split('\n').some((line) => line.trim() === 'event: message')) {
            onStreamMessage();
          }
          index = buffer.indexOf('\n\n');
        }
      }
    } finally {
      reader.releaseLock();
    }
  };

  const runStream = async (tokenCookie: { value: string | null | undefined }, signal: AbortSignal) => {
    let backoff = 1000;
    while (!signal.aborted) {
      const token = String(tokenCookie.value ?? '');
      if (!token) {
        return;
      }
      try {
        const response = await fetch(`${streamBaseUrl}/member/message/stream`, {
          method: 'GET',
          headers: {
            Authorization: token,
            Accept: 'text/event-stream',
            'X-Site-Host': getSiteHost(),
          },
          cache: 'no-store',
          signal,
        });
        if (response.status === 401) {
          return;
        }
        if (!response.ok || !response.body) {
          throw new Error(`SSE HTTP ${response.status}`);
        }
        // 断线重连成功时补一次未读数，避免漏掉断线期间的消息。
        void refreshUnreadCount();
        backoff = 1000;
        await consumeStream(response.body, signal);
      } catch {
        if (signal.aborted) {
          return;
        }
      }
      if (signal.aborted) {
        return;
      }
      await sleep(backoff);
      backoff = Math.min(backoff * 2, 30000);
    }
  };

  const startStream = () => {
    if (process.server || streamController) {
      return;
    }
    const tokenCookie = useCookie('token');
    if (!tokenCookie.value) {
      return;
    }
    streamBaseUrl = useApiBaseUrl();
    const controller = new AbortController();
    streamController = controller;
    void runStream(tokenCookie, controller.signal);
  };

  const stopStream = () => {
    streamController?.abort();
    streamController = null;
  };

  return {
    unreadCount,
    messageVersion,
    refreshUnreadCount,
    setUnreadCount,
    clearUnread,
    startStream,
    stopStream
  };
}

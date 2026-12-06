import request from "~/composables/request";
import type {PageResult} from "~/api";
import type {MemberMessage, MemberMessageParam} from "./model";

/**
 * 分页查询我的站内消息
 */
export async function pageMemberMessages(params?: MemberMessageParam) {
  const res = await request.get<PageResult<MemberMessage>>(
    "/member/message/page",
    {...params},
    {server: true}
  );
  if (res.code === 0 && res.data) {
    return res.data;
  }
  return Promise.reject(new Error(res.message));
}

/**
 * 查询未读消息数量
 */
export async function getUnreadMessageCount() {
  const res = await request.get<{ count: number }>(
    "/member/message/unread-count",
    null,
    {server: true}
  );
  if (res.code === 0 && res.data) {
    return res.data.count;
  }
  return Promise.reject(new Error(res.message));
}

/**
 * 标记指定消息已读
 */
export async function markMessagesRead(ids: number[]) {
  const res = await request.put<unknown>("/member/message/read", {ids}, {server: false});
  if (res.code === 0) {
    return res.message;
  }
  return Promise.reject(new Error(res.message));
}

/**
 * 全部标记已读
 */
export async function markAllMessagesRead() {
  const res = await request.put<unknown>("/member/message/read-all", {}, {server: false});
  if (res.code === 0) {
    return res.message;
  }
  return Promise.reject(new Error(res.message));
}

/**
 * 删除我的消息
 */
export async function removeMemberMessage(id: number) {
  const res = await request.delete<unknown>(
    `/member/message/remove/${id}`,
    null,
    {server: false}
  );
  if (res.code === 0) {
    return res.message;
  }
  return Promise.reject(new Error(res.message));
}

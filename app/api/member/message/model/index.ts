import type {PageParam} from "~/api";

/** 站内消息 */
export interface MemberMessage {
  id: number;
  title: string;
  content: string;
  type: string;
  link?: string;
  isRead: number;
  readTime?: string;
  createTime?: string;
}

/** 消息查询参数 */
export interface MemberMessageParam extends PageParam {
  // 0 未读 1 已读，不传为全部
  isRead?: number;
  type?: string;
}

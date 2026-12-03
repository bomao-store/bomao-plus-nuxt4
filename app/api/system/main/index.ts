import useFetchRequest from "~/composables/useFetchRequest";
import type {CaptchaResult} from "~/api/system/main/model";

/**
 * 获取验证码
 */
export async function getCaptcha() {
    const res = await useFetchRequest.get<CaptchaResult>('/system/main/captcha');
    if (res.code === 0 && res.data) {
        return res.data;
    }
    const error = new Error(res.message || '验证码加载失败') as Error & { code?: number };
    error.code = res.code;
    return Promise.reject(error);
}
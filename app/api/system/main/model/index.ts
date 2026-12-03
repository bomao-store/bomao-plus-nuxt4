/**
 * 图形验证码返回结果
 */
export interface CaptchaResult {
    // 图形验证码base64数据
    base64: string;
    // 验证码文本
    text: string;
}

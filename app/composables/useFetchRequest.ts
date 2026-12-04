import {LAYOUT_PATH} from "@/config/setting";
import { type ApiResult } from "~/api";
import {useApiBaseUrl} from "~/composables/useApiBaseUrl";
import {getSiteHost} from "~/utils/site-host";

type Methods = "GET" | "POST" | "DELETE" | "PUT";

class HttpRequest {
    async request<T = any>(
        url: string,
        method: Methods,
        data?: any,
        options?: Record<string, any>
    ): Promise<ApiResult<T>> {
        const router = useRouter();
        const { $isMobile } = useNuxtApp();
        const token = useCookie("token").value ?? "";

        // 剥离 useFetch 专用选项，避免透传给 $fetch
        const { server: _server, key: _key, watch: _watch, ...fetchOptions } = options ?? {};

        // 动态设置 headers（headers 放在展开之后，避免被 options.headers 覆盖）
        const headers: Record<string, any> = {
            ...fetchOptions.headers,
            'X-Site-Host': getSiteHost(),
            ...(token && !isUrlInBlackTokenList(url) ? { Authorization: token } : {}),
            ...(url === "/income/orders/create" || url === "/member/member/login" || url === "/member/member/register"
                ? { Sid: useCookie("sid").value ?? "" }
                : {}),
        };

        try {
            const res = await $fetch<ApiResult<T>>(url, {
                baseURL: useApiBaseUrl(),
                method,
                ...fetchOptions,
                headers,
                [method === "GET" || method === "DELETE" ? "params" : "body"]: data,
            });

            // 登录过期处理
            if (res.code === 401) {
                // 服务端渲染时不能弹窗或操作 location，交给调用方处理
                if (process.server) {
                    const err = new Error(res.message) as Error & { code?: number };
                    err.code = 401;
                    throw err;
                }
                const currentPath = unref(router.currentRoute).path;
                if (currentPath === LAYOUT_PATH) {
                    logout(true);
                } else {
                    if ($isMobile()) {
                        await showConfirmDialog({
                            title: "系统提示",
                            message: "登录状态已过期, 请退出重新登录!",
                            confirmButtonText: "重新登录",
                        });
                        logout(false, currentPath);
                    } else {
                        Modal.destroyAll();
                        Modal.info({
                            title: "系统提示",
                            content: "登录状态已过期, 请退出重新登录!",
                            okText: "重新登录",
                            style: { width: "330px" },
                            onOk: () => logout(false, currentPath),
                        });
                    }
                }
                const authError = new Error(res.message) as Error & { code?: number };
                authError.code = 401;
                throw authError;
            }

            // 权限不足（未成为代理/会员）跳转到开通页面，并抛出错误阻止调用方
            // 把 403 响应当成正常数据处理
            if (res.code === 403) {
                if (process.client) {
                    navigateTo("/user/join-agent");
                }
                throw new Error(res.message || "暂无访问权限");
            }

            return res;
        } catch (error) {
            throw error; // 直接抛出错误供调用方处理
        }
    }

    // 封装常用方法
    get<T = any>(url: string, params?: any, options?: Record<string, any>) {
        return this.request<T>(url, "GET", params, options);
    }

    post<T = any>(url: string, data: any, options?: Record<string, any>) {
        return this.request<T>(url, "POST", data, options);
    }

    put<T = any>(url: string, data: any, options?: Record<string, any>) {
        return this.request<T>(url, "PUT", data, options);
    }

    delete<T = any>(url: string, params: any, options?: Record<string, any>) {
        return this.request<T>(url, "DELETE", params, options);
    }
}

const request = new HttpRequest();

export default request;
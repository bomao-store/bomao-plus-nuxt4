import {type ApiResult} from "~/api";
import {LAYOUT_PATH} from "@/config/setting";
import {useApiBaseUrl} from "~/composables/useApiBaseUrl";
import {getSiteHost} from "~/utils/site-host";

type Methods = "GET" | "POST" | "DELETE" | "PUT";

class HttpRequest {
    async request<T = any>(url: string, method: Methods, data: any, options?: Record<string, any>): Promise<ApiResult<T>> {
        const router = useRouter();
        const { $isMobile } = useNuxtApp();

        // 剥离 useFetch 专用选项，避免透传给 $fetch
        const {server: _server, key: _key, watch: _watch, ...fetchOptions} = options ?? {};

        const headers: Record<string, any> = {
            ...fetchOptions.headers,
            'X-Site-Host': getSiteHost(),
        }

        const token = useCookie("token").value ?? '';

        /**
         * 白名单接口不带 token；没有 token 时也不要发送空 Authorization
         */
        if (token && !isUrlInBlackTokenList(url)) {
            headers['Authorization'] = token;
        }

        /**
         * 只在创建订单的时候携带
         */
        if (['/income/orders/create', '/member/member/login', '/member/member/register'].includes(url)) {
            headers['Sid'] = useCookie("sid").value ?? '';
        }

        const res = await $fetch<ApiResult<T>>(url, {
            baseURL: useApiBaseUrl(),
            method: method,
            ...fetchOptions,
            headers: headers,
            ...(method === "GET" || method === "DELETE" ? {params: data} : {body: data}),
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
            if (currentPath == LAYOUT_PATH) {
                logout(true);
            } else {
                if ($isMobile()) {
                    showConfirmDialog({
                        title: '系统提示',
                        message: '登录状态已过期, 请退出重新登录!',
                        confirmButtonText: '重新登录'
                    }).then(() => {
                        logout(false, currentPath);
                    }).catch(() => {
                            // on cancel
                    });
                } else {
                    Modal.destroyAll();
                    Modal.info({
                        title: '系统提示',
                        content: '登录状态已过期, 请退出重新登录!',
                        okText: '重新登录',
                        style: {width: '330px'},
                        onOk: () => {
                            logout(false, currentPath);
                        }
                    });
                }
            }
            const authError = new Error(res.message) as Error & { code?: number };
            authError.code = 401;
            throw authError;
        }

        return res;
    }

    // 封装常用方法
    get<T = any> (url: string, params?: any, options?: Record<string, any>) {
        return this.request(url, "GET", params, options);
    }

    post<T = any>(url: string, data: any, options?: Record<string, any>) {
        return this.request(url, "POST", data, options);
    }

    put<T = any>(url: string, data: any, options?: Record<string, any>) {
        return this.request(url, "PUT", data, options);
    }

    delete<T = any>(url: string, params: any, options?: Record<string, any>) {
        return this.request(url, "DELETE", params, options);
    }
}

const request = new HttpRequest();

export default request;

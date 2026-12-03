import type {CreateOrdersParam, OrderParam, OrdersDto, PaymentResult} from "~/api/income/orders/model";
import {hash} from "ohash";
import type {PageResult} from "~/api";
import useFetchRequest from "~/composables/useFetchRequest";

/**
 * 分页查询订单
 */
export async function pageOrders(params: OrderParam) {
    const res = await request.get<PageResult<OrdersDto>>('/income/orders/my-page', { ...params }, {server: true});
    if (res.code === 0 && res.data) {
        return res.data;
    }
    return Promise.reject(new Error(res.message));
}

/**
 * 创建订单
 * @param param 提交的字段
 */
export async function createOrder(param: CreateOrdersParam) {
    const res = await useFetchRequest.post<PaymentResult>('/income/orders/create', { ...param });
    if (res.code === 0 && res.data) {
        return res.data;
    }
    return Promise.reject(new Error(res.message));
}

/**
 * 催促订单
 * @param orderId 提交的字段
 */
export async function remindOrder(orderId?: number) {
    const res = await useFetchRequest.get<unknown>('/income/orders/remind/' + orderId);
    if (res.code === 0) {
        return res.message;
    }
    return Promise.reject(new Error(res.message));
}

/**
 * 检测订单
 * @param orderId
 */
export async function checkOrder(orderId?: number) {
    const res = await useFetchRequest.get<unknown>('/income/orders/check/' + orderId);
    if (res.code === 0) {
        return res.message;
    }
    return Promise.reject(new Error(res.message));
}
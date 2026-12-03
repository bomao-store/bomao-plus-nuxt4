import type {FileRecord} from "@/api/file/model";
import request from "~/composables/request";

/**
 * 上传文件
 * @param file 文件
 */
export async function uploadFile(file?: any) {
    const formData = new FormData();
    const payload = file?.file ?? file;
    formData.append('file', payload);
    if (typeof payload?.type === 'string' && payload.type.startsWith('image/')) {
        formData.append('type', 'image');
    }
    const res = await request.post<FileRecord>('/file/upload', formData, {
        server: false
    });
    if (res.code === 0 && res.data) {
        return res.data;
    }
    return Promise.reject(new Error(res.message));
}
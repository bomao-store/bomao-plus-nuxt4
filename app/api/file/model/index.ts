/**
 * 文件上传记录
 */
export interface FileRecord {
    // 文件ID
    id?: number;
    // 文件名称
    name?: string;
    // 兼容旧字段
    fileName?: string;
    // 文件地址
    location?: string;
    // 文件存储路径
    path?: string;
    // 文件大小
    length?: number;
    // 文件类型
    contentType?: string;
    // 文件地址
    url?: string;
    // 缩略图地址
    thumbnail?: string;
    // 下载地址
    downloadUrl?: string;
}
export interface Account {
    id?: number;
    username?: string;
    password?: string;
    frontend_remark?: string;
    message?: string;
    last_check?: string;
    last_check_success?: number;
    check_interval?: number;
    region_display?: string;
    status?: boolean
}
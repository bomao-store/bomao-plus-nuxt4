/**
 * 返回当前访问站点的主机名（不带端口）。
 * 服务端优先读取反向代理头，客户端读取 window.location.host。
 * 该值通过 X-Site-Host 传给后端，用于识别分销白标站点。
 */
export function getSiteHost(): string {
  let raw = '';
  if (process.server) {
    const headers = useRequestHeaders(['host', 'x-forwarded-host']);
    raw = (headers['x-forwarded-host'] || headers['host'] || '') as string;
    raw = String(raw).split(',')[0] ?? '';
  } else if (process.client) {
    raw = window.location.host;
  }
  return normalizeHost(raw);
}

/** 小写、去端口、去尾点、去 IPv6 方括号。 */
export function normalizeHost(raw: string): string {
  let host = String(raw || '').trim().toLowerCase();
  if (!host) {
    return '';
  }
  // Strip a port from host:port and [ipv6]:port.
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    if (end > 0) {
      host = host.slice(1, end);
    }
  } else if (host.split(':').length === 2) {
    host = host.split(':')[0] ?? '';
  }
  host = host.replace(/\.$/, '');
  return host;
}

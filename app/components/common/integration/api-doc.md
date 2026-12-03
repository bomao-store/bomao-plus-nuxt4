### 1. 签名方式

每个请求需携带 `Dujiao-Next-Api-Key`、`Dujiao-Next-Timestamp`（秒级 Unix 时间戳）、`Dujiao-Next-Signature` 三个请求头。

```text
signString = METHOD + "\n" + PATH + "\n" + TIMESTAMP + "\n" + md5(body)
signature  = HMAC_SHA256(apiSecret, signString)
```

服务端允许 60 秒时钟偏差。GET 请求 body 为空字符串，路径不包含查询参数。

### 2. 接口列表

- `POST /api/v1/upstream/ping` — 测试连接与余额
- `GET /api/v1/upstream/categories` — 商品分类
- `GET /api/v1/upstream/products` — 商品列表
- `GET /api/v1/upstream/products/:id` — 商品详情
- `POST /api/v1/upstream/orders` — 创建订单（余额支付）
- `GET /api/v1/upstream/orders/:id` — 查询订单与交付内容
- `POST /api/v1/upstream/orders/:id/cancel` — 取消订单

### 3. 下单与回调

下单时传入 `sku_id`、`quantity` 和唯一的 `downstream_order_no`。相同凭证下重复的下游单号会直接返回原订单，请务必保证单号唯一以避免重复下单。

可选传入 `callback_url`（必须是公网 http/https 地址）。订单交付、退款后会以相同的签名规则向该地址推送结果，回调签名固定按路径 `/api/v1/upstream/callback` 计算。

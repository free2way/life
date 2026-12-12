# 玄枢命理

四柱八字推演、命相合参、本命星盘与塔罗问事工作台。注册后可使用同一用户名和密码再次登录。示例生辰由服务端在验证会话后返回。个人案卷按账户保存在当前浏览器。

## 运行

使用 Node.js 22.13 或更新版本。在项目目录运行 `npm ci` 安装依赖。`npm run dev` 启动本地开发服务，`npm test` 运行测试。

生产环境运行 `npm run build` 和 `npm start`，由同一个 Node 服务提供网页和账户 API。默认监听 127.0.0.1:3000，可通过 `HOST` 和 `PORT` 修改。对外发布时使用 HTTPS 反向代理，并将 `PUBLIC_ORIGIN` 设为完整的公开源（例如 `https://life.example.com`，末尾不加斜杠）。

SQLite 默认保存在 `.data/accounts.sqlite`。通过 `AUTH_DB` 可指定其他持久化路径。部署或更新时保留数据库目录。

## Vercel 部署

Vercel 通过 `api/[action].js` 提供账户接口。为项目连接专用的 **Private** Vercel Blob 存储，并使用 Vercel 注入的服务端存储凭据。账号记录只保存加盐密码哈希，读取会话时绕过缓存。重新部署后继续使用同一存储。本地开发和自托管 Node 服务继续使用 SQLite。

## 星盘与合参案卷

星盘复用当前命主的公历生辰，按出生地点的民用时刻计算。时区支持 IANA 名称和 UTC 偏移；既有案卷沿用固定 UTC+8。西洋星盘使用 Astronomy Engine 的回归黄道日月位置、当地恒星时与出生地经纬度。出生时刻未知时，仅列出当地这一天可能的日月星座。

塔罗使用 22 张大阿卡纳正位牌。问题、三张牌的选取进度、行动笔记与生辰快照按账号保存于当前浏览器。画作为 Pamela Colman Smith 绘制的韦特塔罗，图像取自 [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck) 与 [tarot-json 图集](https://github.com/metabismuth/tarot-json)。

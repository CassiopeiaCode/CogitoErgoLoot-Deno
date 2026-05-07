# Cogito Ergo Loot

Cogito Ergo Loot 是一个基于 ARC-AGI 数据集的解谜积分游戏，后端使用 Deno + Oak，前端使用 React + Vite。玩家可以使用 `linux.do` 账号登录，完成每日题目、获取积分、兑换或发布礼物，并通过后台页面进行管理。

## 项目结构

- `server/`：Deno 后端与接口、数据库初始化、业务服务
- `client/`：React 前端
- `data/`：运行时数据库目录
- `ARC-AGI-2/`：题目数据集目录，已被 Git 忽略，不随仓库上传

## 获取 ARC-AGI-2 数据集

本仓库不会提交 `/services/apps/___/CogitoErgoLoot-Deno/ARC-AGI-2` 目录内容。请在项目根目录自行下载官方仓库：

```bash
git clone https://github.com/arcprize/ARC-AGI-2.git /services/apps/___/CogitoErgoLoot-Deno/ARC-AGI-2
```

如果你已经在项目根目录下，可以直接执行：

```bash
git clone https://github.com/arcprize/ARC-AGI-2.git
```

## 本地运行

1. 复制环境变量模板并填写 OAuth / 后台管理配置：

```bash
cp .env.example .env
```

2. 安装前端依赖：

```bash
./start.sh install
```

3. 初始化数据库：

```bash
deno task db:init
```

4. 开发模式启动后端：

```bash
./start.sh dev
```

5. 单独启动前端开发服务器：

```bash
cd client
npm run dev
```

## 构建与生产运行

构建前端：

```bash
./start.sh build
```

生产模式启动：

```bash
./start.sh prod
```

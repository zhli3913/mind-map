# 部署文档

本文档介绍了如何构建和部署 AI Mind Map 应用。

## 1. 构建前准备

确保已安装项目依赖：

```bash
npm install
# 或
yarn install
```

## 2. 构建生产版本

运行构建命令，将 TypeScript 和 React 代码编译为静态文件：

```bash
npm run build
# 或
yarn build
```

构建完成后，会在项目根目录下生成 `dist` 文件夹。该文件夹包含了所有部署所需的静态资源：

- `index.html`: 入口 HTML 文件。
- `assets/`: 包含编译后的 JavaScript、CSS 和图片资源。

## 3. 本地预览

在部署前，可以在本地预览构建结果：

```bash
npm run preview
# 或
yarn preview
```

## 4. 部署方案

由于构建产物是纯静态文件，您可以将其部署到任何静态 Web 服务器或 CDN 上。

### 方案 A: Nginx 部署 (推荐)

1.  将 `dist` 目录下的所有文件上传到服务器目录（例如 `/usr/share/nginx/html/ai-mind-map`）。
2.  配置 Nginx `server` 块：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /usr/share/nginx/html/ai-mind-map;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 开启 Gzip 压缩（可选，推荐）
    gzip on;
    gzip_min_length 1k;
    gzip_comp_level 6;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

3.  重启 Nginx: `sudo nginx -s reload`

### 方案 B: Docker 部署

您可以创建一个 `Dockerfile` 来容器化应用：

```dockerfile
# 第一阶段：构建
FROM node:18-alpine as builder
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install
COPY . .
RUN yarn build

# 第二阶段：运行
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

构建并运行 Docker 镜像：

```bash
docker build -t ai-mind-map .
docker run -d -p 8080:80 ai-mind-map
```

### 方案 C: Vercel / Netlify (云托管)

1.  将代码推送到 GitHub/GitLab。
2.  在 Vercel 或 Netlify 导入项目。
3.  配置构建命令: `npm run build`。
4.  配置输出目录: `dist`。
5.  点击部署即可。

## 5. 常见问题

**Q: 部署后刷新页面报 404 错误？**

A: 这是单页应用 (SPA) 的常见问题。请确保 Web 服务器（如 Nginx）配置了 `try_files $uri $uri/ /index.html;`，将所有未匹配的请求重定向到 `index.html`。

**Q: 图片资源加载失败？**

A: 请检查 `vite.config.ts` 中的 `base` 配置。如果应用部署在子路径下（如 `https://example.com/mindmap/`），需要设置 `base: '/mindmap/'`。默认配置通常为 `/`。

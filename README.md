# 为你点亮一棵圣诞树

[打开圣诞树](https://renhonglu816.github.io/noel-tree/)

用 Three.js 与 MediaPipe 制作的互动圣诞礼物。点击或张开手掌散开粒子，握拳凝聚，移动手掌旋转，做 OK 手势查看照片。也可以直接用鼠标或触屏操作。

GitHub Pages 未配置云存储时支持分享姓名、祝福与整蛊文字。文字链接包含可读的编码文字，请勿填写隐私信息。此时上传的照片和人脸只在本机预览。

## 可选的 Supabase 存储

在独立的 Supabase 项目依次运行 [存储脚本](supabase/gifts.sql) 和 [清理任务](supabase/cleanup.sql)。在 GitHub Actions 的仓库变量中配置 SUPABASE_URL 和 SUPABASE_PUBLISHABLE_KEY（仅使用 sb_publishable_ 开头的公开密钥），再运行部署工作流。不得将 service_role 或 secret 密钥写入前端。

启用后，图片和文字在浏览器加密后提交。完整链接或海报包含密钥，任何持有者都能查看。默认 30 天到期，单份密文最多 8 MiB，总密文最多 250 MiB，所有访问者共用每分钟 20 份的写入限额。面向大量访客发布前需增加防滥用措施、监控和投诉渠道。

本地完整版使用 Node.js 24，运行 `npm ci`、`npm run build`、`npm start`，访问 http://127.0.0.1:4181/ 。包含照片的加密分享和删除功能需要持久化服务器，详见[上线说明](上线说明.md)。

# amost 维护

修改网页、增加页面或改动技能库后，从远端当前 main 合并改动并同步。仅发布网页、配套服务、目录元数据和网页依赖。个人密钥、本机数据库、上传内容、完整第三方技能包保存在私人目录。保留其他作者已提交的更改。

前端是直接上传的 HTML、JS 和 CSS。正式站账号认证由 Cloudflare Worker 提供，文件与设置由 worker/amost-files.js 执行，service 仅保留为本机兼容版本。更新前运行 service/test_service.py 并验证当前登录和上传路径。

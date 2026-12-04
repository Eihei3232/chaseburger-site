# chaseburger.top

Chase 的个人主页。纯静态网页（HTML / CSS / JS，没有框架和构建工具链），首页是一场汉堡追汉堡的小动画。

## 目录

| 路径 | 内容 |
|---|---|
| `site/` | 部署到服务器的全部文件（网站根目录） |
| `site/assets/js/burger.js` | 汉堡贴图：各层、整只汉堡、两张脸，所有页面共用 |
| `site/assets/js/chase.js` | 首屏追逐：访客指挥追的汉堡，追上咬一口，三口后换新的 |
| `site/assets/js/site.js` | 导航下的滚动追逐条、仓库菜单、页脚年份 |
| `site/data/repos.json` | 公开仓库列表，由服务器上的定时任务生成 |
| `site/assets/fonts/` | 两个标题字体的子集（OFL 开源，已改名为 CB Display / CB Display SC）及许可证 |
| `tools/fetch_repos.py` | 从 GitHub 拉公开仓库写成 `repos.json`；失败时保留旧文件 |
| `tools/serve.py` | 本地预览服务器，安全头、CSP 和 404 与线上一致 |
| `tools/check_release.py` | 静态检查：页脚备案链接、无外部资源、无内联脚本/样式；`--release` 还会拦住备案号占位 |
| `tools/check_site.mjs` | 浏览器检查（无头 Chromium）：追逐能跑、能暂停、鼠标能指挥、无横向滚动、仓库渲染、减少动画、深色模式、404 |
| `tools/subset_fonts.py` / `fetch_fonts.sh` | 改了页面文字后重新生成字体子集 |
| `deploy/` | Caddy 配置片段、仓库同步的 systemd 服务和定时器 |

## 本地预览与检查

```bash
python3 tools/serve.py            # 打开 http://127.0.0.1:8796/
python3 tools/serve.py --port 8797 --data tools/fixtures   # 用示例仓库看菜单有内容时的样子
python3 tools/test_fetch_repos.py
python3 tools/check_release.py
node tools/check_site.mjs         # 截图在 out/
```

## 改了页面上的中文之后

标题字体只包含页面里用到的字。新增文字后要重新生成子集，否则新字会退回系统字体：

```bash
tools/fetch_fonts.sh                       # 只需第一次：下载原始字体到 fonts-src/（不进 git）
pip install fonttools brotli
python3 tools/subset_fonts.py
```

## 合规要点（个人备案、非经营性）

- 每个页面页脚都有 ICP 备案号，链接 https://beian.miit.gov.cn/ ；开站后 30 天内办公安联网备案，把公网安备号和图标加到同一行。
- 页面不出现价格、下单、购买、评论、留言等功能或字样；页脚写明「个人主页，不提供任何商品或服务」。
- 不加载任何外部资源（字体、脚本、统计都在本站），访客浏览器也不直连 GitHub，所以不涉及 Cookie 和个人信息收集，不需要隐私弹窗。
- 字体均为 SIL OFL 开源字体，许可证随字体一起发布；Lilita One 有保留名称，所以子集改名为 CB Display。

## 上线步骤（备案通过之后）

服务器在中国大陆，备案通过前域名不能解析过去访问。

1. 服务器上建一个不带 sudo 的用户和目录：`sudo useradd --system --home /srv/chaseburger --shell /usr/sbin/nologin chaseburger`，`/srv/chaseburger/{site,tools}`。
2. 上传：`rsync -av --delete --exclude data/repos.json site/ <服务器>:/srv/chaseburger/site/`，`tools/fetch_repos.py` 放到 `/srv/chaseburger/tools/`；`site/data/` 归 `chaseburger` 用户可写。
3. 安装 `deploy/chaseburger-repos.service` 和 `.timer` 到 `/etc/systemd/system/`，`systemctl enable --now chaseburger-repos.timer`，先手动跑一次 service 确认能连上 GitHub。
4. 把 `deploy/Caddyfile.snippet` 加进 `/etc/caddy/Caddyfile`（服务器上其他站点的原有配置保持不动），云防火墙放行 443，`caddy validate` 后 reload。
5. 填好备案号，`python3 tools/check_release.py --release` 通过后再上传一次。

## 许可证

代码和插画（包括汉堡角色）以 [MIT 许可证](LICENSE) 发布。`site/assets/fonts/` 里的字体不在此列，它们沿用 SIL Open Font License 1.1，许可证文件就放在字体旁边。

## 待办

- 关于我、在做的事：定稿文案。
- 联系方式：目前只放 GitHub。
- 英文版（待定）。

# 首次使用与开发环境

## 配置模型

打开应用，在**自行部署**模式下进入用户菜单的**设置 → 供应商**。点加号[添加供应商](../desktop/configuration/models.md#添加供应商)，保存并启用要用的模型。返回聊天页选择模型，发送“回复 OK”检查连接，再试简单命令。

本机模式指引擎和工具运行在手机上；模型服务由你配置的供应商提供。联网要求取决于模型服务和软件仓库的位置。

在[底部导航](../desktop/guide/web-and-mobile.md#phone-navigation)点**运行中**可以回到还在生成回复的会话。要用语音输入，先在本机模式打开**设置 → 服务与团队 → 语音转写**，按[本地识别步骤](../desktop/configuration/services.md#语音转写)下载模型。录音需要系统授权和支持录音的 WebView。这里指 Android 应用，不是 [Termux 中的 dcl](../cli/android.md)。

## 打开 Ubuntu 终端

在右侧面板选择**终端**。打开面板时会创建终端，也可以点加号新建。运行：

```bash
head -2 /etc/os-release
pwd
```

第一条应显示 Ubuntu 的系统信息。下载期间自动选择的终端使用 Android 系统 Shell。若找不到文件或看不到 Ubuntu，等环境就绪后**新建终端**再试，旧终端不会自动换 Shell。一直失败时检查[架构、就绪标记与日志](./build.md#检查环境与日志)。

模型的 **Bash 工具**和手动终端分别选择 Shell。要让模型使用下文安装的软件，可明确要求“用 `bash` 运行 `pwd` 和 `node --version`”。内置 `brush` 不等于 Ubuntu 的 Bash。先比较工作目录，再让模型操作项目。见[命令运行原理](./desktop-on-android.md#应用实际怎样启动命令)。

窄屏终端提供 Esc、Tab、Ctrl+C 和方向键，支持补全、历史记录与中断。关闭仍有进程在运行的终端标签前会要求确认。

## 安装开发工具

以下命令在应用内 Ubuntu 终端执行：

```bash
apt-get update
apt-get install -y ca-certificates curl git nodejs npm python3 python3-pip python3-venv
node --version
npm --version
python3 --version
git --version
```

可继续安装常用的文件处理与编译工具：

```bash
apt-get install -y --no-install-recommends \
  wget openssh-client openssl rsync tar gzip bzip2 xz-utils zip unzip \
  procps psmisc lsof tree tmux nano vim-tiny less file jq ripgrep \
  findutils diffutils sed gawk build-essential pkg-config
```

让模型创建项目、读取文件或运行测试时，按应用的工具审批提示确认。PRoot 内的 root 身份便于安装软件，手机的实际访问权限仍由 Android 决定。

软件保存在应用数据中，正常更新 APK 后保留。切换 APT 镜像时保留发行套件、组件和签名校验配置；基础环境缺少 CA 证书时，可先用发行版已签名的 HTTP 软件源安装 `ca-certificates`，再切回 HTTPS。

## 试运行脚本

```bash
mkdir -p demo
cd demo
python3 -c 'print("Hello from Android")'
node -e 'console.log("Hello from Android")'
```

在项目工作区创建的文件可继续由模型处理。Ubuntu 内部目录不等于项目工作区；终端里的 `cd` 也不会替模型切换目录。访问手机共享存储仍取决于系统授权。

## 后台任务与数据

打开应用时会尝试启动前台服务。Android 13 及以上可按提示允许通知；拒绝通知不等于停止服务。**正在本机运行**是服务通知，不代表某个任务仍在执行。切到其他应用后，前台服务帮助引擎继续执行；厂商的电池与后台策略仍可能影响运行，可在系统设置中允许应用后台活动。从最近任务列表划掉应用会停止服务。

本机历史、设置、项目文件和 Ubuntu 软件保存在手机中。清除应用数据或卸载应用会一并移除；重要文件应先复制到你管理的备份位置。会话清单与历史分别保存在应用数据目录的 `global.db` 和 `data/sessions/`，升级前的共享数据库不会自动导入。

## 连接服务器

1. 在电脑上[启动 dc-server 并配置 HTTPS](../desktop/guide/web-and-mobile.md#让其他设备访问)。正式包连接非回环地址需要 HTTPS，手机须信任证书。
2. 手机用户菜单选择**连接服务器**，填写服务器地址，例如 `https://dc.example.com`。
3. 按登录页提供的方式使用账号登录或注册。服务器所有者也可在允许时使用[访问令牌](../desktop/guide/accounts.md#访问令牌)，不要把所有者令牌分给成员。

远程模式下，命令和文件操作发生在服务器上，历史保存在服务器。本机与远程模式各自保留历史；登录页或用户菜单选择“在本机运行”即可切回手机。

USB 调试时，可把电脑回环端口转发给手机：

```bash
adb reverse tcp:39085 tcp:30085
```

电脑以默认参数启动 `dc-server`，手机调试包连接 `http://localhost:39085` 并登录。调试结束后用 `adb reverse --remove tcp:39085` 移除转发。日常远程使用采用 HTTPS。

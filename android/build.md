# 构建与安装

本页命令在 DeepSeek Code 源码仓库根目录执行。构建只生成产物，不会替换电脑上已安装的 dcl 或 dcd。

## 准备电脑

准备 Node.js 22、Rust、JDK 17 或 21、Android SDK Platform 36、build-tools 和 NDK r27。设置 `JAVA_HOME`、`ANDROID_HOME`、`NDK_HOME`，并把 SDK 的 `platform-tools` 加入 PATH，以便使用 `adb`。工程的最低系统版本是 Android 7.0（API 24），编译和目标 API 均为 36。需要内置 Ubuntu 环境时选 `arm64-v8a` 或 `x86_64` 设备。

PRoot 准备脚本需要 Bash、`curl`、`sha256sum`、`ar`、`tar` 和相应解压工具，会下载 Linux x86_64 的 `patchelf`。下面的完整流程适用于 Linux x86_64；Windows 使用 WSL 准备组件。macOS 可先在 Linux x86_64 环境准备组件，把下文的 `jniLibs/` 和 `assets/licenses/` 复制到相同位置，再使用配置好的 Android 构建工具链。

## 构建调试包

Android 工程已在仓库中，不必重新初始化。先在应用仓库根目录安装依赖、准备两种架构的原生组件：

```bash
npm ci
npm run android:proot
```

脚本默认在 `target/android-proot/` 缓存和校验下载，按 SHA-256 验证后提取 PRoot、loader、talloc 和 android-shmem，调整库名和搜索路径。检查 `src-tauri/gen/android/app/src/main/` 下的 `jniLibs/arm64-v8a/`、`jniLibs/x86_64/` 和 `assets/licenses/`。校验失败时检查下载和网络，不要跳过校验。Ubuntu 根文件系统在手机首次启动时另行下载。

**arm64 真机**：

```bash
rustup target add aarch64-linux-android
npx tauri android build --apk --debug --target aarch64
```

**x86_64 模拟器**：

```bash
rustup target add x86_64-linux-android
npx tauri android build --apk --debug --target x86_64
```

## Windows 与 WSL

在同一份工作树中分两步执行。先由 WSL 准备组件：

```powershell
wsl bash scripts/fetch-android-proot.sh
```

再在已配置 Windows SDK、NDK、JDK 和 Node.js 的 PowerShell 中执行：

```powershell
npm.cmd ci
rustup target add aarch64-linux-android
npx.cmd tauri android build --apk --debug --target aarch64
```

有多个 WSL 发行版时，用 `wsl -d <发行版> bash scripts/fetch-android-proot.sh` 指定。Git Bash 不能代替 Linux 组件准备环境。遇到 `pipefail` 后多出回车时，检查脚本和 `gradlew` 的换行是否为 LF。Rust 编译完成后若报 `Creation symbolic link is not allowed`，请启用 Windows 开发者模式或在有创建符号链接权限的环境中重新打包。

## 发布包与签名

Linux x86_64 上安装前端依赖后，可运行不限定目标的构建脚本。它先准备 PRoot，再执行 `tauri android build --apk`。Gradle 的默认目标包括四种架构；只装了一个 Rust 目标时，建议改用下方的单目标命令。

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run build:android
```

只构建 arm64 发布包（Windows 按上节准备组件，在 `npx.cmd` 命令中去掉 `--debug`）：

```bash
rustup target add aarch64-linux-android
npm run android:proot
npx tauri android build --apk --target aarch64
```

以构建输出报告的 APK 位置为准。通常产物位于 `src-tauri/gen/android/app/build/outputs/apk/`，按 `universal` 或架构、`debug` 或 `release` 分目录保存。调试包已带调试签名；未签名发布包需使用自己的发布密钥签名。将 Android build-tools 加入 PATH，在产物目录执行：

```bash
zipalign -f -p 4 app-release-unsigned.apk aligned.apk
apksigner sign --ks release.keystore --out app-release.apk aligned.apk
apksigner verify --verbose app-release.apk
```

将第一条命令的输入文件名替换为构建实际输出的文件名。密钥库和密码单独保管，不加入源码。APK 对齐并不等于已验证设备的原生库页大小兼容性，发布前仍需在目标设备上测试。

## 安装到手机

打开手机开发者选项和 USB 调试，连接电脑，并在手机上允许该电脑调试。把待安装 APK 复制为当前目录下的 `app-debug.apk` 后执行：

```bash
adb devices -l
adb install -r app-debug.apk
adb shell am start -n dev.deepseek_code.code/.MainActivity
```

`-r` 用于保留应用数据更新安装；更新包需与原包签名一致。清除数据或卸载应用会移除本机历史及 Ubuntu 环境，请提前备份重要项目。

## 检查环境与日志

以下数据检查适用于调试包：

```bash
adb shell run-as dev.deepseek_code.code ls resources/linux/rootfs/.deepseek-ready
adb logcat -d -s RustStdoutStderr Tauri/Console
```

就绪标记在下载、校验、解包和基础配置全部完成后才写入。检查 `LinuxEnv` 日志：`PRoot is not bundled in this build` 时核对设备架构和 APK 中的原生库，重新准备组件并打包；`Install failed` 时按具体错误检查网络、校验和存储空间，再重新打开应用。需要保存完整日志时：

```bash
adb logcat -d > android-logcat.txt
adb shell getprop ro.product.cpu.abi
adb shell getconf PAGESIZE
```

日志可能含私人信息，分享前先脱敏。分别在目标设备上验证签名和更新安装、[Ubuntu 终端](./usage.md#打开-ubuntu-终端)、本机问答与 HTTPS 登录；模拟器上的调试包不能代替发布包验收。

# 在 Android 上运行

dcl 可以在 Android 手机和平板上运行。配合 Termux，模型能使用 `git`、`python` 等完整的命令行工具，不需要 Root。

想要图形界面，可以使用 DeepSeek Code 的 Android 应用，它自带引擎，也能连接电脑上的服务器，见 [Android 使用指南](../android/index.md)及[桌面版运行原理与命令](../android/desktop-on-android.md)。

## 准备

1. 安装 [Termux](https://github.com/termux/termux-app/releases)，选择与手机匹配的版本，常见手机是 `arm64-v8a`。
2. 在 Termux 中安装常用工具：

   ```bash
   pkg update
   pkg install git python
   ```

3. 将与设备架构匹配的 Android 版 `dcl` 放到 Termux 主目录。不要直接运行普通 Linux 可执行文件或从 APK 中提取原生库。没有现成文件时先按下节编译。回到 Termux 执行：

   ```bash
   cd
   chmod +x ./dcl
   ./dcl --version
   ```

## 交叉编译

以下示例在 Linux x86_64 电脑上为 arm64 设备构建，使用 API 28 的编译器，目标设备需 Android 9 或更高版本。安装 Rust 和 Android NDK，将 `NDK_HOME` 设为 NDK 安装目录。在应用源码仓库根目录执行：

```bash
rustup target add aarch64-linux-android
bin="${NDK_HOME:?请先设置 NDK_HOME}/toolchains/llvm/prebuilt/linux-x86_64/bin"
export CC_aarch64_linux_android="$bin/aarch64-linux-android28-clang"
export CXX_aarch64_linux_android="$bin/aarch64-linux-android28-clang++"
export AR_aarch64_linux_android="$bin/llvm-ar"
export CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="$CC_aarch64_linux_android"
cargo build --locked --release -p deepseek-code-cli --bin dcl --target aarch64-linux-android
```

默认产物是 `target/aarch64-linux-android/release/dcl`。只需将这个可执行文件传到手机，不用安装桌面应用或准备 APK 的 PRoot 组件。

## 使用

按[提供商配置](./providers.md)设置模型后运行：

```bash
cd
./dcl
```

模型可以在 Termux 权限范围内读写文件、运行命令和使用长期记忆。模型命令默认使用内置 `brush`，不一定与交互终端的 Shell 相同。找不到 `pkg install` 安装的工具时，检查当前执行环境的 `PATH`。Termux 与 Android 应用不共享私有数据和软件环境。

想让手机远程控制电脑上的 dcl 会话，见[用手机远程控制 dcl（HAPI）](./hapi.md)或[用手机远程使用 dcl](./remote-phone.md)；这两种方式中 dcl 都运行在电脑上，不是在手机里。

Android 版 dcl 不支持麦克风录音和工作流脚本；转写可改用已有音频文件。桌面键鼠控制不能用于操作手机界面。

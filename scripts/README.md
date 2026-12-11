# Scripts

Helper scripts for building and maintaining this project. Run them from the
repository root unless noted otherwise.

| Script                                     | Language | Purpose                                          |
| ------------------------------------------ | -------- | ------------------------------------------------ |
| [`build-apk-armv8.sh`](#build-apk-armv8sh) | Bash     | Build a local, sideloadable Android APK quickly. |
| [`reset-project.js`](#reset-projectjs)     | Node     | Reset the template to a blank app (destructive). |

---

## `build-apk-armv8.sh`

Builds an Android APK locally with Gradle, without EAS or Android Studio.

By default it produces a **standalone release APK for `arm64-v8a` only** (the
"armv8" in the name), which covers virtually all modern Android phones and
skips the slower 32-bit and x86 native builds. The result is copied to
`dist/` and is safe to sideload onto a device.

```bash
./scripts/build-apk-armv8.sh                 # release, arm64-v8a
./scripts/build-apk-armv8.sh --fast          # skip R8 + PNG crunch for speed
./scripts/build-apk-armv8.sh --fast --install
./scripts/build-apk-armv8.sh --debug         # debug build (needs Metro)
```

### Requirements

- **Node.js + npm** — `node_modules/` must exist (`npm install`).
- **JDK 17+** on `PATH` (JDK 21 works).
- **Android SDK** set via `ANDROID_HOME` (or `ANDROID_SDK_ROOT`, or
  `sdk.dir` in `android/local.properties`).
- **adb** (optional, only for `--install`) — usually
  `$ANDROID_HOME/platform-tools`.

### Options

| Flag           | Description                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| `--release`    | Build a standalone release APK. **Default.**                                                                        |
| `--debug`      | Build a debug APK. Fast, but the app needs Metro running (`npx expo start`) because the JS bundle is not embedded.  |
| `--arch <abi>` | Target ABIs: `arm64` (default), `arm`, `x86_64`, or `all`. Aliases: `armv8`/`arm64-v8a` → `arm64`; `armv7` → `arm`. |
| `--fast`       | Release only. Disables R8 minification and PNG crunching for a quicker, larger build.                               |
| `--clean`      | Run `gradlew clean` before assembling.                                                                              |
| `--install`    | After building, install the APK with `adb install -r`. Skips silently if no device/emulator is connected.           |
| `--prebuild`   | Force `npx expo prebuild -p android --clean` first. Resets `android/` to generated state.                           |
| `-h`, `--help` | Show usage.                                                                                                         |

### What it does

1. Resolves the repo root from the script location and `cd`s there.
2. Checks for `node`, `npx`, `java`, `node_modules/`, and the Android SDK.
   Adds `$ANDROID_HOME/platform-tools` to `PATH` when present.
3. Generates `android/` with `expo prebuild` if it is missing (or when
   `--prebuild` is passed). Otherwise the existing native project is reused.
4. Runs the Gradle task from `android/`:

   ```bash
   ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
   ```

   `--fast` adds
   `-Pandroid.enableMinifyInReleaseBuilds=false -Pandroid.enablePngCrunchInReleaseBuilds=false`.

5. Copies the APK to `dist/` with a versioned, timestamped name and prints
   the path, size, and elapsed time.
6. Installs the APK when `--install` is given and a device is attached.

### Output

```text
dist/awal-<version>-<build-type>-<abi>-<YYYYMMDD-HHMMSS>.apk
```

Example:

```text
dist/awal-1.0.0-release-arm64-v8a-20261211-181730.apk
```

`<version>` comes from `expo.version` in `app.json`; `<abi>` is `all` when
building every architecture. `dist/` is gitignored.

### Caveats

- **Signing:** the release build uses the project's **debug keystore**
  (`android/app/debug.keystore`). The APK installs fine for testing and
  sharing, but it is **not suitable for Google Play**. Add a release keystore
  and `keystore.properties` (wired through `signingConfigs` in
  `android/app/build.gradle`) for store builds.
- **`android/` is generated:** it is gitignored and recreated by
  `expo prebuild`. `--prebuild` wipes manual native edits, so configure native
  behavior in `app.json` / config plugins instead.
- **Build time:** the first build is slow (NDK, CMake, Gradle dependencies).
  Subsequent builds reuse the Gradle daemon and caches; `--fast` can bring an
  incremental release build down to well under a minute.
- **Size vs. speed:** `--fast` trades R8 shrinking and resource crunching for
  build speed, producing a noticeably larger APK. Omit it for a shippable
  binary.

### Troubleshooting

| Symptom                                     | Fix                                                                                                       |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Android SDK not found`                     | `export ANDROID_HOME=$HOME/Android/Sdk` (or your SDK path).                                               |
| `node_modules/ is missing`                  | `npm install`                                                                                             |
| Gradle runs out of memory or is killed      | Raise `org.gradle.jvmargs` in `~/.gradle/gradle.properties`, e.g. `-Xmx4096m -XX:MaxMetaspaceSize=1024m`. |
| Blank screen / stale JS in a release APK    | Clear Metro caches with `npx expo start -c`, rebuild, and reinstall.                                      |
| `adb not found` with `--install`            | Add `$ANDROID_HOME/platform-tools` to `PATH`.                                                             |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE`        | Uninstall the existing app first: `adb uninstall com.anonymous.awal`.                                     |
| Native module was added and the build fails | Rebuild the native project: `./scripts/build-apk-armv8.sh --prebuild`.                                    |

---

## `reset-project.js`

Resets the project to a blank Expo Router app. This is the script behind
`npm run reset-project` and comes from the `create-expo-app` template.

```bash
npm run reset-project
# equivalent to:
node ./scripts/reset-project.js
```

The script interacts with the terminal and asks:

```text
Do you want to move existing files to /example instead of deleting them? (Y/n):
```

- `y` (or just Enter) — moves files into `example/` so you can reference them.
- `n` — **permanently deletes** them.

### What it touches

| Path                                                                | With `y`                                             | With `n` |
| ------------------------------------------------------------------- | ---------------------------------------------------- | -------- |
| `src/`                                                              | Moved to `example/src/`                              | Deleted  |
| `scripts/`                                                          | Moved to `example/scripts/`                          | Deleted  |
| Demo images in `assets/images/` (logos, tutorial images, tab icons) | Moved to `example/assets/images/`                    | Deleted  |
| `src/app/`                                                          | Recreated with a blank `index.tsx` and `_layout.tsx` | Same     |

Afterwards it prints the next steps (`npx expo start`, edit
`src/app/index.tsx`, keep non-route code outside `src/app/`).

### Warning

This script is **destructive and not reversible**:

- It removes or moves **`scripts/`**, which includes this build script
  (`build-apk-armv8.sh`) and this README. If you want to keep them, copy them
  out first or answer `y` and restore them from `example/scripts/`.
- Commit or stash any work before running it. `git` is your undo.

Use it only when starting a fresh app from the template; there is no reason to
run it on an established codebase.

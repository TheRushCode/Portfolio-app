import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const mode = process.argv[2] === 'release-bundle' ? 'bundleRelease' : 'assembleDebug';
const androidDir = resolve('frontend/android');

if (!existsSync(androidDir)) {
  console.error('Android native project not found at frontend/android.');
  process.exit(1);
}

const candidateSdks = [
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  process.env.LOCALAPPDATA ? resolve(process.env.LOCALAPPDATA, 'Android', 'Sdk') : undefined,
  'A:\\Android\\Sdk',
  'E:\\Android\\Sdk',
  resolve(homedir(), 'Android', 'Sdk'),
  resolve(homedir(), 'Library', 'Android', 'sdk'),
].filter((value): value is string => Boolean(value));

const sdkDir = candidateSdks.find((dir) => existsSync(resolve(dir, 'platforms')));
if (!sdkDir) {
  console.error(
    'Android SDK platforms directory not found. Install Android SDK (platform + build-tools) and set ANDROID_HOME.',
  );
  process.exit(1);
}

const isWin = process.platform === 'win32';
const gradleHome =
  process.env.GRADLE_USER_HOME || (sdkDir.startsWith('A:') ? 'A:\\.gradle' : undefined);

const result = isWin
  ? spawnSync('cmd.exe', ['/d', '/c', '.\\gradlew.bat', mode], {
      cwd: androidDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        ANDROID_HOME: sdkDir,
        ANDROID_SDK_ROOT: sdkDir,
        ...(gradleHome ? { GRADLE_USER_HOME: gradleHome } : {}),
      },
    })
  : spawnSync('./gradlew', [mode], {
      cwd: androidDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        ANDROID_HOME: sdkDir,
        ANDROID_SDK_ROOT: sdkDir,
        ...(gradleHome ? { GRADLE_USER_HOME: gradleHome } : {}),
      },
    });

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const artifact =
  mode === 'assembleDebug'
    ? resolve(androidDir, 'app/build/outputs/apk/debug/app-debug.apk')
    : resolve(androidDir, 'app/build/outputs/bundle/release/app-release.aab');

const outputDir = resolve('mobile-builds');
mkdirSync(outputDir, { recursive: true });
const targetName = mode === 'assembleDebug' ? 'TheRushCode-debug.apk' : 'TheRushCode-release.aab';
const stagedArtifact = resolve(outputDir, targetName);
copyFileSync(artifact, stagedArtifact);

console.log(`Android build complete: ${artifact}`);
console.log(`Copied artifact to: ${stagedArtifact}`);

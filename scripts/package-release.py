import os
import shutil
import subprocess
import zipfile

ROOT = r"S:\Fashion_App"
ANDROID_DIR = os.path.join(ROOT, "android-app")
APP_BUILD = os.path.join(ANDROID_DIR, "app", "build")

print("=== 1. Synchronizing Android Assets ===")
res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", os.path.join(ROOT, "scripts", "sync-android-assets.ps1")], capture_output=True, text=True)
print(res.stdout)
if res.returncode != 0:
    print("Asset sync error:", res.stderr)

print("=== 2. Building Release APK and AAB with Gradle ===")
gradlew = os.path.join(ANDROID_DIR, "gradlew.bat")
cmd = [gradlew, "assembleRelease", "bundleRelease", "--no-daemon"]
build_res = subprocess.run(cmd, cwd=ANDROID_DIR, capture_output=True, text=True)
if build_res.returncode != 0:
    print("Build FAILED!")
    print(build_res.stdout[-2000:])
    print(build_res.stderr[-2000:])
    exit(1)
print("Gradle build SUCCEEDED!")

# Output locations
apk_src = os.path.join(APP_BUILD, "outputs", "apk", "release", "app-release.apk")
aab_src = os.path.join(APP_BUILD, "outputs", "bundle", "release", "app-release.aab")
mapping_src = os.path.join(APP_BUILD, "outputs", "mapping", "release", "mapping.txt")
native_lib_dir = os.path.join(APP_BUILD, "intermediates", "merged_native_libs", "release", "mergeReleaseNativeLibs", "out", "lib")

apk_dest = os.path.join(ROOT, "woobi.apk")
aab_dest = os.path.join(ROOT, "woobi.aab")
mapping_dest = os.path.join(ROOT, "mapping.txt")
symbols_zip_dest = os.path.join(ROOT, "native-debug-symbols.zip")

print("=== 3. Exporting woobi.apk & woobi.aab ===")
shutil.copy2(apk_src, apk_dest)
shutil.copy2(aab_src, aab_dest)
print(f"Copied APK -> {apk_dest} ({os.path.getsize(apk_dest):,} bytes)")
print(f"Copied AAB -> {aab_dest} ({os.path.getsize(aab_dest):,} bytes)")

print("=== 4. Exporting Deobfuscation mapping.txt ===")
if os.path.exists(mapping_src):
    shutil.copy2(mapping_src, mapping_dest)
    print(f"Copied mapping.txt -> {mapping_dest} ({os.path.getsize(mapping_dest):,} bytes)")
else:
    print("Warning: mapping.txt not found at", mapping_src)

print("=== 5. Packaging Native Debug Symbols ZIP ===")
if os.path.exists(native_lib_dir):
    with zipfile.ZipFile(symbols_zip_dest, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(native_lib_dir):
            for file in files:
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, native_lib_dir)
                zf.write(full_path, rel_path)
                print(f"  Added symbol lib: {rel_path}")
    print(f"Created native-debug-symbols.zip -> {symbols_zip_dest} ({os.path.getsize(symbols_zip_dest):,} bytes)")
else:
    print("Warning: native lib dir not found at", native_lib_dir)

print("\n=== COMPLETE RELEASE ASSETS SUMMARY ===")
for p in [apk_dest, aab_dest, mapping_dest, symbols_zip_dest]:
    if os.path.exists(p):
        print(f"✓ {os.path.basename(p)}: {os.path.getsize(p):,} bytes")

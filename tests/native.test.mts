import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the app's name and ID match everywhere Apple looks", () => {
  const cap = JSON.parse(read("capacitor.config.json"));
  const project = read("ios/App/App.xcodeproj/project.pbxproj");
  assert.equal(project.split(`PRODUCT_BUNDLE_IDENTIFIER = ${cap.appId};`).length - 1, 2);
  assert.match(read("ios/App/App/Info.plist"), new RegExp(`<string>${cap.appName}</string>`));
  assert.match(read("lib/brand.ts"), new RegExp(`APP_NAME = "${cap.appName}"`));
});

test("nothing is loaded from another website while the app runs", () => {
  assert.doesNotMatch(read("app/layout.tsx"), /https?:\/\//);
});

test("the privacy file is part of the app and says nothing is collected", () => {
  const project = read("ios/App/App.xcodeproj/project.pbxproj");
  assert.match(project, /PrivacyInfo\.xcprivacy in Resources \*\/,/);
  assert.match(read("ios/App/App/PrivacyInfo.xcprivacy"), /NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/);
});

test("everything worth keeping is copied somewhere iOS won't clear", () => {
  const keep = read("lib/keep.ts");
  for (const [file, key] of [["lib/tunes.ts", "pulsestudio-tunes"], ["lib/sessionProgress.ts", "music-lab-progress"], ["lib/native.ts", "pulsestudio-reminder"]]) {
    assert.match(read(file!), new RegExp(`"${key}"`));
    assert.match(keep, new RegExp(`"${key}"`));
    assert.doesNotMatch(read(file!), /localStorage\./);
  }
  assert.match(read("ios/App/CapApp-SPM/Package.swift"), /CapacitorPreferences/);
});

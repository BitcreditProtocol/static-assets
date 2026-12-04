import assert from "node:assert/strict";

const environments = {
  "app-staging.bit.cr": {
    appID: "85W65YFC4J.org.bitcr.ebills.staging",
    packageName: "org.bitcr.ebills.staging",
    androidAppSigningFingerprints: [
      "98:3C:9D:D4:FA:D2:1B:F8:F1:2E:D6:91:E4:04:7D:33:08:4D:C2:B0:84:9B:ED:A7:2A:10:E2:00:E3:C6:D5:6C",
      "31:70:76:2C:14:21:78:A0:BB:1F:67:C4:C3:F2:11:88:4C:0C:DF:75:AD:6A:20:EE:E5:E2:85:32:E3:93:9F:F3",
      "D3:81:AF:18:7D:4C:34:03:A4:6A:B0:BD:08:3C:31:1A:AE:74:95:A5:88:E9:83:97:7A:3D:D0:54:9D:C4:83:56",
      "B6:83:45:9B:27:C9:8F:B3:0C:0B:8F:9C:98:77:64:0C:02:0D:20:16:10:C8:8C:E6:7A:6C:6A:E4:F2:8A:64:DD",
    ],
    scheme: "bcrebill-staging",
    androidInstallUrl: null,
    iosInstallUrl: null,
  },
  "app.bit.cr": {
    appID: "85W65YFC4J.org.bitcr.ebills",
    packageName: "org.bitcr.ebills",
    androidAppSigningFingerprints: [
      "2D:AB:5A:9A:A7:AF:2A:C9:EB:85:91:FD:41:B2:48:61:68:98:08:D4:56:0C:F2:F8:BE:46:5E:AC:DD:2C:C6:08",
      "4E:8E:42:0F:47:5F:E5:1C:5C:EA:A8:4E:F3:19:10:4B:4F:47:F1:CB:32:C1:94:E9:47:34:4A:DD:A9:42:D7:3C",
      "D3:81:AF:18:7D:4C:34:03:A4:6A:B0:BD:08:3C:31:1A:AE:74:95:A5:88:E9:83:97:7A:3D:D0:54:9D:C4:83:56",
      "B5:06:13:24:16:1D:D8:AE:B8:F4:12:A9:EA:E0:BB:5B:E2:40:D1:D1:A6:D8:62:19:B2:FA:CB:C4:7A:5E:64:79",
    ],
    scheme: "bcrebill",
    androidInstallUrl: "https://play.google.com/store/apps/details?id=org.bitcr.ebills",
    iosInstallUrl: "https://testflight.apple.com/join/2yybWTxP",
  },
};
const fingerprintPattern = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const requestedHost = process.argv[2];

if (!requestedHost || !environments[requestedHost]) {
  throw new Error(`Usage: node scripts/validate-ebill-link-deployment.mjs <${Object.keys(environments).join("|")}>`);
}

const environment = environments[requestedHost];

async function get(path) {
  const response = await fetch(`https://${requestedHost}${path}`, {
    redirect: "manual",
    headers: { "user-agent": "bitcredit-ebill-link-validator/1.0" },
  });
  assert.equal(response.status, 200, `${path}: expected HTTP 200 without a redirect`);
  return response;
}

const aasaResponse = await get("/.well-known/apple-app-site-association");
assert.match(aasaResponse.headers.get("content-type") ?? "", /^application\/json\b/i);
const aasa = await aasaResponse.json();
assert.deepEqual(aasa.applinks.details[0].appIDs, [environment.appID]);
assert.deepEqual(
  aasa.applinks.details[0].components.map((component) => component["/"]),
  ["/contact/*", "/pay/*"],
);

const assetLinksResponse = await get("/.well-known/assetlinks.json");
assert.match(assetLinksResponse.headers.get("content-type") ?? "", /^application\/json\b/i);
const assetLinks = await assetLinksResponse.json();
assert.equal(assetLinks[0].target.package_name, environment.packageName);
assert.deepEqual(
  assetLinks[0].target.sha256_cert_fingerprints,
  environment.androidAppSigningFingerprints,
);
assert.ok(
  assetLinks[0].target.sha256_cert_fingerprints.every((value) => fingerprintPattern.test(value)),
  "assetlinks.json contains a missing or malformed app-signing SHA-256 fingerprint",
);

const rootResponse = await get("/");
assert.equal(rootResponse.headers.get("referrer-policy"), "no-referrer");
const rootBody = await rootResponse.text();
assert.ok(rootBody.includes(`${environment.scheme}://open`));
assert.ok(rootBody.includes('src="/ebills-icon.png"'));
assert.ok(rootBody.includes('src="/qr-ebills.png"'));
assert.ok(rootBody.includes(requestedHost));

for (const [path, type] of [
  ["/qr-ebills.png", /^image\/png\b/i],
  ["/ebills-icon.png", /^image\/png\b/i],
  ["/bitcredit-logo.svg", /^image\/svg\+xml\b/i],
  ["/qr.js", /javascript/i],
]) {
  assert.match((await get(path)).headers.get("content-type") ?? "", type, `${path}: unexpected content type`);
}

const siteConfigResponse = await get("/site-config.js");
const siteConfigBody = await siteConfigResponse.text();
assert.ok(siteConfigBody.includes(`customScheme: "${environment.scheme}"`));
for (const installUrl of [environment.androidInstallUrl, environment.iosInstallUrl]) {
  if (installUrl) assert.ok(siteConfigBody.includes(installUrl));
}
assert.doesNotMatch(siteConfigBody, /REPLACE_WITH_/, "site-config.js still carries a placeholder");

// Every link shape the eBills app generates, and therefore every path a
// recipient without the app installed can land on.
const marker = "deployment-validation";
for (const path of [`/contact/?data=${marker}`, `/pay/?bill=${marker}`]) {
  const fallbackResponse = await get(path);
  const fallbackBody = await fallbackResponse.text();
  assert.ok(!fallbackBody.includes(marker), `${path}: fallback response exposed the payload`);
  assert.ok(!fallbackBody.includes("apple-itunes-app"), `${path}: fallback page must not carry a Smart App Banner`);
  assert.equal(fallbackResponse.headers.get("referrer-policy"), "no-referrer");
  assert.match(fallbackResponse.headers.get("cache-control") ?? "", /\bno-store\b/i);
  assert.match(fallbackResponse.headers.get("content-security-policy") ?? "", /default-src 'none'/);
  assert.match(fallbackResponse.headers.get("x-robots-tag") ?? "", /noindex/i);
}

console.log(`Deployment validation passed for ${requestedHost}.`);

const basePath = process.env.SITE_BASE_PATH || "";
if (basePath && !/^\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(basePath)) {
  throw new Error("Use a single repository path such as /every-landmark");
}
export default {
  basePath,
  env: { NEXT_PUBLIC_RELEASE_TAG: process.env.RELEASE_TAG || "" },
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
};

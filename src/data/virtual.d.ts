interface ImportMeta {
  env: { DEV: boolean };
}
declare module "virtual:archives" {
  const files: string[];
  export default files;
}
declare module "virtual:snapshots" {
  const path: string;
  export default path;
}

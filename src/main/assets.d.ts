// Images imported by main-process code: Vite inlines them into the build as
// data: URLs, so they work the same in dev and in the packaged app.
declare module '*.png' {
  const dataUrl: string;
  export default dataUrl;
}

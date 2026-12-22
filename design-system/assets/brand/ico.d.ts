// Vite resolves `.ico` as a built-in asset type, but `asset-modules.d.ts` declares only png/svg/pdf.
// One module declaration, scoped to the brand folder rather than widening the library-wide shim.
declare module '*.ico' {
  const url: string;
  export default url;
}

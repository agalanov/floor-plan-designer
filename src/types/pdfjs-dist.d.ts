declare module 'pdfjs-dist' {
  const pdfjsLib: any;
  export default pdfjsLib;
  export * from 'pdfjs-dist/types/src/pdf';
}

declare module 'pdfjs-dist/build/pdf' {
  const pdfjsLib: any;
  export = pdfjsLib;
}
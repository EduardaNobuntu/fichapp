declare module 'juice' {
  export interface Options {
    applyAttributesTableElements?: boolean;
    extraCss?: string;
    insertPreservedExtraCss?: boolean;
    preserveImportant?: boolean;
    preserveFontFaces?: boolean;
    preserveMediaQueries?: boolean;
    preserveKeyFrames?: boolean;
    removeStyleTags?: boolean;
    inlinePseudoElements?: boolean;
    xmlMode?: string | boolean;
    url?: string;
  }

  export function inlineContent(html: string, css: string, options?: Options): string;
  export function inlineDocument(html: string, options?: Options): string;
  export function juiceResources(html: string, options?: Options): Promise<string>;
  export function inlineExternal(html: string, options?: Options): string;

  const juice: any;
  export default juice;
}

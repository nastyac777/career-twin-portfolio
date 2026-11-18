// Minimal typing for the one jsdom call the page tests make (jsdom ships with vitest's jsdom environment).
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string);
    window: { document: Document };
  }
}

// The package declares the unscoped "domino" name instead of its published name.
declare module "@mixmark-io/domino" {
    export function createDocument(html: string): Document;
}

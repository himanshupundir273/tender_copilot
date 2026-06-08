declare module 'pdf-parse' {
  function pdf(data: Buffer | Uint8Array | ArrayBuffer): Promise<{ text: string; [key: string]: any }>;
  export = pdf;
}

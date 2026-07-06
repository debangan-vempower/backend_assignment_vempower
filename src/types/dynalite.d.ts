declare module "dynalite" {
  interface DynaliteOptions {
    port?: number;
    path?: string;
    ssl?: boolean;
    createTableMs?: number;
    deleteTableMs?: number;
    updateTableMs?: number;
  }

  function dynalite(options?: DynaliteOptions): any;
  export default dynalite;
}

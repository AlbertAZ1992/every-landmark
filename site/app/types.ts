export type Detail = "near" | "far";
export type Variant = { bytes: number; sha256: string; triangles: number };
type Subject = {
  id: string;
  name: string;
  city: string;
  country: string;
  height: number;

  base: string;
  keys?: string[];
  download?: string;
  offerDownload?: boolean;
  sample: boolean;
};
export type Rights = {
  checked?: string;
  expires?: string;
  access: "hold" | "preview" | "display" | "download";
  route: "download" | "preview" | "display" | "replace" | "research";
  note: string;
  reason: string;
  sources: string[];
  credit?: string;
};
export type Model = Subject & {
  rights: Rights;
  yaw: number;
  pitch: number;
  hasRecipe?: boolean;
  authors?: string[];
  kind?: "study" | "fictional" | "placed";
  license?: string;
  revision?: number;
  near: Variant;
  far: Variant;
};

export type Landmark = Model;
export type Specimen = {
  rights: Rights;
  hasRecipe: boolean;
  entry: { kind: string; id: string; revision: number; license: string; authors: string[] };
  manifest: { name: string; models: Record<Detail, Variant> };
};

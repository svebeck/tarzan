import {Material as M} from './generator.ts';

// The generated seams, mining collision and both hint surfaces share these tiers.
// Drill rank zero is the basic drill. Rank one only improves cooling.
export const seams=[
  {material:M.Granite,tool:'Steel pick',name:'Granite',hint:'steel',pick:1,drill:0},
  {material:M.Tungsten,tool:'Drill',name:'Tungsten',hint:'drill',pick:Infinity,drill:0},
  {material:M.DenseObsidian,tool:'Diamond drill',name:'Dense obsidian',hint:'diamond',pick:Infinity,drill:2},
  {material:M.Starstone,tool:'Plasma drill',name:'Starstone',hint:'plasma',pick:Infinity,drill:3}
] as const;
export type Seam=typeof seams[number];
export const seamFor:Partial<Record<number,Seam>>=Object.fromEntries(seams.map(s=>[s.material,s]));

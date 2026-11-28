import { Option } from "effect";

import type { Drawn, Layer, Picture, Strip } from "#/entities/rig/index.ts";
import type { GridMesh, Mesh, Renderer } from "#/shared/gl/index.ts";
import { TWO, ZERO } from "#/shared/lib/consts.ts";
import { Vec } from "#/shared/lib/vec.ts";
import type { Placed } from "#/widgets/avatar/model/layout.ts";

const BLANK_SIZE = 1;

export class Canvas {
  public readonly renderer: Readonly<Renderer>;
  readonly #pictures: ReadonlyMap<string, Picture>;
  readonly #textures = new Map<string, WebGLTexture>();
  readonly #grids = new Map<Placed, GridMesh>();
  readonly #strips = new Map<Strip, Mesh>();
  readonly #point = new Vec();

  public constructor(renderer: Readonly<Renderer>, pictures: ReadonlyMap<string, Picture>) {
    this.renderer = renderer;
    this.#pictures = pictures;
  }

  public readonly prepare = (parts: readonly Placed[]): void => {
    for (const placed of parts) {
      this.#grids.set(placed, this.renderer.grid(placed.layer, placed.part.cell));
      this.textureOf(placed.layer);
    }
  };

  public readonly deform = (parts: readonly Placed[]): void => {
    const point = this.#point;
    for (const placed of parts) {
      Option.map(Option.fromNullishOr(this.#grids.get(placed)), (grid) => {
        const { rest } = grid;
        const { positions } = grid.mesh;
        for (let vertex = ZERO; vertex < grid.vertices; vertex += BLANK_SIZE) {
          const at = vertex * TWO;
          placed.part.deform(point.set(rest[at] ?? ZERO, rest[at + BLANK_SIZE] ?? ZERO));
          positions[at] = point.x;
          positions[at + BLANK_SIZE] = point.y;
        }
        this.renderer.upload(grid.mesh);
        return grid;
      });
    }
  };

  public readonly drawPart = (placed: Placed, alpha: number): void => {
    Option.map(Option.fromNullishOr(this.#grids.get(placed)), (grid) => {
      this.renderer.draw(grid.mesh, this.textureOf(placed.layer), alpha);
      return grid;
    });
  };

  public readonly drawStrips = (drawn: readonly Drawn[]): void => {
    for (const piece of drawn) {
      const mesh = this.#meshOf(piece.strip);
      this.renderer.upload(mesh);
      this.renderer.draw(mesh, this.textureOf(piece.layer), piece.alpha);
    }
  };

  public readonly textureOf = (layer: Layer): WebGLTexture =>
    this.#textures.getOrInsertComputed(layer.name, () =>
      this.renderer.texture(this.#pictureOf(layer)),
    );

  readonly #pictureOf = (layer: Layer): TexImageSource =>
    Option.getOrElse(Option.fromNullishOr(this.#pictures.get(layer.name)), () => {
      const blank = document.createElement("canvas");
      blank.width = BLANK_SIZE;
      blank.height = BLANK_SIZE;
      return blank;
    });

  readonly #meshOf = (strip: Strip): Mesh =>
    this.#strips.getOrInsertComputed(strip, () => this.renderer.mesh(strip));
}

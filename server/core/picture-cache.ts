/** The pictures shown last, in memory. Named by their whole key, so nobody can meet a picture of somebody else. */
export class PictureCache {
  /** In the order of their last use, the oldest first. */
  #pictures = new Map<string, Buffer>();
  #bytes = 0;
  maxBytes: number;
  constructor(maxBytes: number) {
    this.maxBytes = maxBytes;
  }
  get(key: string) {
    const picture = this.#pictures.get(key);
    if (picture) {
      this.#pictures.delete(key);
      this.#pictures.set(key, picture);
    }
    return picture;
  }
  set(key: string, picture: Buffer) {
    this.drop(key);
    // one large picture must not push out all the others
    if (picture.length > this.maxBytes / 8) {
      return;
    }
    this.#pictures.set(key, picture);
    this.#bytes += picture.length;
    for (const oldest of this.#pictures.keys()) {
      if (this.#bytes <= this.maxBytes) {
        break;
      }
      this.drop(oldest);
    }
  }
  drop(key: string) {
    const picture = this.#pictures.get(key);
    if (picture) {
      this.#bytes -= picture.length;
      this.#pictures.delete(key);
    }
  }
}

/** An error the person may read. The status and the code go into the answer with it. */
export class Fail extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

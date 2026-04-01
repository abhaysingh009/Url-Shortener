import crypto from "node:crypto";
import { LINK_CODE_LENGTH } from "@/lib/constants";

const BASE62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function generateCode(length = LINK_CODE_LENGTH) {
  const bytes = crypto.randomBytes(length);
  let code = "";

  for (let i = 0; i < length; i += 1) {
    code += BASE62[bytes[i] % BASE62.length];
  }

  return code;
}


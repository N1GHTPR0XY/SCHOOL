import { describe, expect, it } from "vitest";
import { Role } from "@/generated/prisma/enums";

describe("Role enum", () => {
  it("matches centralized portal keys", () => {
    expect(Role.ADMIN).toBe("ADMIN");
    expect(Role.TEACHER).toBe("TEACHER");
    expect(Role.STUDENT).toBe("STUDENT");
    expect(Role.PARENT).toBe("PARENT");
  });
});
